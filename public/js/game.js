/*
 * Game Mode — "Arcade Run": a roguelike quiz-runner over the existing question banks.
 * Self-contained: reuses the global data (QUESTIONS, PY_QUESTIONS, SEC/AI_QUESTIONS, DEVOPS_PROJECTS,
 * SCHEMAS), the graders (Grader, ConfigChecker), the sql/python workers, and the Diagram renderer.
 * Practice / Study Notes are untouched. High scores + XP live in localStorage.
 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const DIFFS = ['Easy', 'Medium', 'Hard', 'Extreme'];

  /* ------------------------------------------------ data pools */
  function flattenDevops() {
    const map = { Beginner: 'Easy', Intermediate: 'Medium', Advanced: 'Hard', Expert: 'Extreme' };
    const out = [];
    (window.DEVOPS_PROJECTS || []).forEach((p) => p.tasks.forEach((t, i) => out.push({
      id: p.id * 100 + i, projectId: p.id, title: `${p.title} — ${t.title}`, prompt: t.prompt,
      difficulty: map[p.level] || 'Medium', tags: p.tags || [], file: t.file, lang: t.lang,
      checks: t.checks, solution: t.solution, starter: t.starter, tool: p.tool, hint: t.hint,
    })));
    return out;
  }
  const TRACKS = {
    sql: { label: 'SQL', icon: '🗄️', engine: 'sql', get pool() { return window.QUESTIONS || []; } },
    python: { label: 'Python', icon: '🐍', engine: 'python', get pool() { return window.PY_QUESTIONS || []; } },
    devops: { label: 'Docker & Terraform', icon: '🐳', engine: 'config', get pool() { return flattenDevops(); } },
    security: { label: 'Service Auth & TLS', icon: '🔐', engine: 'quiz', get pool() { return window.SEC_QUESTIONS || []; } },
    ai: { label: 'AI & Architecture', icon: '🤖', engine: 'quiz', get pool() { return window.AI_QUESTIONS || []; } },
  };
  const TRACK_KEYS = ['sql', 'python', 'devops', 'security', 'ai'];
  const tablesOf = (schema) => Array.from(((window.SCHEMAS || {})[schema] || { sql: '' }).sql.matchAll(/CREATE TABLE\s+(\w+)/gi)).map((m) => m[1]);
  const pyTests = (u) => (u.fn ? u.tests.map(([args, exp]) => [`${u.fn}(${args})`, exp]) : u.tests);

  /* ------------------------------------------------ workers (lazy, reuse existing worker scripts) */
  function makeSql() {
    let seq = 0; const pending = new Map(); let w;
    const spawn = () => { w = new Worker('js/sql-worker.js'); w.onmessage = (e) => { const p = pending.get(e.data.id); if (!p) return; clearTimeout(p.t); pending.delete(e.data.id); e.data.error ? p.rej(new Error(e.data.error)) : p.res(e.data); }; w.onerror = (e) => { e.preventDefault(); failAll(new Error('SQL engine error')); }; };
    const failAll = (err) => { for (const p of pending.values()) { clearTimeout(p.t); p.rej(err); } pending.clear(); if (w) w.terminate(); spawn(); };
    spawn();
    return (schema, queries) => new Promise((res, rej) => { const id = ++seq; const t = setTimeout(() => failAll(new Error('Query stopped after 8s (possible infinite loop).')), 8000); pending.set(id, { res, rej, t }); w.postMessage({ id, type: 'run', schemaSql: window.SCHEMAS[schema].sql, queries }); }).then((d) => d.results);
  }
  function makePy() {
    let seq = 0, ready = false; const pending = new Map(); let w = null; const api = {};
    api.ensure = () => { if (w) return; w = new Worker('js/py-worker.js', { type: 'module' }); w.onmessage = (e) => { const d = e.data; if (d.type === 'ready') { ready = true; api.onready && api.onready(); return; } if (d.type === 'fatal') { failAll(new Error('Python failed to start')); return; } const p = pending.get(d.id); if (!p) return; clearTimeout(p.t); pending.delete(d.id); d.error ? p.rej(new Error(d.error)) : p.res(d.result); }; w.onerror = (e) => { e.preventDefault(); failAll(new Error('Python worker error')); }; };
    const failAll = (err) => { for (const p of pending.values()) { clearTimeout(p.t); p.rej(err); } pending.clear(); if (w) w.terminate(); w = null; ready = false; };
    api.ready = () => ready;
    api.run = (code, tests) => { api.ensure(); const id = ++seq; const timeout = ready ? 10000 : 90000; return new Promise((res, rej) => { const t = setTimeout(() => failAll(new Error(ready ? 'Your code ran too long (possible infinite loop).' : 'Python took too long to start.')), timeout); pending.set(id, { res, rej, t }); w.postMessage({ id, code, tests, unordered: false, limit: 1e6 }); }); };
    return api;
  }
  let sqlRun = null, py = null;
  const warmSql = () => { if (!sqlRun) sqlRun = makeSql(); };
  const warmPy = () => { if (!py) py = makePy(); py.ensure(); };

  /* ------------------------------------------------ grading */
  async function grade(engine, item, answer) {
    if (engine === 'quiz') {
      const want = new Set(item.answer), got = new Set(answer);
      const pass = want.size === got.size && [...want].every((x) => got.has(x));
      return { pass, correct: item.answer.map((i) => item.options[i]).join(' · '), why: item.explain };
    }
    if (engine === 'sql') {
      warmSql();
      const [mine, expected] = await sqlRun(item.schema, [answer, item.solution]);
      if (!mine.ok) return { pass: false, correct: item.solution, why: 'Your query errored: ' + mine.error };
      if (!mine.columns.length) return { pass: false, correct: item.solution, why: 'Your last statement returned no rows — it must be a SELECT.' };
      const v = window.Grader.compare(expected, mine, item.ordered);
      return { pass: v.pass, correct: item.solution, why: v.pass ? '' : v.reason };
    }
    if (engine === 'python') {
      warmPy();
      const r = await py.run(answer, pyTests(item));
      if (!r.ok) return { pass: false, correct: item.solution, why: 'Your code raised an error before the tests ran.' };
      const failed = r.tests.filter((t) => !t.passed).length;
      return { pass: failed === 0, correct: item.solution, why: failed ? `${failed} of ${r.tests.length} tests failed.` : '' };
    }
    // config (devops)
    const res = window.ConfigChecker.runChecks(answer, item.checks);
    const met = res.filter((r) => r.passed).length;
    return { pass: met === res.length, correct: item.solution, why: met === res.length ? '' : `${met}/${res.length} acceptance criteria met.`, partial: met / res.length };
  }

  /* ------------------------------------------------ scoring / difficulty / events */
  const BASE_PTS = { Easy: 100, Medium: 180, Hard: 300, Extreme: 450 };
  // Learner-friendly base seconds (generous; a global pace multiplier scales these — see gpace()).
  const QUIZ_TIME = { Easy: 45, Medium: 60, Hard: 85, Extreme: 110 };
  const CODE_TIME = { Easy: 210, Medium: 330, Hard: 450, Extreme: 600 };
  function rampDiff(round) {
    if (round <= 3) return 'Easy';
    if (round <= 6) return rnd(['Easy', 'Medium', 'Medium']);
    if (round <= 10) return rnd(['Medium', 'Medium', 'Hard']);
    if (round <= 15) return rnd(['Medium', 'Hard', 'Hard']);
    return rnd(['Hard', 'Hard', 'Extreme']);
  }
  const EVENTS = [
    { id: 'double', icon: '⚡', name: 'Double or Nothing', desc: 'The next question is worth 2× points — but a wrong answer costs 2 lives.', w: 10, apply: (m) => { m.mult = 2; m.riskLives = 2; } },
    { id: 'time', icon: '⏱️', name: 'Time Attack', desc: 'Half the time on the next question — but land it for a big speed bonus.', w: 10, apply: (m) => { m.timeScale = 0.5; m.speed = 1.6; } },
    { id: 'boss', icon: '👹', name: 'Boss Fight', desc: 'A tough question worth 3× points. Extra time included — good luck.', w: 8, apply: (m) => { m.forceHard = true; m.mult = 3; m.timeScale = 1.4; } },
    { id: 'overdrive', icon: '🔥', name: 'Overdrive', desc: 'The timer drains faster on the next question. Survive it for bonus points.', w: 8, apply: (m) => { m.timeScale = 0.7; m.mult = 1.4; } },
    { id: 'sudden', icon: '💀', name: 'Sudden Death', desc: 'For the next 3 questions, ONE wrong answer ends your run. Points are boosted ×1.5.', w: 5, apply: (m, st) => { st.sudden = 3; st.suddenMult = 1.5; } },
    { id: 'mystery', icon: '🎁', name: 'Mystery Box', desc: 'Something is inside...', w: 12, immediate: true },
    { id: 'shield', icon: '🛡️', name: 'Lucky Find', desc: 'You found a Shield — it will block your next wrong answer.', w: 9, immediate: true, apply: (m, st) => { st.shield++; } },
    { id: 'kit', icon: '🧰', name: 'Power-Up Drop', desc: 'A 50/50 and a Freeze land in your kit.', w: 9, immediate: true, apply: (m, st) => { st.pow.fifty++; st.pow.freeze++; } },
  ];
  function drawEvent() { const total = EVENTS.reduce((a, e) => a + e.w, 0); let r = Math.random() * total; return EVENTS.find((e) => (r -= e.w) < 0) || EVENTS[0]; }

  /* ------------------------------------------------ state */
  let st = null, timerIv = null, cm = null, busy = false, selected = new Set(), removed = new Set();

  function openGame() {
    $('#gameRoot').classList.remove('hidden');
    document.body.classList.add('game-open');
    renderLanding();
  }
  function closeGame() {
    stopTimer(); $('#gameRoot').classList.add('hidden'); document.body.classList.remove('game-open'); st = null;
  }

  /* ------------------------------------------------ screens */
  function hs(track) { try { return Number(localStorage.getItem('dojo.game.high.' + track) || 0); } catch (_) { return 0; } }
  function setHs(track, v) { try { localStorage.setItem('dojo.game.high.' + track, String(v)); } catch (_) { /* ignore */ } }
  function addXp(n) { try { const x = Number(localStorage.getItem('dojo.game.xp') || 0) + n; localStorage.setItem('dojo.game.xp', String(x)); return x; } catch (_) { return n; } }
  function getXp() { try { return Number(localStorage.getItem('dojo.game.xp') || 0); } catch (_) { return 0; } }
  function gget(k, d) { try { const v = localStorage.getItem('dojo.game.' + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } }
  function gput(k, v) { try { localStorage.setItem('dojo.game.' + k, JSON.stringify(v)); } catch (_) { /* ignore */ } }
  const hintsOn = () => gget('hints', true) !== false;        // hints shown by default
  const gpace = () => { const p = Number(gget('pace', 1.5)); return [0.7, 1, 1.5].includes(p) ? p : 1.5; }; // Relaxed by default

  function renderHome() {
    stopTimer();
    const lvl = 1 + Math.floor(getXp() / 1000);
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-home">
        <button class="g-x" id="gClose" title="Exit (Esc)">✕</button>
        <button class="g-back" id="gBack">← Modes</button>
        <div class="g-hero">
          <div class="g-logo">🏃 Arcade Run</div>
          <div class="g-tag">Answer fast, build combos, survive the surprises. Pick a track:</div>
          <div class="g-xp">⭐ Level ${lvl} · ${getXp().toLocaleString()} XP</div>
        </div>
        <div class="g-tracks">${TRACK_KEYS.map((k) => {
          const t = TRACKS[k];
          return `<button class="g-track" data-k="${k}"><span class="gt-ic">${t.icon}</span><span class="gt-l">${esc(t.label)}</span>
            <span class="gt-meta">${t.pool.length} questions</span>
            <span class="gt-best">${hs(k) ? '🏆 best ' + hs(k).toLocaleString() : 'no score yet'}</span></button>`;
        }).join('')}</div>
        <div class="g-how">
          <b>How to play.</b> ❤️ 3 lives · correct answers build a <b>combo ×</b> multiplier · faster = more points ·
          questions get harder as you go. Between rounds a random <b>event card</b> flips — some help, some bite.
          Spend power-ups (🔎 50/50, 🧊 Freeze, ⏭️ Skip) wisely. Run ends at 0 lives.
          💡 A <b>hint</b> shows on every question by default (tap it to hide), and the <b>timer is relaxed</b> for learning — change both under <b>Learner settings</b> on the mode screen.
        </div>
      </div>`;
    $('#gClose').onclick = closeGame;
    $('#gBack').onclick = renderLanding;
    $$('#gameRoot .g-track').forEach((b) => b.onclick = () => startRun(b.dataset.k));
  }

  function startRun(track) {
    const t = TRACKS[track];
    if (track === 'python') warmPy(); if (track === 'sql' || track === 'devops') warmSql();
    const buckets = {}; DIFFS.forEach((d) => buckets[d] = []);
    t.pool.forEach((q) => (buckets[q.difficulty] || buckets.Medium).push(q));
    st = {
      track, engine: t.engine, buckets, used: new Set(), round: 0,
      score: 0, lives: 3, combo: 0, maxCombo: 0, correct: 0, shield: 0,
      sudden: 0, suddenMult: 1, pow: { fifty: 0, freeze: 0, skip: 0 }, misses: [], pending: null, mod: null,
    };
    nextRound();
  }

  function pickItem() {
    const want = st.mod && st.mod.forceHard ? rnd(['Hard', 'Extreme']) : rampDiff(st.round);
    const order = [want, 'Medium', 'Easy', 'Hard', 'Extreme'];
    for (const d of order) {
      const avail = (st.buckets[d] || []).filter((q) => !st.used.has(q.id));
      if (avail.length) { const q = rnd(avail); st.used.add(q.id); return q; }
    }
    st.used.clear(); // exhausted — allow repeats
    const all = TRACKS[st.track].pool; const q = rnd(all); st.used.add(q.id); return q;
  }

  function nextRound() {
    // event between rounds (not before the very first)
    if (st.round > 0 && !st.pending) {
      const due = st.round % 3 === 0 || Math.random() < 0.34;
      if (due) { st.pending = drawEvent(); return showEvent(); }
    }
    st.pending = null;
    st.round++;
    st.mod = { mult: 1, timeScale: 1, speed: 1, riskLives: 1 };
    if (st._evApply) { st._evApply(st.mod, st); st._evApply = null; }
    const item = pickItem();
    st.item = item;
    renderQuestion(item);
  }

  function showEvent() {
    const ev = st.pending; stopTimer();
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-event">
        ${hud()}
        <div class="g-eventcard" id="gEv">
          <div class="g-ev-face g-ev-back">?</div>
          <div class="g-ev-face g-ev-front">
            <div class="ev-ic">${ev.icon}</div><div class="ev-name">${esc(ev.name)}</div>
            <div class="ev-desc" id="evDesc">${esc(ev.desc)}</div>
            <button class="btn primary" id="evGo">Continue →</button>
          </div>
        </div>
        <div class="g-ev-hint">tap the card</div>
      </div>`;
    const card = $('#gEv');
    const flip = () => {
      if (card.classList.contains('flipped')) return;
      card.classList.add('flipped');
      $('.g-ev-hint').style.visibility = 'hidden';
      if (ev.immediate) {
        const msg = applyImmediate(ev);
        if (msg) $('#evDesc').innerHTML = msg;
        renderHudInto();
      } else { st._evApply = ev.apply; }
    };
    card.onclick = flip;
    $('#evGo').onclick = (e) => { e.stopPropagation(); if (!card.classList.contains('flipped')) return flip(); st.pending = null; nextRound(); };
  }
  function applyImmediate(ev) {
    if (ev.id === 'mystery') {
      const roll = rnd(['life', 'points', 'fifty', 'freeze', 'skip']);
      if (roll === 'life') { st.lives++; return '🎉 An <b>extra life</b>! ❤️'; }
      if (roll === 'points') { const p = 300 + Math.floor(Math.random() * 500); st.score += p; return `💰 <b>+${p} points!</b>`; }
      if (roll === 'fifty') { st.pow.fifty++; return '🔎 A <b>50/50</b> for your kit!'; }
      if (roll === 'freeze') { st.pow.freeze++; return '🧊 A <b>Freeze</b> for your kit!'; }
      st.pow.skip++; return '⏭️ A <b>Skip</b> for your kit!';
    }
    if (ev.apply) ev.apply(st.mod || {}, st);
    return '';
  }

  /* ------------------------------------------------ HUD */
  function hearts() { return '❤️'.repeat(Math.max(0, st.lives)) + (st.shield ? ` <span class="g-shield">🛡️×${st.shield}</span>` : ''); }
  function hud() {
    if (st.mode === 'quest') return questHud();
    const mult = comboMult().toFixed(2).replace(/\.00$/, '');
    return `<div class="g-hud" id="gHud">
      <button class="g-x" id="gQuit" title="Quit run">✕</button>
      <div class="g-hud-l"><span class="g-ic">${TRACKS[st.track].icon}</span><span class="g-lives">${hearts()}</span></div>
      <div class="g-hud-c"><div class="g-score" id="gScore">${st.score.toLocaleString()}</div><div class="g-sub">Round ${st.round || 1}${st.sudden ? ' · 💀 Sudden Death ' + st.sudden : ''}</div></div>
      <div class="g-hud-r"><div class="g-combo ${st.combo >= 2 ? 'on' : ''}" id="gCombo">${st.combo >= 2 ? '🔥 ×' + mult + ' combo' : ''}</div></div>
    </div>`;
  }
  function renderHudInto() { const h = $('#gHud'); if (h) h.outerHTML = hud(); bindQuit(); }
  function bindQuit() {
    const q = $('#gQuit'); if (!q) return;
    q.onclick = () => {
      const quest = st && st.mode === 'quest';
      if (confirm(quest ? 'Leave this quest? You can retry it later — progress on it is not saved.' : 'Quit this run? Your run score won\'t be saved.')) {
        if (quest && st.onQuit) st.onQuit(); else renderHome();
      }
    };
  }
  const comboMult = () => Math.min(1 + 0.15 * st.combo, 3) * (st.mod ? st.mod.mult : 1) * (st.sudden ? st.suddenMult : 1);

  /* ------------------------------------------------ hints (shown by default, user can hide) */
  function hintBlock(item) {
    if (!item || !item.hint) return '';
    const on = hintsOn();
    return `<div class="g-hint ${on ? '' : 'off'}" id="gHint">
      <button class="g-hint-toggle" id="gHintToggle" type="button">${on ? '💡 Hint — tap to hide' : '💡 Show hint'}</button>
      <div class="g-hint-body">${item.hint}</div>
    </div>`;
  }
  function bindHint() {
    const t = $('#gHintToggle'); if (!t) return;
    t.onclick = () => {
      const on = !hintsOn(); gput('hints', on);
      const box = $('#gHint'); if (box) box.classList.toggle('off', !on);
      t.textContent = on ? '💡 Hint — tap to hide' : '💡 Show hint';
    };
  }

  /* ------------------------------------------------ question rendering */
  function renderQuestion(item) {
    busy = false; selected = new Set(); removed = new Set();
    const isQuiz = st.engine === 'quiz';
    const base = isQuiz ? QUIZ_TIME[item.difficulty] : CODE_TIME[item.difficulty];
    st.limit = Math.max(10, Math.round(base * st.mod.timeScale * gpace()));
    st.left = st.limit; st.frozen = false;
    const diagram = (window.Diagram && item.diagram && !item.diagram.after) ? window.Diagram.render(item.diagram) : '';
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-play">
        ${hud()}
        <div class="g-timer"><div class="g-timer-bar" id="gBar"></div></div>
        <div class="g-qmeta"><span class="g-badge ${item.difficulty}">${item.difficulty}</span>${(item.tags || []).slice(0, 3).map((t) => `<span class="g-tag">${esc(t)}</span>`).join('')}${st.mod.mult > 1 ? `<span class="g-mult">×${st.mod.mult} points</span>` : ''}</div>
        <div class="g-qbody">
          <div class="g-prompt">${item.prompt}</div>
          ${diagram}
          ${hintBlock(item)}
          ${isQuiz ? quizArea(item) : codeArea(item)}
        </div>
        <div class="g-powbar" id="gPow"></div>
        <div class="g-feedback" id="gFb"></div>
      </div>`;
    bindQuit();
    bindHint();
    if (isQuiz) bindQuiz(item); else bindCode(item);
    renderPow();
    startTimer();
  }

  function quizArea(item) {
    const multi = item.answer.length > 1;
    st.order = item.options.map((_, i) => i).sort(() => Math.random() - 0.5);
    return `<div class="g-opts ${multi ? 'multi' : ''}">${st.order.map((oi, di) =>
      `<button class="g-opt" data-oi="${oi}"><span class="g-let">${String.fromCharCode(65 + di)}</span><span class="g-ot">${item.options[oi]}</span></button>`).join('')}
      ${multi ? '<button class="btn primary g-submit" id="gSubmit">Submit answer</button>' : ''}</div>`;
  }
  function bindQuiz(item) {
    const multi = item.answer.length > 1;
    $$('#gameRoot .g-opt').forEach((b) => b.onclick = () => {
      if (busy || removed.has(Number(b.dataset.oi))) return;
      const oi = Number(b.dataset.oi);
      if (multi) { b.classList.toggle('sel'); selected.has(oi) ? selected.delete(oi) : selected.add(oi); }
      else { selected = new Set([oi]); submit(item); }
    });
    if (multi) $('#gSubmit').onclick = () => { if (!busy) submit(item); };
  }

  function codeArea(item) {
    return `<div class="g-code"><div class="g-editor" id="gEditor"></div>
      <button class="btn primary g-submit" id="gSubmit">▶ Submit${st.engine === 'config' ? ' & check' : ' & run'}</button>
      ${st.engine === 'python' && !py.ready() ? '<span class="g-pyload" id="gPyLoad">⏳ starting Python…</span>' : ''}</div>`;
  }
  function editorMode(item) {
    if (st.engine === 'sql') return 'text/x-sqlite';
    if (st.engine === 'python') return 'python';
    return { dockerfile: 'dockerfile', yaml: 'yaml', shell: 'shell', hcl: 'hcl' }[item.lang] || (/nginx/.test(item.file || '') ? 'nginx' : 'text/plain');
  }
  function starter(item) {
    if (st.engine === 'sql') return `-- ${item.title}\n-- Tables: ${tablesOf(item.schema).join(', ')}\n\n`;
    if (st.engine === 'python') return item.starter || `${item.sig}\n    \n`;
    return item.starter || '';
  }
  function bindCode(item) {
    cm = CodeMirror($('#gEditor'), {
      value: starter(item), mode: editorMode(item), theme: 'pastel', lineNumbers: true,
      indentUnit: st.engine === 'python' ? 4 : 2, matchBrackets: true, autoCloseBrackets: true,
      extraKeys: { 'Ctrl-Enter': () => !busy && submit(item), 'Cmd-Enter': () => !busy && submit(item), 'Tab': (c) => c.replaceSelection(' '.repeat(c.getOption('indentUnit'))) },
    });
    setTimeout(() => { cm.refresh(); cm.focus(); cm.setCursor(cm.lineCount(), 0); }, 20);
    if (st.engine === 'python' && !py.ready()) py.onready = () => { const el = $('#gPyLoad'); if (el) el.textContent = '🐍 ready'; };
    $('#gSubmit').onclick = () => { if (!busy) submit(item); };
  }

  /* ------------------------------------------------ power-ups */
  function renderPow() {
    const p = st.pow, isQuiz = st.engine === 'quiz';
    const btn = (id, ic, n, label, on) => `<button class="g-pow ${n > 0 && on ? '' : 'off'}" data-p="${id}" ${n > 0 && on ? '' : 'disabled'}>${ic} ${label}${n ? ' ×' + n : ''}</button>`;
    $('#gPow').innerHTML =
      (isQuiz ? btn('fifty', '🔎', p.fifty, '50/50', true) : '') +
      btn('freeze', '🧊', p.freeze, 'Freeze', !st.frozen) +
      btn('skip', '⏭️', p.skip, 'Skip', true);
    $$('#gPow .g-pow').forEach((b) => b.onclick = () => usePow(b.dataset.p));
  }
  function usePow(id) {
    if (busy || st.pow[id] <= 0) return;
    if (id === 'fifty') {
      st.pow.fifty--; const item = st.item; const wrong = st.order.filter((oi) => !item.answer.includes(oi) && !removed.has(oi));
      wrong.sort(() => Math.random() - 0.5).slice(0, 2).forEach((oi) => { removed.add(oi); const b = $(`#gameRoot .g-opt[data-oi="${oi}"]`); if (b) { b.classList.add('removed'); b.disabled = true; } });
    } else if (id === 'freeze') { st.pow.freeze--; st.frozen = true; }
    else if (id === 'skip') { st.pow.skip--; busy = true; stopTimer(); flash('skip'); setTimeout(st.mode === 'quest' ? questSkip : nextRound, 650); return; }
    renderPow();
  }

  /* ------------------------------------------------ timer */
  function startTimer() { stopTimer(); updateBar(); timerIv = setInterval(() => { if (st.frozen) return; st.left -= 0.1; if (st.left <= 0) { st.left = 0; updateBar(); timeUp(); } else updateBar(); }, 100); }
  function stopTimer() { if (timerIv) { clearInterval(timerIv); timerIv = null; } }
  function updateBar() { const bar = $('#gBar'); if (!bar) return; const f = st.left / st.limit; bar.style.width = (f * 100).toFixed(1) + '%'; bar.className = 'g-timer-bar' + (f < 0.25 ? ' danger' : f < 0.5 ? ' warn' : '') + (st.frozen ? ' frozen' : ''); }
  function timeUp() { if (busy) return; busy = true; stopTimer(); resolve({ pass: false, correct: st.engine === 'quiz' ? st.item.answer.map((i) => st.item.options[i]).join(' · ') : st.item.solution, why: '⏰ Out of time!' }, true); }

  /* ------------------------------------------------ submit / resolve */
  async function submit(item) {
    busy = true; stopTimer();
    let answer;
    if (st.engine === 'quiz') { if (!selected.size) { busy = false; startTimer(); return; } answer = [...selected]; }
    else { answer = cm.getValue(); if (!answer.trim()) { busy = false; startTimer(); return; } }
    const sub = $('#gSubmit'); if (sub) { sub.disabled = true; sub.textContent = 'checking…'; }
    let res;
    try { res = await grade(st.engine, item, answer); } catch (e) { res = { pass: false, correct: item.solution, why: e.message }; }
    resolve(res, false);
  }

  function resolve(res, timedOut) {
    const item = st.item, isQuiz = st.engine === 'quiz';
    if (isQuiz) {
      $$('#gameRoot .g-opt').forEach((b) => { const oi = Number(b.dataset.oi); if (item.answer.includes(oi)) b.classList.add('correct'); else if (selected.has(oi)) b.classList.add('wrong'); b.disabled = true; });
    }
    if (st.mode === 'quest') return questResolve(res, timedOut);
    if (res.pass) {
      st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo); st.correct++;
      const timeFactor = 1 + (st.left / st.limit) * (st.mod.speed || 1);
      const gained = Math.round(BASE_PTS[item.difficulty] * comboMult() * timeFactor);
      st.score += gained;
      if (st.sudden > 0) st.sudden--;
      if (st.sudden === 0) st.suddenMult = 1;
      flash('correct', `+${gained.toLocaleString()}${st.combo >= 2 ? '  🔥×' + comboMult().toFixed(1) : ''}`);
      bumpScore();
      setTimeout(nextRound, isQuiz ? 820 : 520);
    } else {
      st.combo = 0;
      let lost = 0;
      if (st.shield > 0) { st.shield--; flash('shield', '🛡️ Shield saved you!'); }
      else {
        lost = st.mod.riskLives || 1; st.lives -= lost;
        if (st.sudden > 0) st.lives = 0; // sudden death: any miss ends it
        st.misses.push({ item, correct: res.correct, why: res.why });
        flash('wrong', (timedOut ? '⏰ Out of time' : '✗ ' + (res.why || 'Not quite')) + (lost > 1 ? `  −${lost} ❤️` : ''), res);
      }
      if (st.sudden === 0) st.suddenMult = 1;
      renderHudInto();
      if (st.lives <= 0) { setTimeout(endRun, 1400); return; }
      setTimeout(nextRound, res.pass ? 600 : 1500);
    }
  }
  function bumpScore() { const s = $('#gScore'); if (s) { s.textContent = st.score.toLocaleString(); s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); } const h = $('#gHud'); if (h) h.outerHTML = hud(); bindQuit(); }

  function flash(kind, text, res) {
    const fb = $('#gFb'); if (!fb) return;
    let extra = '';
    if (kind === 'wrong' && res) extra = `<div class="fb-correct"><b>Answer:</b> ${esc(trunc(res.correct, 160))}</div>`;
    fb.className = 'g-feedback show ' + kind;
    fb.innerHTML = `<div class="fb-main">${esc(text || '')}</div>${extra}`;
  }
  const trunc = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));

  /* ------------------------------------------------ end of run */
  function endRun() {
    stopTimer();
    const prevHigh = hs(st.track), isHigh = st.score > prevHigh;
    if (isHigh) setHs(st.track, st.score);
    const xpGain = Math.round(st.score / 20) + st.correct * 5;
    addXp(xpGain);
    const acc = st.round ? Math.round((st.correct / Math.max(1, st.round)) * 100) : 0;
    const missByTag = {};
    st.misses.forEach((m) => (m.item.tags || ['general']).forEach((t) => { missByTag[t] = (missByTag[t] || 0) + 1; }));
    const weak = Object.entries(missByTag).sort((a, b) => b[1] - a[1]).slice(0, 4).map((e) => e[0]);
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-over">
        <button class="g-x" id="gClose2">✕</button>
        <div class="g-over-head">
          <div class="g-over-title">${isHigh ? '🏆 New High Score!' : 'Run Over'}</div>
          <div class="g-finalscore">${st.score.toLocaleString()}</div>
          <div class="g-over-sub">${TRACKS[st.track].icon} ${esc(TRACKS[st.track].label)} · best ${hs(st.track).toLocaleString()} · +${xpGain} XP</div>
        </div>
        <div class="g-stats">
          <div class="g-stat"><b>${st.correct}</b><span>correct</span></div>
          <div class="g-stat"><b>${st.round}</b><span>rounds</span></div>
          <div class="g-stat"><b>${acc}%</b><span>accuracy</span></div>
          <div class="g-stat"><b>🔥 ${(Math.min(1 + 0.15 * st.maxCombo, 3)).toFixed(1)}×</b><span>best combo</span></div>
        </div>
        ${st.misses.length ? `
          <div class="g-review">
            <div class="g-review-h">📋 Review — ${st.misses.length} to revisit${weak.length ? ` · weak spots: ${weak.map((w) => `<span class="g-tag">${esc(w)}</span>`).join(' ')}` : ''}</div>
            ${st.misses.slice(0, 8).map((m) => `
              <div class="g-miss">
                <div class="g-miss-q"><span class="g-badge ${m.item.difficulty}">${m.item.difficulty}</span> ${esc(trunc(m.item.prompt.replace(/<[^>]+>/g, ' '), 150))}</div>
                <div class="g-miss-a"><b>Answer:</b> ${esc(trunc(m.correct, 180))}</div>
                <div class="g-miss-act"><button class="btn sm" data-prac="${m.item.projectId || m.item.id}">✎ Practice</button></div>
              </div>`).join('')}
            <div class="g-review-foot"><button class="btn" id="gNotes">📖 Open Study Notes for ${esc(TRACKS[st.track].label)}</button></div>
          </div>` : '<div class="g-review"><div class="g-review-h">✨ Flawless — no misses to review!</div></div>'}
        <div class="g-over-actions">
          <button class="btn primary" id="gAgain">↺ Play again</button>
          <button class="btn" id="gChange">Change track</button>
          <button class="btn" id="gExit">Exit to practice</button>
        </div>
      </div>`;
    const track = st.track;
    $('#gClose2').onclick = closeGame;
    $('#gAgain').onclick = () => startRun(track);
    $('#gChange').onclick = renderHome;
    $('#gExit').onclick = closeGame;
    const nb = $('#gNotes'); if (nb) nb.onclick = () => { closeGame(); if (window.DojoOpenNotes) window.DojoOpenNotes(track); };
    $$('#gameRoot [data-prac]').forEach((b) => b.onclick = () => { const id = b.dataset.prac; closeGame(); if (window.DojoPractice) window.DojoPractice(track, id); });
  }

  /* ================================================================
   *  MODE LANDING
   * ================================================================ */
  function renderLanding() {
    stopTimer(); st = null;
    const lvl = 1 + Math.floor(getXp() / 1000);
    const w = world();
    const zonesDone = Object.values(w.zoneDone).filter(Boolean).length;
    const anyArcade = TRACK_KEYS.some((k) => hs(k) > 0);
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-landing">
        <button class="g-x" id="gClose" title="Exit (Esc)">✕</button>
        <div class="g-hero">
          <div class="g-logo">🎮 Game Mode</div>
          <div class="g-tag">Two ways to level up. Explore a world, or chase a high score.</div>
          <div class="g-xp">⭐ Level ${lvl} · ${getXp().toLocaleString()} XP · 🪙 ${w.coins.toLocaleString()} coins</div>
        </div>
        <div class="g-settings">
          <span class="gs-lab">Learner settings</span>
          <button class="gs-btn ${hintsOn() ? 'on' : ''}" id="setHints">💡 Hints: <b>${hintsOn() ? 'On' : 'Off'}</b></button>
          <span class="gs-pace">⏱ Timer:
            ${[[1.5, 'Relaxed'], [1, 'Standard'], [0.7, 'Brisk']].map(([p, l]) => `<button class="gs-p ${gpace() === p ? 'on' : ''}" data-p="${p}">${l}</button>`).join('')}
          </span>
        </div>
        <div class="g-modes">
          <button class="g-mode adventure" id="mAdv">
            <span class="gm-ic">🗺️</span>
            <span class="gm-t">Quest World</span>
            <span class="gm-d">Travel across 5 lands. Clear the quests on each map, beat the guardian, and open the gate to the next stage.</span>
            <span class="gm-badge">${zonesDone ? `🏅 ${zonesDone}/5 stages cleared` : '✨ New adventure'}</span>
          </button>
          <button class="g-mode arcade" id="mArc">
            <span class="gm-ic">🏃</span>
            <span class="gm-t">Arcade Run</span>
            <span class="gm-d">Endless single-track gauntlet. Combos, surprise event cards, power-ups — survive as long as you can.</span>
            <span class="gm-badge">${anyArcade ? '🏆 high scores saved' : '⚡ fast & furious'}</span>
          </button>
        </div>
        <div class="g-how">
          <b>Tip.</b> Quest World is the journey — bite-sized quests, a character that travels the map, treasure and
          surprises along the way, graded on the very same questions as Practice. Arcade Run is the time-trial.
        </div>
      </div>`;
    $('#gClose').onclick = closeGame;
    $('#mAdv').onclick = renderWorld;
    $('#mArc').onclick = renderHome;
    $('#setHints').onclick = () => { gput('hints', !hintsOn()); renderLanding(); };
    $$('#gameRoot .gs-p').forEach((b) => b.onclick = () => { gput('pace', Number(b.dataset.p)); renderLanding(); });
  }

  /* ================================================================
   *  QUEST WORLD  — exploratory adventure over the same question banks
   * ================================================================ */
  const WKEY = 'dojo.quest.v1';
  let W = null;
  function wfresh() { return { coins: 40, inv: { fifty: 1, freeze: 1, skip: 0, shield: 0 }, cleared: {}, zoneDone: {}, hero: { zi: 0, ni: 0 } }; }
  function world() {
    if (W) return W;
    try { W = JSON.parse(localStorage.getItem(WKEY)); } catch (_) { W = null; }
    if (!W || typeof W !== 'object') W = wfresh();
    W.inv = Object.assign({ fifty: 0, freeze: 0, skip: 0, shield: 0 }, W.inv || {});
    W.cleared = W.cleared || {}; W.zoneDone = W.zoneDone || {}; W.hero = W.hero || { zi: 0, ni: 0 };
    if (typeof W.coins !== 'number') W.coins = 40;
    return W;
  }
  function wsave() { try { localStorage.setItem(WKEY, JSON.stringify(world())); } catch (_) { /* ignore */ } }

  const ZONES = [
    { track: 'sql', name: 'Query Valley', emoji: '🗄️', sky: 'valley', line: 'Rolling meadows where the data flows in neat little rivers.' },
    { track: 'python', name: 'Serpent Forest', emoji: '🐍', sky: 'forest', line: 'A tangled wood that rewards clean, readable paths.' },
    { track: 'devops', name: 'Container Harbor', emoji: '🐳', sky: 'harbor', line: 'Docks of stacked crates, cranes, and infrastructure as far as the eye can see.' },
    { track: 'security', name: 'Cipher Keep', emoji: '🔐', sky: 'keep', line: 'A fortress of locked gates — prove you can be trusted to pass.' },
    { track: 'ai', name: 'Neural Observatory', emoji: '🤖', sky: 'space', line: 'A tower among the stars where models reason about the world.' },
  ];
  const NODE_TMPL = [
    { t: 'train', icon: '🏕️', name: 'Training Camp', diffs: ['Easy', 'Easy', 'Easy'], need: 2 },
    { t: 'duel', icon: '⚔️', name: 'Crossroads Duel', diffs: ['Easy', 'Medium', 'Medium'], need: 2 },
    { t: 'shop', icon: '🏪', name: 'Traveling Merchant' },
    { t: 'puzzle', icon: '🧩', name: 'Riddle Gate', diffs: ['Medium', 'Medium', 'Hard', 'Hard'], need: 3 },
    { t: 'boss', icon: '👹', name: 'Zone Guardian', diffs: ['Hard', 'Hard', 'Extreme', 'Extreme', 'Extreme'], need: 3 },
  ];
  const POS = [{ x: 13, y: 76 }, { x: 33, y: 44 }, { x: 51, y: 68 }, { x: 70, y: 36 }, { x: 88, y: 60 }];
  const zoneUnlocked = (zi) => zi === 0 || !!world().zoneDone[zi - 1];
  const isCleared = (zi, ni) => !!world().cleared[zi + ':' + ni];
  const nodeUnlocked = (zi, ni) => zoneUnlocked(zi) && (ni === 0 || isCleared(zi, ni - 1));
  function firstOpen(zi) { for (let ni = 0; ni < NODE_TMPL.length; ni++) if (!isCleared(zi, ni)) return ni; return NODE_TMPL.length - 1; }

  /* ---- world map (the 5 stages) ---- */
  function renderWorld() {
    stopTimer(); st = null;
    const w = world();
    const lvl = 1 + Math.floor(getXp() / 1000);
    const cards = ZONES.map((z, zi) => {
      const unlocked = zoneUnlocked(zi), done = !!w.zoneDone[zi];
      const total = NODE_TMPL.length;
      const cleared = NODE_TMPL.reduce((n, _, ni) => n + (isCleared(zi, ni) ? 1 : 0), 0);
      const pct = Math.round((cleared / total) * 100);
      const status = done ? '<span class="z-st done">✓ Cleared</span>' : unlocked ? '<span class="z-st cur">▶ Open</span>' : '<span class="z-st lock">🔒 Locked</span>';
      return `
        <button class="z-card sky-${z.sky} ${unlocked ? '' : 'locked'} ${done ? 'done' : ''}" data-zi="${zi}" ${unlocked ? '' : 'disabled'}>
          <div class="z-emoji">${z.emoji}</div>
          <div class="z-body">
            <div class="z-name">Stage ${zi + 1} · ${esc(z.name)} ${status}</div>
            <div class="z-line">${esc(z.line)}</div>
            <div class="z-prog"><div class="z-prog-bar" style="width:${pct}%"></div></div>
            <div class="z-sub">${esc(TRACKS[z.track].label)} · ${cleared}/${total} stops</div>
          </div>
          ${unlocked ? '' : '<div class="z-gate">🚪 Beat the previous guardian to open</div>'}
        </button>
        ${zi < ZONES.length - 1 ? `<div class="z-road ${w.zoneDone[zi] ? 'open' : ''}"><span>${w.zoneDone[zi] ? '🟢' : '🔒'}</span></div>` : ''}`;
    }).join('');
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-world">
        <button class="g-x" id="gClose" title="Exit (Esc)">✕</button>
        <button class="g-back" id="gBack">← Modes</button>
        <div class="w-top">
          <div class="w-title">🗺️ Quest World</div>
          <div class="w-stats">⭐ Lv ${lvl} · 🪙 ${w.coins.toLocaleString()} · 🎒 ${w.inv.fifty}×🔎 ${w.inv.freeze}×🧊 ${w.inv.skip}×⏭️ ${w.inv.shield}×🛡️</div>
        </div>
        <div class="w-trail">${cards}</div>
        <div class="w-foot"><button class="btn sm ghost-x" id="wReset">↺ Restart adventure</button></div>
      </div>`;
    $('#gClose').onclick = closeGame;
    $('#gBack').onclick = renderLanding;
    $('#wReset').onclick = () => { if (confirm('Restart the whole adventure? Your map progress, coins and items reset. (Arcade high scores and XP are kept.)')) { W = wfresh(); wsave(); renderWorld(); } };
    $$('#gameRoot .z-card').forEach((b) => b.onclick = () => enterZone(Number(b.dataset.zi)));
  }

  /* ---- zone map (explore + pick a quest) ---- */
  function enterZone(zi) {
    stopTimer(); st = null;
    if (!zoneUnlocked(zi)) return renderWorld();
    const w = world(); const z = ZONES[zi];
    const here = firstOpen(zi);
    w.hero.zi = zi; w.hero.ni = here; wsave();
    const nodesHtml = NODE_TMPL.map((n, ni) => {
      const p = POS[ni], unlocked = nodeUnlocked(zi, ni), cleared = isCleared(zi, ni);
      const cls = cleared ? 'done' : unlocked ? 'open' : 'locked';
      const face = cleared ? '✓' : unlocked ? n.icon : '🔒';
      return `<button class="map-node ${cls} ${n.t}" data-ni="${ni}" ${unlocked ? '' : 'disabled'} style="left:${p.x}%;top:${p.y}%">
          <span class="mn-face">${face}</span><span class="mn-label">${esc(n.name)}</span></button>`;
    }).join('');
    const hp = POS[here];
    const pts = POS.map((p) => `${p.x},${p.y}`).join(' ');
    const litCount = NODE_TMPL.reduce((n, _, ni) => n + (isCleared(zi, ni) ? 1 : 0), 0);
    const litPts = POS.slice(0, Math.min(POS.length, litCount + 1)).map((p) => `${p.x},${p.y}`).join(' ');
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-zone">
        <button class="g-x" id="gClose" title="Exit (Esc)">✕</button>
        <button class="g-back" id="gBack">← World map</button>
        <div class="z-head"><span class="z-h-emoji">${z.emoji}</span>
          <div><div class="z-h-name">Stage ${zi + 1} · ${esc(z.name)}</div>
          <div class="z-h-line">${esc(z.line)} · 🪙 ${w.coins.toLocaleString()}</div></div></div>
        <div class="map-board sky-${z.sky}">
          <svg class="map-path" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline points="${pts}" class="mp-base"/>
            <polyline points="${litPts}" class="mp-lit"/>
          </svg>
          ${nodesHtml}
          <div class="map-hero" style="left:${hp.x}%;top:${hp.y}%">🥷</div>
        </div>
        <div class="z-legend">🏕️ Training · ⚔️ Duel · 🏪 Merchant · 🧩 Riddle Gate · 👹 Guardian — clear a stop to light the path to the next.</div>
      </div>`;
    $('#gClose').onclick = closeGame;
    $('#gBack').onclick = renderWorld;
    $$('#gameRoot .map-node').forEach((b) => b.onclick = () => {
      const ni = Number(b.dataset.ni);
      if (!nodeUnlocked(zi, ni)) return;
      if (NODE_TMPL[ni].t === 'shop') return openShop(zi, ni);
      beginQuest(zi, ni);
    });
  }

  /* ---- merchant ---- */
  const SHOP = [
    { k: 'fifty', ic: '🔎', name: '50/50', desc: 'Removes two wrong options on a quiz question.', cost: 25 },
    { k: 'freeze', ic: '🧊', name: 'Freeze', desc: 'Pauses the timer on one question.', cost: 20 },
    { k: 'skip', ic: '⏭️', name: 'Skip', desc: 'Skips a question — no penalty, no credit.', cost: 30 },
    { k: 'shield', ic: '🛡️', name: 'Lucky Charm', desc: 'Blocks one wrong answer in your next quest.', cost: 45 },
  ];
  function openShop(zi, ni) {
    stopTimer(); st = null;
    const w = world();
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-shop">
        <button class="g-x" id="gClose">✕</button>
        <div class="shop-head"><div class="shop-emoji">🏪</div>
          <div><div class="shop-title">Traveling Merchant</div>
          <div class="shop-sub">"Supplies for the road, friend." · 🪙 <b id="shopCoins">${w.coins.toLocaleString()}</b></div></div></div>
        <div class="shop-grid">${SHOP.map((it) => `
          <div class="shop-item">
            <div class="si-ic">${it.ic}</div>
            <div class="si-name">${it.name} <span class="si-have">×${w.inv[it.k]}</span></div>
            <div class="si-desc">${esc(it.desc)}</div>
            <button class="btn sm primary buy" data-k="${it.k}" data-c="${it.cost}">Buy · 🪙 ${it.cost}</button>
          </div>`).join('')}</div>
        <div class="shop-foot"><button class="btn primary" id="shopLeave">Leave & continue the path →</button></div>
      </div>`;
    $('#gClose').onclick = closeGame;
    const refresh = () => { $('#shopCoins').textContent = world().coins.toLocaleString(); $$('#gameRoot .si-have').forEach((e, i) => e.textContent = '×' + world().inv[SHOP[i].k]); $$('#gameRoot .buy').forEach((b) => b.disabled = world().coins < Number(b.dataset.c)); };
    $$('#gameRoot .buy').forEach((b) => b.onclick = () => {
      const k = b.dataset.k, c = Number(b.dataset.c), ww = world();
      if (ww.coins < c) return;
      ww.coins -= c; ww.inv[k] = (ww.inv[k] || 0) + 1; wsave(); refresh(); flashToast(`Bought ${SHOP.find((s) => s.k === k).name}!`);
    });
    refresh();
    $('#shopLeave').onclick = () => { const ww = world(); ww.cleared[zi + ':' + ni] = true; wsave(); enterZone(zi); };
  }
  function flashToast(msg) {
    let t = $('#gToast');
    if (!t) { t = document.createElement('div'); t.id = 'gToast'; t.className = 'g-toast'; $('#gameRoot').appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(flashToast._t); flashToast._t = setTimeout(() => t.classList.remove('show'), 1400);
  }

  /* ---- surprise encounters (curiosity between the gates) ---- */
  const ENCOUNTERS = [
    { icon: '🧰', name: 'Abandoned Pack', text: 'Someone left supplies behind — a <b>50/50</b> and a <b>Freeze</b> are yours!', apply: () => { st.pow.fifty++; st.pow.freeze++; } },
    { icon: '💰', name: 'Hidden Cache', text: 'You dig up a pouch of coins. <b>+40 🪙</b>', apply: () => { st.coinsEarned += 40; } },
    { icon: '🛡️', name: 'Lucky Charm', text: 'A glittering charm — it will <b>block one wrong answer</b> this quest.', apply: () => { st.shield++; } },
    { icon: '🌀', name: 'Time Rift', text: 'The air shimmers. The <b>next question runs on a faster timer</b> — but you feel sharp.', apply: () => { st.timeBuff = 0.7; } },
    { icon: '🦉', name: 'Wise Owl', text: '"Breathe. You only need a few right to pass — aim true."', apply: () => {} },
    { icon: '🎲', name: 'Gambler\'s Coin', text: 'A stranger flips a coin... <b>+1 Skip</b> for your kit. "Use it well."', apply: () => { st.pow.skip++; } },
  ];
  function maybeEncounter(then) {
    if (st.node.t === 'boss' || Math.random() > 0.45) return then();
    const ev = rnd(ENCOUNTERS);
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-event">
        ${questHud()}
        <div class="g-eventcard" id="gEv">
          <div class="g-ev-face g-ev-back">?</div>
          <div class="g-ev-face g-ev-front">
            <div class="ev-ic">${ev.icon}</div><div class="ev-name">${esc(ev.name)}</div>
            <div class="ev-desc" id="evDesc">${ev.text}</div>
            <button class="btn primary" id="evGo">Continue →</button>
          </div>
        </div>
        <div class="g-ev-hint">a traveler's surprise — tap the card</div>
      </div>`;
    bindQuit();
    const card = $('#gEv'); let flipped = false;
    const flip = () => { if (flipped) return; flipped = true; card.classList.add('flipped'); $('.g-ev-hint').style.visibility = 'hidden'; ev.apply(); renderHudInto(); };
    card.onclick = flip;
    $('#evGo').onclick = (e) => { e.stopPropagation(); if (!flipped) return flip(); then(); };
  }

  /* ---- a quest: ask a short batch, clear by getting `need` right ---- */
  function beginQuest(zi, ni) {
    const z = ZONES[zi], tmpl = NODE_TMPL[ni], t = TRACKS[z.track], w = world();
    if (z.track === 'python') warmPy(); if (z.track === 'sql' || z.track === 'devops') warmSql();
    const buckets = {}; DIFFS.forEach((d) => buckets[d] = []);
    t.pool.forEach((q) => (buckets[q.difficulty] || buckets.Medium).push(q));
    const used = new Set(), qs = [];
    const take = (want) => {
      const order = [want, 'Medium', 'Hard', 'Easy', 'Extreme'];
      for (const d of order) { const avail = (buckets[d] || []).filter((q) => !used.has(q.id)); if (avail.length) { const q = rnd(avail); used.add(q.id); return q; } }
      const q = rnd(t.pool); used.add(q.id); return q;
    };
    tmpl.diffs.forEach((d) => qs.push(take(d)));
    st = {
      mode: 'quest', track: z.track, engine: t.engine, zi, ni, node: tmpl,
      questQs: qs, qi: 0, need: tmpl.need, got: 0, missed: 0, allowedMiss: qs.length - tmpl.need,
      shield: 0, pow: { fifty: w.inv.fifty, freeze: w.inv.freeze, skip: w.inv.skip },
      _res: [], misses: [], coinsEarned: 0, timeBuff: 1, frozen: false, mod: null,
      onQuit: () => enterZone(zi),
    };
    maybeEncounter(askQuestItem);
  }
  function askQuestItem() {
    if (st.qi >= st.questQs.length) return questEnd(st.got >= st.need);
    st.item = st.questQs[st.qi];
    st.mod = { mult: 1, timeScale: st.timeBuff || 1, speed: 1, riskLives: 1 };
    st.timeBuff = 1;
    renderQuestion(st.item);
  }
  function questHud() {
    const total = st.questQs.length;
    const pips = Array.from({ length: total }, (_, i) => {
      if (i < st.qi) return st._res[i] === true ? '<b class="pip ok">●</b>' : st._res[i] === null ? '<b class="pip skip">○</b>' : '<b class="pip no">●</b>';
      return i === st.qi ? '<b class="pip now">◉</b>' : '<b class="pip">○</b>';
    }).join('');
    const livesLeft = Math.max(0, st.allowedMiss - st.missed);
    const hearts = livesLeft > 0 ? '❤️'.repeat(livesLeft) : '💔';
    return `<div class="g-hud" id="gHud">
      <button class="g-x" id="gQuit" title="Leave quest">✕</button>
      <div class="g-hud-l"><span class="g-ic">${ZONES[st.zi].emoji}</span><span class="g-lives">${hearts}</span>${st.shield ? ` <span class="g-shield">🛡️×${st.shield}</span>` : ''}</div>
      <div class="g-hud-c"><div class="q-ptitle">${st.node.icon} ${esc(st.node.name)}</div><div class="g-sub">${st.got}/${st.need} to clear <span class="q-pips">${pips}</span></div></div>
      <div class="g-hud-r"><div class="q-coins">🪙 ${(world().coins + st.coinsEarned).toLocaleString()}</div></div>
    </div>`;
  }
  function questResolve(res, timedOut) {
    const item = st.item;
    if (res.pass) {
      st._res[st.qi] = true; st.got++;
      const gain = Math.round((BASE_PTS[item.difficulty] / 12) * (1 + (st.left / st.limit)));
      st.coinsEarned += gain;
      flash('correct', `✓ +${gain} 🪙`);
    } else {
      st._res[st.qi] = false;
      if (st.shield > 0) { st.shield--; flash('shield', '🛡️ Your charm blocked that mistake!'); }
      else { st.missed++; st.misses.push({ item, correct: res.correct, why: res.why }); flash('wrong', (timedOut ? '⏰ Out of time' : '✗ ' + (res.why || 'Not quite')), res); }
    }
    renderHudInto();
    st.qi++;
    const remaining = st.questQs.length - st.qi;
    setTimeout(() => {
      if (st.got >= st.need) return questEnd(true);
      if (st.missed > st.allowedMiss || st.got + remaining < st.need) return questEnd(false);
      if (st.qi >= st.questQs.length) return questEnd(st.got >= st.need);
      askQuestItem();
    }, res.pass ? 720 : 1450);
  }
  function questSkip() {
    st._res[st.qi] = null; st.qi++;
    const remaining = st.questQs.length - st.qi;
    if (st.got >= st.need) return questEnd(true);
    if (st.got + remaining < st.need) return questEnd(false);
    if (st.qi >= st.questQs.length) return questEnd(st.got >= st.need);
    askQuestItem();
  }
  function questEnd(cleared) {
    stopTimer(); busy = false;
    const w = world(), zi = st.zi, ni = st.ni, tmpl = st.node;
    w.inv.fifty = st.pow.fifty; w.inv.freeze = st.pow.freeze; w.inv.skip = st.pow.skip; w.inv.shield = st.shield;
    let bonus = 0, xpGain = 0, firstClear = false, zoneBeaten = false, nextZone = null;
    if (cleared) {
      const key = zi + ':' + ni; firstClear = !w.cleared[key]; w.cleared[key] = true;
      bonus = tmpl.t === 'boss' ? 200 : 70;
      w.coins += st.coinsEarned + (firstClear ? bonus : Math.round(bonus / 3));
      xpGain = Math.round(st.coinsEarned) + (firstClear ? (tmpl.t === 'boss' ? 150 : 55) : 8);
      if (firstClear) addXp(xpGain);
      if (tmpl.t === 'boss' && !w.zoneDone[zi]) { w.zoneDone[zi] = true; zoneBeaten = true; if (zi < ZONES.length - 1) nextZone = zi + 1; }
      if (ni < NODE_TMPL.length - 1) w.hero = { zi, ni: ni + 1 }; else if (zi < ZONES.length - 1) w.hero = { zi: zi + 1, ni: 0 };
    } else {
      w.coins += Math.round(st.coinsEarned / 2);
    }
    wsave();
    renderQuestResult({ cleared, bonus, xpGain, firstClear, zoneBeaten, nextZone, zi, ni, tmpl });
  }
  function renderQuestResult(r) {
    const w = world(), z = ZONES[r.zi], track = ZONES[r.zi].track;
    const title = r.cleared
      ? (r.zoneBeaten ? '🏆 Guardian Defeated!' : r.tmpl.t === 'boss' ? '👑 Boss Cleared!' : '✨ Quest Cleared!')
      : '💤 Quest Failed';
    const sub = r.cleared
      ? `${r.got || st.got}/${st.need} correct · +${(st.coinsEarned + (r.firstClear ? r.bonus : Math.round(r.bonus / 3))).toLocaleString()} 🪙${r.firstClear ? ` · +${r.xpGain} XP` : ' (replayed)'}`
      : `You needed ${st.need} right — got ${st.got}. Shake it off and try again.`;
    const misses = st.misses;
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-over g-qresult ${r.cleared ? 'win' : 'lose'}">
        <button class="g-x" id="gClose2">✕</button>
        <div class="g-over-head">
          <div class="qr-emoji">${r.cleared ? (r.zoneBeaten ? '🎉' : '🗝️') : '🪦'}</div>
          <div class="g-over-title">${title}</div>
          <div class="g-over-sub">${z.emoji} ${esc(z.name)} · ${esc(st.node.name)} · ${sub}</div>
        </div>
        ${r.zoneBeaten ? `<div class="qr-gate">🚪 The gate to <b>${r.nextZone != null ? esc(ZONES[r.nextZone].name) : 'the next realm'}</b> swings open!</div>` : ''}
        ${misses.length ? `
          <div class="g-review">
            <div class="g-review-h">📋 Worth another look (${misses.length})</div>
            ${misses.slice(0, 6).map((m) => `
              <div class="g-miss">
                <div class="g-miss-q"><span class="g-badge ${m.item.difficulty}">${m.item.difficulty}</span> ${esc(trunc(m.item.prompt.replace(/<[^>]+>/g, ' '), 140))}</div>
                <div class="g-miss-a"><b>Answer:</b> ${esc(trunc(m.correct, 170))}</div>
                <div class="g-miss-act"><button class="btn sm" data-prac="${m.item.projectId || m.item.id}">✎ Practice</button></div>
              </div>`).join('')}
            <div class="g-review-foot"><button class="btn" id="gNotes">📖 Study Notes for ${esc(TRACKS[track].label)}</button></div>
          </div>` : (r.cleared ? '<div class="g-review"><div class="g-review-h">✨ Flawless clear — nothing to review!</div></div>' : '')}
        <div class="g-over-actions">
          ${r.cleared ? '' : `<button class="btn primary" id="qrRetry">↺ Retry quest</button>`}
          ${r.nextZone != null ? `<button class="btn primary" id="qrTravel">🚪 Travel to ${esc(ZONES[r.nextZone].name)} →</button>` : ''}
          <button class="btn" id="qrMap">🗺️ Zone map</button>
          <button class="btn" id="qrWorld">🌍 World map</button>
        </div>
      </div>`;
    const zi = r.zi, ni = r.ni;
    $('#gClose2').onclick = closeGame;
    const rt = $('#qrRetry'); if (rt) rt.onclick = () => beginQuest(zi, ni);
    const tv = $('#qrTravel'); if (tv) tv.onclick = () => enterZone(r.nextZone);
    $('#qrMap').onclick = () => enterZone(zi);
    $('#qrWorld').onclick = renderWorld;
    const nb = $('#gNotes'); if (nb) nb.onclick = () => { closeGame(); if (window.DojoOpenNotes) window.DojoOpenNotes(track); };
    $$('#gameRoot [data-prac]').forEach((b) => b.onclick = () => { const id = b.dataset.prac; closeGame(); if (window.DojoPractice) window.DojoPractice(track, id); });
  }

  /* ------------------------------------------------ boot */
  function init() {
    const btn = $('#btnGame');
    if (btn) btn.onclick = openGame;
    document.addEventListener('keydown', (e) => {
      if ($('#gameRoot').classList.contains('hidden')) return;
      if (e.key === 'Escape') { if (st) { if (confirm(st.mode === 'quest' ? 'Leave this quest?' : 'Quit this run?')) { if (st.mode === 'quest' && st.onQuit) st.onQuit(); else renderHome(); } } else closeGame(); }
      if (st && st.engine === 'quiz' && !busy && /^[1-9]$/.test(e.key)) { const b = $$('#gameRoot .g-opt')[Number(e.key) - 1]; if (b && !b.disabled) b.click(); }
    });
    window.addEventListener('hashchange', () => { if (location.hash === '#game') openGame(); });
    if (location.hash === '#game') openGame();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
