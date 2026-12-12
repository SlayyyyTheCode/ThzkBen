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
    stopTimer(); stopOverworld(); $('#gameRoot').classList.add('hidden'); document.body.classList.remove('game-open'); st = null;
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
    if (st.mode === 'battle') return battleHud();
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
      const inBattle = st && st.mode === 'battle';
      if (confirm(inBattle ? 'Run away from this battle?' : 'Quit this run? Your run score won\'t be saved.')) {
        if (inBattle && st.onQuit) st.onQuit(); else renderHome();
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
    else if (id === 'skip') { st.pow.skip--; busy = true; stopTimer(); flash('skip'); setTimeout(st.mode === 'battle' ? battleSkip : nextRound, 650); return; }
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
    if (st.mode === 'battle') return battleResolve(res, timedOut);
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
    stopTimer(); st = null; stopOverworld();
    const lvl = levelFromXp();
    const w = world();
    const badges = Object.values(w.badges).filter(Boolean).length;
    const anyArcade = TRACK_KEYS.some((k) => hs(k) > 0);
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-landing">
        <button class="g-x" id="gClose" title="Exit (Esc)">✕</button>
        <div class="g-hero">
          <div class="g-logo">🎮 Game Mode</div>
          <div class="g-tag">Two ways to level up. Roam an open world, or chase a high score.</div>
          <div class="g-xp">⭐ Trainer Lv ${lvl} · ${getXp().toLocaleString()} XP · 🪙 ${w.coins.toLocaleString()} coins · 🏅 ${badges}/5 badges</div>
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
            <span class="gm-t">Dojo Region</span>
            <span class="gm-d">Walk an open world of towns and routes. Wild encounters and gym leaders challenge you with real practice questions — win to earn XP, items and gym badges that open the next town.</span>
            <span class="gm-badge">${badges ? `🏅 ${badges}/5 gym badges` : '✨ Begin your journey'}</span>
          </button>
          <button class="g-mode arcade" id="mArc">
            <span class="gm-ic">🏃</span>
            <span class="gm-t">Arcade Run</span>
            <span class="gm-d">Endless single-track gauntlet. Combos, surprise event cards, power-ups — survive as long as you can.</span>
            <span class="gm-badge">${anyArcade ? '🏆 high scores saved' : '⚡ fast & furious'}</span>
          </button>
        </div>
        <div class="g-how">
          <b>Tip.</b> The Dojo Region is a top-down adventure: step into tall grass for a wild challenge, or walk into a
          gym to battle its leader. Every battle is graded on the <b>same practice questions</b> (same datasets, IDE and hints),
          on your chosen relaxed timer. Beat a gym to earn its badge and unlock the road onward.
        </div>
      </div>`;
    $('#gClose').onclick = closeGame;
    $('#mAdv').onclick = () => openOverworld();
    $('#mArc').onclick = renderHome;
    $('#setHints').onclick = () => { gput('hints', !hintsOn()); renderLanding(); };
    $$('#gameRoot .gs-p').forEach((b) => b.onclick = () => { gput('pace', Number(b.dataset.p)); renderLanding(); });
  }

  /* ================================================================
   *  DOJO REGION  — a HeartGold-style overworld over the practice banks.
   *  Original tiles + creatures (no third-party assets). Each encounter
   *  launches a real practice question; winning grants XP, items, badges.
   * ================================================================ */
  const AKEY = 'dojo.adv.v1';
  let W = null;
  function afresh() { return { pos: null, badges: {}, inv: { fifty: 1, freeze: 1, skip: 0 }, coins: 40, caught: 0, wins: 0, dex: {}, npcBeat: {} }; }
  function world() {
    if (W) return W;
    try { W = JSON.parse(localStorage.getItem(AKEY)); } catch (_) { W = null; }
    if (!W || typeof W !== 'object') W = afresh();
    W.inv = Object.assign({ fifty: 0, freeze: 0, skip: 0 }, W.inv || {});
    W.badges = W.badges || {}; W.dex = W.dex || {}; W.npcBeat = W.npcBeat || {};
    if (typeof W.coins !== 'number') W.coins = 40;
    return W;
  }
  function wsave() { try { localStorage.setItem(AKEY, JSON.stringify(world())); } catch (_) { /* ignore */ } }
  const levelFromXp = () => 1 + Math.floor(getXp() / 300);

  const ZTRACK = ['sql', 'python', 'devops', 'security', 'ai'];
  const ZMETA = {
    sql: { name: 'Query Town', leader: 'Warden Codd', foes: ['Datawisp', 'Selectra', 'Joinix'], emoji: '📊', color: '#5aa9e6' },
    python: { name: 'Serpent Village', leader: 'Elder Guido', foes: ['Serpy', 'Indento', 'Listara'], emoji: '🐍', color: '#6ad59b' },
    devops: { name: 'Harbor City', leader: 'Captain Moby', foes: ['Whalegg', 'Cratesaur', 'Terrabyte'], emoji: '🐳', color: '#4dc3d6' },
    security: { name: 'Cipher Keep', leader: 'Keeper Cross', foes: ['Lockite', 'Tunnelon', 'Certiphar'], emoji: '🔐', color: '#c77dff' },
    ai: { name: 'Observatory Peak', leader: 'Sage Turing', foes: ['Neuronox', 'Ragolem', 'Promptyr'], emoji: '🤖', color: '#ff9f68' },
  };

  /* ---- tiles ---- */
  const T_GRASS = 0, T_TALL = 1, T_PATH = 2, T_WATER = 3, T_TREE = 4, T_WALL = 5, T_ROOF = 6, T_GYM = 7, T_GATE = 8, T_FLOOR = 9, T_SIGN = 10, T_FLOWER = 11, T_SAND = 12, T_SHOP = 13;
  const WALKABLE = new Set([T_GRASS, T_TALL, T_PATH, T_FLOOR, T_FLOWER, T_SAND]);
  const TILE = 34;

  /* ---- map build (deterministic) ---- */
  function buildMap() {
    const w = 40, h = 26;
    const M = Array.from({ length: h }, () => new Array(w).fill(T_GRASS));
    const R = Array.from({ length: h }, () => new Array(w).fill(-1));
    const inb = (x, y) => x >= 0 && x < w && y >= 0 && y < h;
    const set = (x, y, t) => { if (inb(x, y)) M[y][x] = t; };
    const rectF = (x, y, ww, hh, t) => { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) set(x + i, y + j, t); };
    let seed = 20261211; const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    // tree border
    for (let x = 0; x < w; x++) { set(x, 0, T_TREE); set(x, h - 1, T_TREE); }
    for (let y = 0; y < h; y++) { set(0, y, T_TREE); set(w - 1, y, T_TREE); }
    // scattered trees for texture
    for (let k = 0; k < 85; k++) { const x = 2 + Math.floor(rand() * (w - 4)), y = 2 + Math.floor(rand() * (h - 4)); if (M[y][x] === T_GRASS) set(x, y, T_TREE); }
    // water bay (bottom-left) with a diagonal shore
    for (let y = h - 6; y < h - 1; y++) { const edge = 14 - (y - (h - 6)) * 2; for (let x = 1; x < edge; x++) set(x, y, T_WATER); }
    // towns  (x,y = plaza centre)
    const towns = [
      { x: 6, y: 13, track: 'sql' }, { x: 14, y: 6, track: 'python' }, { x: 21, y: 16, track: 'devops' },
      { x: 29, y: 7, track: 'security' }, { x: 36, y: 16, track: 'ai' },
    ];
    towns.forEach((tn, ti) => {
      rectF(tn.x - 3, tn.y - 2, 7, 6, T_FLOOR);
      for (let j = -2; j < 4; j++) for (let i = -3; i < 4; i++) if (inb(tn.x + i, tn.y + j)) R[tn.y + j][tn.x + i] = ti;
      // gym building at top of plaza; door's south tile stays FLOOR
      set(tn.x - 1, tn.y - 2, T_ROOF); set(tn.x, tn.y - 2, T_ROOF); set(tn.x + 1, tn.y - 2, T_ROOF);
      set(tn.x - 1, tn.y - 1, T_WALL); set(tn.x + 1, tn.y - 1, T_WALL); set(tn.x, tn.y - 1, T_GYM);
      set(tn.x + 2, tn.y + 1, T_SIGN);
      tn.gym = { x: tn.x, y: tn.y - 1 };
    });
    // a shop in the starting town (door on the left edge of the plaza)
    set(towns[0].x - 3, towns[0].y, T_SHOP);
    // routes
    const gates = [];
    const carve = (a, b, ti) => {
      const pts = [];
      const put = (x, y) => { if (!inb(x, y)) return; const t = M[y][x]; if ([T_FLOOR, T_GYM, T_WALL, T_ROOF, T_SHOP, T_WATER, T_SIGN].includes(t)) return; if (t !== T_PATH) set(x, y, T_PATH); if (R[y][x] === -1) R[y][x] = ti; pts.push([x, y]); };
      let x = a.x, y = a.y; const sx = Math.sign(b.x - x); while (x !== b.x) { put(x, y); x += sx; }
      const sy = Math.sign(b.y - y); while (y !== b.y) { put(x, y); y += sy; } put(x, y);
      return pts;
    };
    for (let i = 0; i < towns.length - 1; i++) {
      const pts = carve(towns[i], towns[i + 1], i);
      if (pts.length > 4) { const g = pts[Math.floor(pts.length * 0.62)]; set(g[0], g[1], T_GATE); gates.push({ x: g[0], y: g[1], need: i }); }
    }
    // tall grass + flowers along routes
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      if (M[y][x] !== T_GRASS) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => M[y + dy][x + dx] === T_PATH);
      if (near && R[y][x] !== -1) { const r = rand(); if (r < 0.45) { set(x, y, T_TALL); } else if (r < 0.52) set(x, y, T_FLOWER); }
    }
    // guarantee some tall grass per region (near each route midpoint)
    for (let i = 0; i < towns.length - 1; i++) {
      const mx = Math.round((towns[i].x + towns[i + 1].x) / 2), my = Math.round((towns[i].y + towns[i + 1].y) / 2);
      [[0, 0], [1, 0], [0, 1], [-1, 0], [1, 1]].forEach(([dx, dy]) => { const x = mx + dx, y = my + dy; if (inb(x, y) && M[y][x] === T_GRASS) { set(x, y, T_TALL); if (R[y][x] === -1) R[y][x] = i; } });
    }
    // NPC trainers on a couple of routes
    const npcs = [];
    const placeNpc = (ti, name, look, taunt) => {
      const b = towns[ti + 1] || towns[ti]; // search a path tile between
      for (let r = 2; r < 8; r++) { const x = towns[ti].x + Math.sign(b.x - towns[ti].x) * r, y = towns[ti].y; if (inb(x, y) && M[y][x] === T_PATH && !npcs.some((n) => n.x === x && n.y === y)) { npcs.push({ x, y, track: towns[ti].track, name, look, taunt, id: 'n' + ti, dir: 'down' }); return; } }
    };
    placeNpc(0, 'Rookie Ace', NPC_LOOKS[0], "Hey! You look new — let's see your rows and columns!");
    placeNpc(2, 'Hiker Bolt', NPC_LOOKS[1], 'The harbor winds are fierce. Prove your containers hold!');
    const start = { x: towns[0].x, y: towns[0].y + 1 };
    return { w, h, M, R, towns, gates, npcs, start };
  }

  /* ---- trainer looks (original chibi sprites) ---- */
  const AVATARS = [
    { id: 'ember', name: 'Ember', skin: '#f3c99b', hair: '#e8a23d', hairStyle: 'long', outfit: '#e2564e', outfit2: '#a8322e' },
    { id: 'ocean', name: 'Rio', skin: '#e6b386', hair: '#3a2a1a', hairStyle: 'pony', outfit: '#3273d6', outfit2: '#22528f' },
    { id: 'scout', name: 'Scout', skin: '#f3c99b', hair: '#6a4320', hairStyle: 'short', outfit: '#e45d9a', outfit2: '#b43c74', hat: '#efe7d6' },
    { id: 'violet', name: 'Vi', skin: '#e6b386', hair: '#9159d6', hairStyle: 'bun', outfit: '#7b53cf', outfit2: '#573a9c' },
    { id: 'fern', name: 'Fern', skin: '#d7a579', hair: '#3f9e4a', hairStyle: 'short', outfit: '#37ad6a', outfit2: '#277e4c' },
    { id: 'noir', name: 'Kuro', skin: '#c88f63', hair: '#171720', hairStyle: 'spiky', outfit: '#3b3b48', outfit2: '#23232c' },
  ];
  const NPC_LOOKS = [
    { skin: '#e6b386', hair: '#caa24a', hairStyle: 'short', outfit: '#e07a4a', outfit2: '#b2572f' },
    { skin: '#c88f63', hair: '#5a4a9a', hairStyle: 'spiky', outfit: '#6a6f8f', outfit2: '#454a66' },
    { skin: '#f3c99b', hair: '#d85a9a', hairStyle: 'long', outfit: '#d94f86', outfit2: '#a83466' },
  ];
  const playerLook = () => AVATARS[(world().avatar) || 0] || AVATARS[0];

  /* ---- overworld state + lifecycle ---- */
  const OW = { active: false, inBattle: false, map: null, player: null, cam: { x: 0, y: 0 }, raf: 0, keys: {}, encCool: 0, canvas: null, ctx: null, css: { w: 0, h: 0 }, t0: 0, anim: 0, dlg: false, dlgLines: [], dlgCb: null, dlgName: '' };
  function mkPlayer(tx, ty) { return { tx, ty, px: tx * TILE, py: ty * TILE, dir: 'down', moving: false, from: null, to: null, mvT: 0, frame: 0 }; }
  function gateOpen(x, y) { const g = OW.map.gates.find((g) => g.x === x && g.y === y); return g ? !!world().badges[g.need] : true; }
  function isWalkable(x, y) { const M = OW.map.M; if (y < 0 || y >= OW.map.h || x < 0 || x >= OW.map.w) return false; const t = M[y][x]; if (t === T_GATE) return gateOpen(x, y); if (OW.map.npcs.some((n) => n.x === x && n.y === y)) return false; return WALKABLE.has(t); }

  function openOverworld(resume) {
    world();
    if (W.avatar == null) return renderAvatarPick(() => openOverworld(resume));
    if (!OW.map) { OW.map = buildMap(); if (!W.pos) { W.pos = { x: OW.map.start.x, y: OW.map.start.y }; wsave(); } }
    if (!OW.player || !resume) OW.player = mkPlayer((W.pos && W.pos.x) || OW.map.start.x, (W.pos && W.pos.y) || OW.map.start.y);
    OW.active = true; OW.inBattle = false; OW.dlg = false; OW.keys = {};
    renderOverworldShell();
    startLoop();
  }
  function stopOverworld() { OW.active = false; OW.inBattle = false; if (OW.raf) cancelAnimationFrame(OW.raf); OW.raf = 0; }

  function renderOverworldShell() {
    const cssW = Math.min(760, (window.innerWidth || 800) - 40), cssH = Math.min(480, Math.round(cssW * 0.62));
    OW.css = { w: cssW, h: cssH };
    const w = world(), lvl = levelFromXp();
    const badges = ZTRACK.map((k, i) => world().badges[i] ? ZMETA[k].emoji : '·').join(' ');
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-ow">
        <button class="g-x" id="gClose" title="Exit (Esc)">✕</button>
        <button class="g-back" id="gBack">← Modes</button>
        <div class="ow-top">
          <span class="owt-lv">⭐ Lv ${lvl}</span>
          <span class="owt-badges" title="Gym badges">🏅 ${badges}</span>
          <span class="owt-coin">🪙 ${w.coins.toLocaleString()}</span>
          <span class="owt-bag" title="Items">🎒 ${w.inv.fifty}×🔎 ${w.inv.freeze}×🧊 ${w.inv.skip}×⏭️</span>
          <button class="owt-avatar" id="owAvatar" title="Change trainer">👤</button>
        </div>
        <div class="ow-stage" style="width:${cssW}px;height:${cssH}px">
          <canvas id="owCanvas" style="width:${cssW}px;height:${cssH}px"></canvas>
          <div class="ow-dialog hidden" id="owDlg"></div>
        </div>
        <div class="ow-ctrl">
          <div class="dpad">
            <button class="dp up" data-d="up">▲</button>
            <div class="dp-mid"><button class="dp left" data-d="left">◀</button><button class="dp down" data-d="down">▼</button><button class="dp right" data-d="right">▶</button></div>
          </div>
          <button class="ow-a" id="owA">A</button>
        </div>
        <div class="ow-hint">Arrows / WASD to walk · <b>Space</b> or <b>A</b> to talk &amp; enter · Esc to leave · step into 🌿 tall grass for wild challenges</div>
      </div>`;
    $('#gClose').onclick = closeGame;
    $('#gBack').onclick = () => { stopOverworld(); renderLanding(); };
    $('#owAvatar').onclick = () => renderAvatarPick(() => openOverworld(true));
    const cv = $('#owCanvas'); OW.canvas = cv; const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cssW * dpr; cv.height = cssH * dpr; OW.ctx = cv.getContext('2d'); OW.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); OW.ctx.imageSmoothingEnabled = false;
    $$('#gameRoot .dp').forEach((b) => b.onclick = () => { if (OW.dlg) return advanceDlg(); owStep(b.dataset.d); });
    $('#owA').onclick = () => { if (OW.dlg) return advanceDlg(); owInteract(); };
    $('#owDlg').onclick = () => { if (OW.dlg) advanceDlg(); };
  }

  function startLoop() { if (OW.raf) cancelAnimationFrame(OW.raf); OW.t0 = performance.now(); OW.raf = requestAnimationFrame(owLoop); }
  function owLoop(ts) {
    if (!OW.active || OW.inBattle) return;
    const dt = Math.min(50, ts - OW.t0); OW.t0 = ts; OW.anim = ts;
    const p = OW.player;
    if (p.moving) {
      p.mvT += dt / 150;
      if (p.mvT >= 1) { p.mvT = 1; p.px = p.to.x * TILE; p.py = p.to.y * TILE; p.tx = p.to.x; p.ty = p.to.y; p.moving = false; onArrive(); }
      else { p.px = (p.from.x + (p.to.x - p.from.x) * p.mvT) * TILE; p.py = (p.from.y + (p.to.y - p.from.y) * p.mvT) * TILE; p.frame = (Math.floor(ts / 120) % 2); }
    } else p.frame = 0;
    drawWorld();
    OW.raf = requestAnimationFrame(owLoop);
  }

  const DVEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function owStep(dir) {
    const p = OW.player; if (!p || p.moving || OW.inBattle || OW.dlg) return;
    p.dir = dir; const [dx, dy] = DVEC[dir]; const nx = p.tx + dx, ny = p.ty + dy;
    if (!isWalkable(nx, ny)) { // bumped something interactive? face it; locked gate hint
      const t = OW.map.M[ny] && OW.map.M[ny][nx];
      if (t === T_GATE && !gateOpen(nx, ny)) { const g = OW.map.gates.find((g) => g.x === nx && g.y === ny); showDlg(`🚪 The road is blocked. Earn the <b>${esc(ZMETA[ZTRACK[g.need]].leader)}</b> badge in ${esc(ZMETA[ZTRACK[g.need]].name)} to pass.`); }
      return;
    }
    p.from = { x: p.tx, y: p.ty }; p.to = { x: nx, y: ny }; p.mvT = 0; p.moving = true;
  }
  function onArrive() {
    const p = OW.player; W.pos = { x: p.tx, y: p.ty }; wsave();
    if (OW.encCool > 0) OW.encCool--;
    const t = OW.map.M[p.ty][p.tx];
    if (t === T_TALL && OW.encCool <= 0 && Math.random() < 0.17) { OW.encCool = 2; return startWild(OW.map.R[p.ty][p.tx]); }
    // auto-continue if key still held
    if (OW.keys[p.dir]) owStep(p.dir);
  }
  function owInteract() {
    const p = OW.player; if (!p || p.moving || OW.inBattle) return;
    const [dx, dy] = DVEC[p.dir]; const fx = p.tx + dx, fy = p.ty + dy; if (fy < 0 || fy >= OW.map.h || fx < 0 || fx >= OW.map.w) return;
    const npc = OW.map.npcs.find((n) => n.x === fx && n.y === fy);
    if (npc) { faceNpc(npc); if (world().npcBeat[npc.id]) return showDlg(`Great battling earlier! The ${esc(ZMETA[npc.track].name)} road is all yours. ♪`, null, { name: npc.name }); return startNpc(npc); }
    const t = OW.map.M[fy][fx];
    if (t === T_GYM) { const tn = OW.map.towns.find((tt) => tt.gym.x === fx && tt.gym.y === fy); return startGym(tn); }
    if (t === T_SHOP) return openShop();
    if (t === T_SIGN) { const ti = OW.map.R[fy][fx]; const k = ti >= 0 ? ZTRACK[ti] : 'sql'; const m = ZMETA[k]; return showDlg(`🪧 <b>${esc(m.name)}</b> — home of ${esc(m.leader)}'s ${esc(TRACKS[k].label)} gym. ${world().badges[ti] ? '✅ Badge earned.' : 'Tip: battle wild creatures in the grass to level up first.'}`); }
    if (t === T_GATE && !gateOpen(fx, fy)) { const g = OW.map.gates.find((g) => g.x === fx && g.y === fy); showDlg(`🚪 Locked. Earn the <b>${esc(ZMETA[ZTRACK[g.need]].leader)}</b> badge to pass.`); }
  }
  function showDlg(lines, cb, opts) { OW.dlgLines = Array.isArray(lines) ? lines.slice() : [lines]; OW.dlgCb = cb || null; OW.dlgName = (opts && opts.name) || ''; OW.dlg = true; renderDlgBox(); }
  function renderDlgBox() {
    const d = $('#owDlg'); if (!d) return; const line = OW.dlgLines[0] || '';
    const more = OW.dlgLines.length > 1;
    d.innerHTML = `${OW.dlgName ? `<div class="owd-name">${esc(OW.dlgName)}</div>` : ''}<div class="owd-text">${line}</div><div class="owd-arrow">${more ? '▼' : '▸'}</div>`;
    d.classList.remove('hidden');
  }
  function advanceDlg() { if (!OW.dlg) return; OW.dlgLines.shift(); if (OW.dlgLines.length) { renderDlgBox(); } else { const cb = OW.dlgCb; hideDlg(); if (cb) cb(); } }
  function hideDlg() { const d = $('#owDlg'); if (d) d.classList.add('hidden'); OW.dlg = false; OW.dlgLines = []; OW.dlgCb = null; OW.dlgName = ''; }
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  function faceNpc(npc) { npc.dir = OPP[OW.player.dir] || 'down'; }

  function owKey(e) {
    if (OW.dlg) { if ([' ', 'Enter', 'e', 'E'].includes(e.key)) { advanceDlg(); return true; } return false; }
    const k = e.key;
    const map = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
    if (map[k]) { OW.keys[map[k]] = true; owStep(map[k]); return true; }
    if ([' ', 'Enter', 'e', 'E'].includes(k)) { owInteract(); return true; }
    return false;
  }
  function owKeyUp(e) { const map = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' }; if (map[e.key]) OW.keys[map[e.key]] = false; }

  /* ---- drawing ---- */
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); } }
  function drawWorld() {
    const ctx = OW.ctx, p = OW.player, { w: cw, h: ch } = OW.css, mw = OW.map.w * TILE, mh = OW.map.h * TILE;
    let camx = Math.round(p.px + TILE / 2 - cw / 2), camy = Math.round(p.py + TILE / 2 - ch / 2);
    camx = Math.max(0, Math.min(camx, mw - cw)); camy = Math.max(0, Math.min(camy, mh - ch));
    OW.cam = { x: camx, y: camy };
    ctx.fillStyle = '#16281c'; ctx.fillRect(0, 0, cw, ch);
    const x0 = Math.floor(camx / TILE), y0 = Math.floor(camy / TILE), x1 = Math.ceil((camx + cw) / TILE), y1 = Math.ceil((camy + ch) / TILE);
    // pass 1: ground + objects, but trees last so canopies overlap nicely
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (x < 0 || y < 0 || x >= OW.map.w || y >= OW.map.h) continue; const tt = OW.map.M[y][x]; if (tt !== T_TREE) drawTile(ctx, tt, x * TILE - camx, y * TILE - camy, x, y); }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (x < 0 || y < 0 || x >= OW.map.w || y >= OW.map.h) continue; if (OW.map.M[y][x] === T_TREE) drawTile(ctx, T_TREE, x * TILE - camx, y * TILE - camy, x, y); }
    // npcs
    OW.map.npcs.forEach((n) => { const sx = n.x * TILE - camx, sy = n.y * TILE - camy; if (sx < -TILE || sy < -TILE || sx > cw || sy > ch) return; drawChar(ctx, sx, sy, Object.assign({ dir: n.dir || 'down' }, n.look)); drawBubble(ctx, sx, sy, world().npcBeat[n.id] ? '♪' : '!', world().npcBeat[n.id] ? '#3f8fd6' : '#e24a4a'); });
    // player
    const walking = p.moving && p.frame ? 1 : 0;
    drawChar(ctx, p.px - camx, p.py - camy, Object.assign({ dir: p.dir, bob: walking, walk: walking }, playerLook()));
  }
  function drawBubble(ctx, sx, sy, ch, color) {
    const bx = sx + TILE * 0.72, by = sy + 2;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 1;
    rr(ctx, bx - 9, by - 17, 18, 16, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(bx - 3, by - 2); ctx.lineTo(bx + 4, by - 2); ctx.lineTo(bx - 2, by + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ch, bx, by - 5); ctx.textAlign = 'left';
  }
  function grassBase(ctx, x, y, tx, ty) {
    const S = TILE; ctx.fillStyle = '#7cc64c'; ctx.fillRect(x, y, S, S);
    ctx.fillStyle = ((tx + ty) & 1) ? 'rgba(139,201,90,.45)' : 'rgba(104,176,66,.35)'; ctx.fillRect(x, y, S, S);
    const h = (tx * 73 + ty * 131) & 7; ctx.fillStyle = 'rgba(96,166,60,.55)';
    if (h < 3) { ctx.fillRect(x + 5 + h * 3, y + 7, 2, 4); ctx.fillRect(x + 7 + h * 3, y + 8, 2, 3); }
    if (h > 4) { ctx.fillRect(x + 20, y + 20, 2, 4); ctx.fillRect(x + 22, y + 21, 2, 3); }
  }
  function drawTile(ctx, t, x, y, tx, ty) {
    const S = TILE;
    if (t !== T_WATER) grassBase(ctx, x, y, tx, ty);
    if (t === T_TALL) {
      ctx.fillStyle = '#56a83f'; rr(ctx, x + 1, y + S * 0.42, S - 2, S * 0.56, 4); ctx.fill();
      const sway = Math.sin((OW.anim / 400) + tx * 0.7 + ty) * 1.2;
      ctx.strokeStyle = '#3c8c30'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 6; i < S - 2; i += 6) { ctx.moveTo(x + i, y + S - 4); ctx.lineTo(x + i + sway, y + S - 15); } ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(x + 1, y + S * 0.42, S - 2, 3);
    }
    else if (t === T_PATH) { ctx.fillStyle = '#e7d7a2'; ctx.fillRect(x, y, S, S); ctx.fillStyle = 'rgba(198,176,120,.5)'; const s = (tx * 29 + ty * 17) & 3; ctx.fillRect(x + 5 + s * 4, y + 9, 3, 3); ctx.fillRect(x + 20, y + 22 - s, 3, 3); }
    else if (t === T_SAND) { ctx.fillStyle = '#efe2b0'; ctx.fillRect(x, y, S, S); ctx.fillStyle = 'rgba(210,192,140,.5)'; ctx.fillRect(x + 8, y + 14, 4, 2); }
    else if (t === T_WATER) {
      ctx.fillStyle = '#3f9fd6'; ctx.fillRect(x, y, S, S);
      ctx.fillStyle = 'rgba(255,255,255,.28)'; const o = Math.sin((OW.anim / 500) + tx + ty) * 3;
      ctx.beginPath(); ctx.moveTo(x + 4, y + 11); ctx.quadraticCurveTo(x + S / 2 + o, y + 6, x + S - 4, y + 11); ctx.lineTo(x + S - 4, y + 13); ctx.quadraticCurveTo(x + S / 2 + o, y + 8, x + 4, y + 13); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 4, y + 23); ctx.quadraticCurveTo(x + S / 2 - o, y + 18, x + S - 4, y + 23); ctx.lineTo(x + S - 4, y + 25); ctx.quadraticCurveTo(x + S / 2 - o, y + 20, x + 4, y + 25); ctx.fill();
    }
    else if (t === T_TREE) {
      grassBase(ctx, x, y, tx, ty);
      ctx.fillStyle = '#6b4a22'; ctx.fillRect(x + S / 2 - 3, y + S - 13, 6, 11);
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(x + S / 2, y + S - 3, S * 0.3, S * 0.09, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#2b7a33';
      [[0.5, 0.36, 0.44], [0.3, 0.5, 0.3], [0.72, 0.5, 0.3], [0.5, 0.6, 0.32]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(x + S * a, y + S * b - 6, S * r, 0, 7); ctx.fill(); });
      ctx.fillStyle = '#3c9a42'; ctx.beginPath(); ctx.arc(x + S * 0.42, y + S * 0.4 - 6, S * 0.22, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(x + S * 0.4, y + S * 0.32 - 6, S * 0.1, 0, 7); ctx.fill();
    }
    else if (t === T_FLOWER) {
      const cols = [['#ff6f91', '#ffd43b'], ['#ffffff', '#ff8fab'], ['#b98cff', '#ffd43b']][(tx + ty) % 3];
      [[9, 11], [21, 15], [13, 23], [24, 24]].forEach(([a, b], i) => { ctx.fillStyle = cols[i % 2]; for (let k = 0; k < 5; k++) { const ang = k / 5 * 6.28; ctx.beginPath(); ctx.arc(x + a + Math.cos(ang) * 2.4, y + b + Math.sin(ang) * 2.4, 1.7, 0, 7); ctx.fill(); } ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(x + a, y + b, 1.6, 0, 7); ctx.fill(); });
    }
    else if (t === T_FLOOR) { ctx.fillStyle = '#cdbb98'; ctx.fillRect(x, y, S, S); ctx.strokeStyle = 'rgba(160,140,108,.45)'; ctx.lineWidth = 1; ctx.strokeRect(x + 2.5, y + 2.5, S - 5, S - 5); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(x + 2, y + 2, S - 4, 2); }
    else if (t === T_ROOF) { ctx.fillStyle = '#d8524e'; ctx.fillRect(x, y, S, S); ctx.fillStyle = '#eb6b66'; ctx.fillRect(x, y, S, 7); ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 1; for (let i = 0; i <= S; i += 8) { ctx.beginPath(); ctx.moveTo(x + i, y + 7); ctx.lineTo(x + i, y + S); ctx.stroke(); } ctx.fillStyle = '#b53c38'; ctx.fillRect(x, y + S - 4, S, 4); }
    else if (t === T_WALL) { ctx.fillStyle = '#ead9c0'; ctx.fillRect(x, y, S, S); ctx.fillStyle = '#9fd6ea'; rr(ctx, x + 7, y + 8, S - 14, S - 16, 2); ctx.fill(); ctx.strokeStyle = '#c3ad90'; ctx.lineWidth = 1; ctx.strokeRect(x + 7, y + 8, S - 14, S - 16); ctx.beginPath(); ctx.moveTo(x + S / 2, y + 8); ctx.lineTo(x + S / 2, y + S - 8); ctx.moveTo(x + 7, y + S / 2); ctx.lineTo(x + S - 7, y + S / 2); ctx.stroke(); }
    else if (t === T_GYM) { ctx.fillStyle = '#ead9c0'; ctx.fillRect(x, y, S, S); ctx.fillStyle = '#6b4a8f'; rr(ctx, x + 7, y + 6, S - 14, S - 6, 3); ctx.fill(); ctx.fillStyle = '#ffd43b'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('★', x + S / 2, y + S * 0.5); ctx.textAlign = 'left'; ctx.fillStyle = '#4a3166'; ctx.fillRect(x + S / 2 - 2, y + S - 9, 4, 9); }
    else if (t === T_SHOP) { ctx.fillStyle = '#ead9c0'; ctx.fillRect(x, y, S, S); ctx.fillStyle = '#2f80b5'; rr(ctx, x + 7, y + 6, S - 14, S - 6, 3); ctx.fill(); ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🛒', x + S / 2, y + S * 0.56); ctx.textAlign = 'left'; }
    else if (t === T_SIGN) { grassBase(ctx, x, y, tx, ty); ctx.fillStyle = '#7a5230'; ctx.fillRect(x + S / 2 - 2, y + S - 15, 4, 13); ctx.fillStyle = '#c99a5b'; rr(ctx, x + 5, y + 5, S - 10, 13, 2); ctx.fill(); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 1; ctx.strokeRect(x + 5, y + 5, S - 10, 13); ctx.fillStyle = '#6a4a28'; ctx.fillRect(x + 8, y + 9, S - 16, 2); ctx.fillRect(x + 8, y + 13, S - 18, 2); }
    else if (t === T_GATE) { const open = gateOpen(tx, ty); grassBase(ctx, x, y, tx, ty); ctx.fillStyle = '#e7d7a2'; ctx.fillRect(x, y + S * 0.3, S, S * 0.4); ctx.fillStyle = open ? '#9ad17f' : '#b08a5a'; for (let i = 3; i < S; i += 9) ctx.fillRect(x + i, y + 5, 4, S - 10); ctx.fillRect(x + 1, y + 11, S - 2, 4); ctx.fillRect(x + 1, y + S - 15, S - 2, 4); if (!open) { ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔒', x + S / 2, y + S / 2 + 5); ctx.textAlign = 'left'; } }
  }
  function frr(ctx, x, y, w, h, r, color) { ctx.fillStyle = color; rr(ctx, x, y, w, h, r); ctx.fill(); }
  function drawHair(ctx, cx, cy, r, o, dir) {
    ctx.fillStyle = o.hair;
    if (dir === 'up') { ctx.beginPath(); ctx.arc(cx, cy, r + 1, 0, 7); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(cx, cy, r + 1, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - r - 1, cy - 1, (r + 1) * 2, 3); ctx.fillRect(cx - r - 1, cy - 2, 3, 5); ctx.fillRect(cx + r - 2, cy - 2, 3, 5); }
    const st = o.hairStyle;
    if (st === 'long') { ctx.fillRect(cx - r - 1, cy - 2, 3, r * 1.6); ctx.fillRect(cx + r - 2, cy - 2, 3, r * 1.6); }
    else if (st === 'pony') { const px = dir === 'left' ? cx + r * 0.7 : cx - r * 0.7; ctx.beginPath(); ctx.ellipse(px, cy + 1, 3, r * 0.9, 0, 0, 7); ctx.fill(); }
    else if (st === 'bun') { ctx.beginPath(); ctx.arc(cx, cy - r - 1, r * 0.45, 0, 7); ctx.fill(); }
    else if (st === 'spiky') { for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx + i * r * 0.55 - 3, cy - r * 0.3); ctx.lineTo(cx + i * r * 0.55, cy - r - 4); ctx.lineTo(cx + i * r * 0.55 + 3, cy - r * 0.3); ctx.closePath(); ctx.fill(); } }
  }
  function drawChar(ctx, x, y, o) {
    const S = TILE, cx = x + S / 2, bob = o.bob ? 1.3 : 0, dir = o.dir || 'down', walk = o.walk ? 1 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, y + S - 4, S * 0.24, S * 0.09, 0, 0, 7); ctx.fill();
    // legs
    frr(ctx, cx - S * 0.12, y + S * 0.74 - bob + (walk ? -1 : 0), S * 0.09, S * 0.14, 2, '#3a352e');
    frr(ctx, cx + S * 0.03, y + S * 0.74 - bob + (walk ? 1 : 0), S * 0.09, S * 0.14, 2, '#3a352e');
    // arms (behind body)
    frr(ctx, cx - S * 0.21, y + S * 0.52 - bob, S * 0.07, S * 0.15, 2, o.skin);
    frr(ctx, cx + S * 0.14, y + S * 0.52 - bob, S * 0.07, S * 0.15, 2, o.skin);
    // body
    frr(ctx, cx - S * 0.17, y + S * 0.49 - bob, S * 0.34, S * 0.28, 4, o.outfit);
    ctx.fillStyle = o.outfit2 || o.outfit; ctx.fillRect(cx - S * 0.17, y + S * 0.68 - bob, S * 0.34, S * 0.09);
    // head
    const headR = S * 0.235, headCY = y + S * 0.32 - bob;
    ctx.fillStyle = o.skin; ctx.beginPath(); ctx.arc(cx, headCY, headR, 0, 7); ctx.fill();
    drawHair(ctx, cx, headCY, headR, o, dir);
    if (o.hat) { frr(ctx, cx - headR, headCY - headR * 0.95, headR * 2, headR * 0.85, 3, o.hat); ctx.fillRect(cx - headR * 1.15, headCY - headR * 0.2, headR * 2.3, 3); }
    // face
    ctx.fillStyle = '#2a1f16';
    if (dir === 'down') { ctx.fillRect(cx - headR * 0.5, headCY + 1, 2.4, 3); ctx.fillRect(cx + headR * 0.26, headCY + 1, 2.4, 3); ctx.fillStyle = 'rgba(230,120,120,.5)'; ctx.fillRect(cx - headR * 0.72, headCY + 3, 3, 2); ctx.fillRect(cx + headR * 0.5, headCY + 3, 3, 2); }
    else if (dir === 'left') { ctx.fillRect(cx - headR * 0.55, headCY + 1, 2.4, 3); }
    else if (dir === 'right') { ctx.fillRect(cx + headR * 0.3, headCY + 1, 2.4, 3); }
  }

  /* ---- shop ---- */
  const SHOP = [
    { k: 'fifty', ic: '🔎', name: '50/50', desc: 'Removes two wrong options on a quiz question.', cost: 25 },
    { k: 'freeze', ic: '🧊', name: 'Freeze', desc: 'Pauses the timer on one question.', cost: 20 },
    { k: 'skip', ic: '⏭️', name: 'Skip', desc: 'Skips a question in a battle (no credit, no harm).', cost: 30 },
  ];
  function openShop() {
    stopOverworld(); st = null; const w = world();
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-shop">
        <button class="g-x" id="gClose">✕</button>
        <div class="shop-head"><div class="shop-emoji">🛒</div>
          <div><div class="shop-title">Dojo Mart</div><div class="shop-sub">"Gear up, trainer." · 🪙 <b id="shopCoins">${w.coins.toLocaleString()}</b></div></div></div>
        <div class="shop-grid">${SHOP.map((it) => `
          <div class="shop-item"><div class="si-ic">${it.ic}</div>
            <div class="si-name">${it.name} <span class="si-have">×${w.inv[it.k]}</span></div>
            <div class="si-desc">${esc(it.desc)}</div>
            <button class="btn sm primary buy" data-k="${it.k}" data-c="${it.cost}">Buy · 🪙 ${it.cost}</button></div>`).join('')}</div>
        <div class="shop-foot"><button class="btn primary" id="shopLeave">Back to the world →</button></div>
      </div>`;
    $('#gClose').onclick = closeGame;
    const refresh = () => { $('#shopCoins').textContent = world().coins.toLocaleString(); $$('#gameRoot .si-have').forEach((e, i) => e.textContent = '×' + world().inv[SHOP[i].k]); $$('#gameRoot .buy').forEach((b) => b.disabled = world().coins < Number(b.dataset.c)); };
    $$('#gameRoot .buy').forEach((b) => b.onclick = () => { const k = b.dataset.k, c = Number(b.dataset.c), ww = world(); if (ww.coins < c) return; ww.coins -= c; ww.inv[k] = (ww.inv[k] || 0) + 1; wsave(); refresh(); });
    refresh();
    $('#shopLeave').onclick = () => openOverworld(true);
  }

  /* ---- difficulty + question selection for a battle ---- */
  function pickBatch(track, diffs) {
    const pool = TRACKS[track].pool, buckets = {}; DIFFS.forEach((d) => buckets[d] = []);
    pool.forEach((q) => (buckets[q.difficulty] || buckets.Medium).push(q));
    const used = new Set(), out = [];
    const take = (want) => { for (const d of [want, 'Medium', 'Hard', 'Easy', 'Extreme']) { const a = (buckets[d] || []).filter((q) => !used.has(q.id)); if (a.length) { const q = rnd(a); used.add(q.id); return q; } } const q = rnd(pool); used.add(q.id); return q; };
    diffs.forEach((d) => out.push(take(d))); return out;
  }
  function diffTier(regionIdx, kind) {
    const base = [['Easy'], ['Easy', 'Medium'], ['Medium'], ['Medium', 'Hard'], ['Hard']][Math.max(0, Math.min(4, regionIdx))];
    if (kind === 'wild') return [rnd(base)];
    if (kind === 'npc') return [rnd(base), rnd(base), rnd(base.concat('Hard'))];
    // gym — the big one
    const hi = [['Medium', 'Hard', 'Hard', 'Hard'], ['Hard', 'Hard', 'Hard', 'Extreme'], ['Hard', 'Hard', 'Extreme', 'Extreme'], ['Hard', 'Extreme', 'Extreme', 'Extreme'], ['Extreme', 'Extreme', 'Extreme', 'Extreme']][Math.max(0, Math.min(4, regionIdx))];
    return hi;
  }

  /* ---- start battles ---- */
  function startWild(regionIdx) {
    const ri = regionIdx < 0 ? 0 : regionIdx, track = ZTRACK[ri], meta = ZMETA[track], foe = rnd(meta.foes);
    showDlg([`A wild <b>${esc(foe)}</b> ${meta.emoji} appeared!`, `It wants to test your <b>${esc(TRACKS[track].label)}</b> skills — answer to win!`],
      () => beginBattle({ track, kind: 'wild', regionIdx: ri, foeName: foe, foeEmoji: meta.emoji, diffs: diffTier(ri, 'wild'), need: 1 }));
  }
  function startNpc(npc) {
    const ri = OW.map.towns.findIndex((t) => t.track === npc.track), track = npc.track;
    showDlg([npc.taunt || "Let's battle!", `Clear <b>2</b> of my <b>${esc(TRACKS[track].label)}</b> challenges!`],
      () => beginBattle({ track, kind: 'npc', regionIdx: ri, npc, foeName: npc.name, foeEmoji: '🧑', diffs: diffTier(ri, 'npc'), need: 2 }), { name: npc.name });
  }
  function startGym(tn) {
    const ri = OW.map.towns.indexOf(tn), track = tn.track, meta = ZMETA[track];
    if (world().badges[ri]) return showDlg(`You already hold the <b>${esc(meta.leader)} Badge</b> 🏅. The road onward is open!`, null, { name: meta.leader });
    showDlg([`So you seek the <b>${esc(TRACKS[track].label)} Badge</b>?`, `Clear <b>3</b> of my toughest challenges and it's yours. Let's begin!`],
      () => beginBattle({ track, kind: 'gym', regionIdx: ri, townIdx: ri, foeName: meta.leader, foeEmoji: '🧑‍🏫', diffs: diffTier(ri, 'gym'), need: 3 }), { name: meta.leader });
  }

  /* ---- avatar picker ---- */
  function renderAvatarPick(next) {
    stopOverworld(); st = null; const cur = (world().avatar) || 0;
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-avatar">
        <button class="g-x" id="gClose">✕</button>
        <div class="av-title">Choose your trainer</div>
        <div class="av-sub">Pick a look — you can change it any time from the 👤 button.</div>
        <div class="av-grid">${AVATARS.map((a, i) => `<button class="av-card ${cur === i ? 'sel' : ''}" data-i="${i}"><canvas class="av-cv" width="80" height="80" data-i="${i}"></canvas><span>${esc(a.name)}</span></button>`).join('')}</div>
        <div class="av-foot"><button class="btn primary" id="avGo">Start adventure →</button></div>
      </div>`;
    $('#gClose').onclick = closeGame;
    $$('#gameRoot .av-cv').forEach((cv) => { const i = +cv.dataset.i; const c = cv.getContext('2d'); const sc = 80 / TILE; c.setTransform(sc, 0, 0, sc, 0, 0); drawChar(c, 0, 0, Object.assign({ dir: 'down' }, AVATARS[i])); });
    $$('#gameRoot .av-card').forEach((b) => b.onclick = () => { world().avatar = +b.dataset.i; wsave(); $$('#gameRoot .av-card').forEach((c) => c.classList.toggle('sel', c === b)); });
    $('#avGo').onclick = () => { if (world().avatar == null) { world().avatar = 0; wsave(); } next(); };
  }

  function beginBattle(spec) {
    stopOverworld(); OW.inBattle = true;
    if (spec.track === 'python') warmPy(); if (spec.track === 'sql' || spec.track === 'devops') warmSql();
    const w = world(), qs = pickBatch(spec.track, spec.diffs);
    const need = Math.min(spec.need, qs.length);
    st = {
      mode: 'battle', track: spec.track, engine: TRACKS[spec.track].engine, spec,
      questQs: qs, qi: 0, need, got: 0, missed: 0, allowedMiss: qs.length - need, shield: 0,
      pow: { fifty: w.inv.fifty, freeze: w.inv.freeze, skip: w.inv.skip }, _res: [], misses: [], coinsEarned: 0, timeBuff: 1, mod: null,
      foeName: spec.foeName, foeEmoji: spec.foeEmoji, kind: spec.kind,
      onQuit: () => { fleeMsg(); },
    };
    askItem();
  }
  function fleeMsg() { st = null; openOverworld(true); showDlg('🏃 You got away safely.'); }

  function askItem() {
    if (st.qi >= st.questQs.length) return battleEnd(st.got >= st.need);
    st.item = st.questQs[st.qi];
    st.mod = { mult: 1, timeScale: st.timeBuff || 1, speed: 1, riskLives: 1 };
    st.timeBuff = 1;
    renderQuestion(st.item);
  }
  function battleHud() {
    const foeHp = Math.max(0, Math.round((st.need - st.got) / st.need * 100));
    const youMax = Math.max(1, st.allowedMiss); const youHp = Math.max(0, Math.round((youMax - st.missed) / youMax * 100));
    const kindLabel = st.kind === 'gym' ? 'Gym Leader' : st.kind === 'npc' ? 'Trainer' : 'Wild';
    const pips = Array.from({ length: st.questQs.length }, (_, i) => i < st.qi ? (st._res[i] === true ? '<b class="pip ok">●</b>' : st._res[i] === null ? '<b class="pip skip">○</b>' : '<b class="pip no">●</b>') : (i === st.qi ? '<b class="pip now">◉</b>' : '<b class="pip">○</b>')).join('');
    return `<div class="g-hud b-hud" id="gHud">
      <button class="g-x" id="gQuit" title="Run away">🏃</button>
      <div class="b-row b-foe">
        <div class="b-info"><div class="b-name">${esc(st.foeName)} <span class="b-kind ${st.kind}">${kindLabel}</span></div>
          <div class="b-hpbar"><div class="b-hp foe" style="width:${foeHp}%"></div></div>
          <div class="b-sub">${esc(TRACKS[st.track].label)} · needs ${st.need} ${st.need > 1 ? 'hits' : 'hit'} ${pips}</div></div>
        <div class="b-sprite foe">${st.foeEmoji}</div>
      </div>
      <div class="b-row b-you">
        <div class="b-sprite you">🧑‍🎓</div>
        <div class="b-info"><div class="b-name">You · Lv ${levelFromXp()}</div>
          <div class="b-hpbar"><div class="b-hp you" style="width:${youHp}%"></div></div>
          <div class="b-sub">🪙 ${(world().coins + st.coinsEarned).toLocaleString()}${st.shield ? ' · 🛡️×' + st.shield : ''}</div></div>
      </div>
    </div>`;
  }
  function battleResolve(res, timedOut) {
    const item = st.item;
    if (res.pass) {
      st._res[st.qi] = true; st.got++;
      const gain = Math.round((BASE_PTS[item.difficulty] / 12) * (1 + (st.left / st.limit)));
      st.coinsEarned += gain;
      flash('correct', `${rnd(['Super effective!', 'Critical hit!', 'Direct hit!', 'Nice one!'])}  +${gain} 🪙`);
    } else {
      st._res[st.qi] = false;
      if (st.shield > 0) { st.shield--; flash('shield', '🛡️ Your charm absorbed it!'); }
      else { st.missed++; st.misses.push({ item, correct: res.correct, why: res.why }); flash('wrong', (timedOut ? '⏰ Out of time!' : '✗ ' + rnd(['It dodged!', 'You missed!', 'It resisted!'])), res); }
    }
    renderHudInto();
    st.qi++;
    const remaining = st.questQs.length - st.qi;
    setTimeout(() => {
      if (st.got >= st.need) return battleEnd(true);
      if (st.missed > st.allowedMiss || st.got + remaining < st.need) return battleEnd(false);
      if (st.qi >= st.questQs.length) return battleEnd(st.got >= st.need);
      askItem();
    }, res.pass ? 720 : 1450);
  }
  function battleSkip() {
    st._res[st.qi] = null; st.qi++;
    const remaining = st.questQs.length - st.qi;
    if (st.got >= st.need) return battleEnd(true);
    if (st.got + remaining < st.need) return battleEnd(false);
    if (st.qi >= st.questQs.length) return battleEnd(st.got >= st.need);
    askItem();
  }

  const LOOT = [['fifty', '🔎 a 50/50'], ['freeze', '🧊 a Freeze'], ['skip', '⏭️ a Skip'], ['coins', '🪙 coins'], ['candy', '🍬 Rare Candy']];
  function battleEnd(won) {
    stopTimer(); busy = false;
    const w = world(), spec = st.spec;
    w.inv.fifty = st.pow.fifty; w.inv.freeze = st.pow.freeze; w.inv.skip = st.pow.skip;
    let xpGain = 0, lootMsg = '', badgeMsg = '', gateMsg = '';
    if (won) {
      w.coins += st.coinsEarned;
      if (spec.kind === 'wild') {
        w.wins++; w.caught++; w.dex[st.foeName] = true;
        xpGain = 25 + spec.regionIdx * 8;
        const [lk, ll] = rnd(LOOT);
        if (lk === 'coins') { const c = 15 + Math.floor(Math.random() * 20); w.coins += c; lootMsg = `Found 🪙 ${c}!`; }
        else if (lk === 'candy') { xpGain += 40; lootMsg = 'Ate a 🍬 Rare Candy — bonus XP!'; }
        else { w.inv[lk]++; lootMsg = `Picked up ${ll}!`; }
      } else if (spec.kind === 'npc') {
        w.wins++; w.npcBeat[spec.npc.id] = true; xpGain = 70 + spec.regionIdx * 10; w.coins += 30; lootMsg = 'Trainer handed you 🪙 30!';
      } else { // gym
        w.wins++; const first = !w.badges[spec.townIdx]; w.badges[spec.townIdx] = true;
        xpGain = 180 + spec.regionIdx * 20; w.coins += 100;
        badgeMsg = `🏅 You earned the <b>${esc(ZMETA[st.track].leader)} Badge</b>!`;
        w.inv.freeze++; w.inv.fifty++; lootMsg = 'Reward: 🔎 50/50 + 🧊 Freeze.';
        if (spec.townIdx < ZTRACK.length - 1) gateMsg = `🚪 The road to <b>${esc(ZMETA[ZTRACK[spec.townIdx + 1]].name)}</b> is now open!`;
      }
      addXp(xpGain);
    } else {
      w.coins += Math.round(st.coinsEarned / 2);
    }
    wsave();
    renderBattleResult({ won, xpGain, lootMsg, badgeMsg, gateMsg });
  }
  function renderBattleResult(r) {
    const track = st.track, meta = ZMETA[track], misses = st.misses;
    const title = r.won
      ? (st.kind === 'gym' ? '🏅 Gym Cleared!' : st.kind === 'npc' ? '🏆 Trainer Defeated!' : `🎉 ${esc(st.foeName)} defeated!`)
      : (st.kind === 'gym' ? '💤 The leader was too strong…' : 'The challenge gets away…');
    $('#gameRoot').innerHTML = `
      <div class="g-wrap g-over g-qresult ${r.won ? 'win' : 'lose'}">
        <button class="g-x" id="gClose2">✕</button>
        <div class="g-over-head">
          <div class="qr-emoji">${r.won ? (st.kind === 'gym' ? '🏅' : '✨') : '🌫️'}</div>
          <div class="g-over-title">${title}</div>
          <div class="g-over-sub">${meta.emoji} ${esc(meta.name)} · ${esc(TRACKS[track].label)}${r.won ? ` · +${r.xpGain} XP · Trainer Lv ${levelFromXp()}` : ''}</div>
        </div>
        ${r.badgeMsg ? `<div class="qr-gate">${r.badgeMsg}</div>` : ''}
        ${r.gateMsg ? `<div class="qr-gate">${r.gateMsg}</div>` : ''}
        ${r.lootMsg ? `<div class="qr-loot">🎁 ${r.lootMsg}</div>` : ''}
        ${misses.length ? `
          <div class="g-review">
            <div class="g-review-h">📋 Study these (${misses.length}) — opens the full practice question, dataset, IDE &amp; hints</div>
            ${misses.slice(0, 6).map((m) => `
              <div class="g-miss">
                <div class="g-miss-q"><span class="g-badge ${m.item.difficulty}">${m.item.difficulty}</span> ${esc(trunc(m.item.prompt.replace(/<[^>]+>/g, ' '), 140))}</div>
                <div class="g-miss-a"><b>Answer:</b> ${esc(trunc(m.correct, 170))}</div>
                <div class="g-miss-act"><button class="btn sm" data-prac="${m.item.projectId || m.item.id}">✎ Open in Practice</button></div>
              </div>`).join('')}
            <div class="g-review-foot"><button class="btn" id="gNotes">📖 Study Notes for ${esc(TRACKS[track].label)}</button></div>
          </div>` : (r.won ? '<div class="g-review"><div class="g-review-h">✨ Flawless — no misses!</div></div>' : '')}
        <div class="g-over-actions">
          ${r.won ? '' : '<button class="btn primary" id="qrRetry">↺ Try again</button>'}
          <button class="btn primary" id="qrBack">🗺️ Back to the world</button>
        </div>
      </div>`;
    const spec = st.spec;
    $('#gClose2').onclick = closeGame;
    const rt = $('#qrRetry'); if (rt) rt.onclick = () => beginBattle(spec);
    $('#qrBack').onclick = () => { st = null; openOverworld(true); };
    const nb = $('#gNotes'); if (nb) nb.onclick = () => { closeGame(); if (window.DojoOpenNotes) window.DojoOpenNotes(track); };
    $$('#gameRoot [data-prac]').forEach((b) => b.onclick = () => { const id = b.dataset.prac; closeGame(); if (window.DojoPractice) window.DojoPractice(track, id); });
  }

  /* ------------------------------------------------ test/debug hook (harmless, read-mostly) */
  window.__dojoAdv = {
    state: () => OW.player ? { tx: OW.player.tx, ty: OW.player.ty, dir: OW.player.dir, inBattle: OW.inBattle, active: OW.active, dlg: OW.dlg } : null,
    map: () => OW.map ? { w: OW.map.w, h: OW.map.h, towns: OW.map.towns.map((t) => ({ x: t.x, y: t.y, track: t.track, gym: t.gym })), gates: OW.map.gates, npcs: OW.map.npcs.map((n) => ({ x: n.x, y: n.y, track: n.track, id: n.id })), start: OW.map.start } : null,
    tile: (x, y) => (OW.map && OW.map.M[y]) ? OW.map.M[y][x] : null,
    warp: (x, y) => { if (OW.player) { OW.player.tx = x; OW.player.ty = y; OW.player.px = x * TILE; OW.player.py = y * TILE; OW.player.moving = false; OW.player.from = OW.player.to = null; } },
    forceWild: () => { const r = OW.map.R[OW.player.ty] ? OW.map.R[OW.player.ty][OW.player.tx] : 0; startWild(r < 0 ? 0 : r); },
  };

  /* ------------------------------------------------ boot */
  function init() {
    const btn = $('#btnGame');
    if (btn) btn.onclick = openGame;
    document.addEventListener('keydown', (e) => {
      if ($('#gameRoot').classList.contains('hidden')) return;
      if (OW.active && !st) { if (owKey(e)) { e.preventDefault(); return; } }
      if (e.key === 'Escape') {
        if (st) { if (confirm(st.mode === 'battle' ? 'Run away from this battle?' : 'Quit this run?')) { if (st.mode === 'battle' && st.onQuit) st.onQuit(); else renderHome(); } }
        else if (OW.active) { stopOverworld(); renderLanding(); }
        else closeGame();
      }
      if (st && st.engine === 'quiz' && !busy && /^[1-9]$/.test(e.key)) { const b = $$('#gameRoot .g-opt')[Number(e.key) - 1]; if (b && !b.disabled) b.click(); }
    });
    document.addEventListener('keyup', (e) => { if (OW.active && !st) owKeyUp(e); });
    window.addEventListener('hashchange', () => { if (location.hash === '#game') openGame(); });
    if (location.hash === '#game') openGame();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
