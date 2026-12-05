/* SQL Dojo — main app */
(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const QUESTIONS = window.QUESTIONS;
  const SCHEMAS = window.SCHEMAS;
  const BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));
  const LEVELS = ['Easy', 'Medium', 'Hard', 'Extreme'];
  /* Base minutes per level at "Standard" pace. Default pace is Relaxed (1.5x) for beginners. */
  const BASE_MIN = { Easy: 10, Medium: 20, Hard: 35, Extreme: 50 };
  const QUERY_TIMEOUT_MS = 8000;

  /* ------------------------------------------------------------------ storage */
  const STORE_KEY = 'sqldojo.v1';
  const defaults = () => ({ q: {}, current: 1,
    settings: { pace: 1.5, autoPause: true, font: 14, swapped: false, leftW: 42, editorH: 55 } });
  function loadStore() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && s.q) { const d = defaults(); return { ...d, ...s, settings: { ...d.settings, ...s.settings } }; }
    } catch (_) { /* ignore */ }
    return defaults();
  }
  let store = loadStore();
  let saveTimer = null;
  function save(now) {
    clearTimeout(saveTimer);
    const write = () => localStorage.setItem(STORE_KEY, JSON.stringify(store));
    if (now) write(); else saveTimer = setTimeout(write, 400);
  }
  const qstate = (id) => (store.q[id] = store.q[id] || { code: null, status: 'todo', attempts: 0, elapsed: 0, extra: 0 });

  /* ------------------------------------------------------------------ SQL runner (web worker) */
  class Runner {
    constructor() { this.seq = 0; this.spawn(); }
    spawn() {
      this.worker = new Worker('js/sql-worker.js');
      this.pending = new Map();
      this.worker.onmessage = (ev) => {
        const p = this.pending.get(ev.data.id);
        if (!p) return;
        clearTimeout(p.timer); this.pending.delete(ev.data.id);
        ev.data.error ? p.reject(new Error(ev.data.error)) : p.resolve(ev.data);
      };
      this.worker.onerror = (e) => { e.preventDefault(); this.failAll(new Error('SQL engine crashed: ' + (e.message || 'unknown error'))); };
    }
    failAll(err) {
      for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(err); }
      this.worker.terminate(); this.spawn();
    }
    call(msg, timeout = QUERY_TIMEOUT_MS) {
      const id = ++this.seq;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => this.failAll(new Error(
          `Query stopped after ${timeout / 1000}s. Check for a recursive CTE without a stopping condition or an accidental huge CROSS JOIN.`)), timeout);
        this.pending.set(id, { resolve, reject, timer });
        this.worker.postMessage({ id, ...msg });
      });
    }
    run(schema, queries) { return this.call({ type: 'run', schemaSql: SCHEMAS[schema].sql, queries }).then((r) => r.results); }
    describe(schema) { return this.call({ type: 'describe', schemaSql: SCHEMAS[schema].sql }, 15000).then((r) => r.tables); }
  }
  const runner = new Runner();
  const schemaCache = {};
  const expectedCache = {};
  function getSchemaInfo(schema) { return (schemaCache[schema] = schemaCache[schema] || runner.describe(schema)); }

  /* ------------------------------------------------------------------ editor */
  const cm = CodeMirror.fromTextArea($('#editor'), {
    mode: 'text/x-sqlite', theme: 'material-darker', lineNumbers: true, indentUnit: 2, tabSize: 2,
    matchBrackets: true, autoCloseBrackets: true, lineWrapping: false,
    extraKeys: {
      'Ctrl-Enter': () => runQuery(), 'Cmd-Enter': () => runQuery(),
      'Shift-Ctrl-Enter': () => submit(), 'Shift-Cmd-Enter': () => submit(),
      'Ctrl-Space': 'autocomplete', 'Tab': (c) => c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection('  '),
    },
    hintOptions: { completeSingle: false, tables: {} },
  });
  cm.on('change', () => {
    if (!current) return;
    qstate(current.id).code = cm.getValue();
    save();
  });
  cm.on('inputRead', (c, ch) => { if (/^[a-zA-Z_.]$/.test(ch.text[0]) && !c.state.completionActive) c.showHint(); });

  const starter = (q) => `-- #${q.id} ${q.title}\n-- Tables: ${tablesOf(q.schema).join(', ')}\n\n`;
  function tablesOf(schema) {
    return Array.from(SCHEMAS[schema].sql.matchAll(/CREATE TABLE\s+(\w+)/gi)).map((m) => m[1]);
  }

  /* ------------------------------------------------------------------ timer */
  const timer = { running: false, last: 0, interval: null, notified: false };
  const budgetSec = (q) => Math.round(BASE_MIN[q.difficulty] * 60 * Number(store.settings.pace)) + (qstate(q.id).extra || 0);
  const fmt = (s) => { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60); return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

  function timerStart() {
    if (!current || qstate(current.id).status === 'solved') return renderTimer();
    timer.running = true; timer.last = performance.now();
    clearInterval(timer.interval);
    timer.interval = setInterval(timerTick, 500);
    renderTimer();
  }
  function timerStop() {
    if (timer.running) timerTick();
    timer.running = false; clearInterval(timer.interval);
    renderTimer();
  }
  function timerTick() {
    if (!timer.running || !current) return;
    const now = performance.now();
    const st = qstate(current.id);
    st.elapsed += (now - timer.last) / 1000;
    timer.last = now;
    const budget = budgetSec(current);
    if (Number(store.settings.pace) > 0 && !timer.notified && st.elapsed >= budget) {
      timer.notified = true;
      toast("⏰ Target time reached. No lock-out — keep going, overtime is just tracked.", 5000);
    }
    renderTimer();
    save();
  }
  function renderTimer() {
    const el = $('#timer');
    if (!current) return;
    const st = qstate(current.id);
    const pace = Number(store.settings.pace);
    el.className = 'timer';
    if (pace === 0) el.classList.add('off');
    if (st.status === 'solved') {
      el.classList.add('done');
      $('#timerLabel').textContent = '✅';
      $('#timerValue').textContent = fmt(st.solvedIn != null ? st.solvedIn : st.elapsed);
      $('#btnTimerPause').disabled = true;
      return;
    }
    $('#btnTimerPause').disabled = false;
    const left = budgetSec(current) - st.elapsed;
    if (left < 0) { el.classList.add('over'); $('#timerLabel').textContent = '⏰ +'; $('#timerValue').textContent = fmt(-left); }
    else { if (left < 120) el.classList.add('warn'); $('#timerLabel').textContent = '⏱'; $('#timerValue').textContent = fmt(left); }
    if (!timer.running) el.classList.add('paused');
    $('#btnTimerPause').textContent = timer.running ? '⏸' : '▶';
  }

  /* ------------------------------------------------------------------ rendering */
  let current = null;

  function renderGrid(rs, opts = {}) {
    if (!rs.columns.length) return '<div class="placeholder">Statement executed, but it returned no result set.</div>';
    const head = rs.columns.map((c) => `<th>${esc(c)}</th>`).join('');
    const body = rs.values.map((r) => '<tr>' + r.map((v) => {
      if (v === null) return '<td class="null">NULL</td>';
      if (typeof v === 'number') return `<td class="num">${esc(Number.isInteger(v) ? v : +v.toFixed(6))}</td>`;
      return `<td>${esc(v)}</td>`;
    }).join('') + '</tr>').join('');
    const empty = rs.values.length ? '' : `<tr><td colspan="${rs.columns.length}" class="null">(0 rows)</td></tr>`;
    return `<div class="${opts.scroll ? 'tbl-scroll' : ''}"><table class="grid"><thead><tr>${head}</tr></thead><tbody>${body}${empty}</tbody></table></div>`;
  }

  function renderQuestion() {
    const q = current, st = qstate(q.id);
    $('#qTitle').textContent = `${q.id}. ${q.title}`;
    const d = $('#qDiff'); d.textContent = q.difficulty; d.className = 'badge ' + q.difficulty;
    const sp = $('#qStatus');
    sp.className = 'status-pill ' + st.status;
    sp.textContent = st.status === 'solved' ? '✅ Solved' : st.status === 'attempted' ? `◐ ${st.attempts} attempt${st.attempts === 1 ? '' : 's'}` : '';
    $('#qMeta').innerHTML = `<span>Dataset: <b>${esc(SCHEMAS[q.schema].title)}</b></span> · ` +
      q.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join(' ') +
      (Number(store.settings.pace) > 0 ? ` · <span>Target ${fmt(budgetSec(q) - (st.extra || 0))}</span>` : '');

    $('#tab-desc').innerHTML = `
      <div class="prompt">${q.prompt}</div>
      <div class="section-label">Expected columns (in this order)</div>
      <div class="cols">${q.columns.map((c) => `<code>${esc(c)}</code>`).join('')}</div>
      <p class="muted" style="font-size:12.5px;margin-top:8px">
        Column names are not graded, only values${q.ordered ? ' <b>and row order</b>' : ' (row order is ignored)'}.
        Numbers are compared to 2 decimal places.</p>
      <div class="section-label">Hint</div>
      ${st.hintShown ? `<div class="callout hint">${q.hint}</div>` : '<button class="btn" id="btnHint">💡 Show hint</button>'}
      <div class="section-label">Tables in this dataset</div>
      <div class="muted">${esc(SCHEMAS[q.schema].description)} Open the <a href="#" id="lnkSchema">Schema &amp; Data</a> tab to see columns and sample rows.</div>
      <div class="cols" style="margin-top:6px">${tablesOf(q.schema).map((t) => `<code>${t}</code>`).join('')}</div>`;
    const hb = $('#btnHint');
    if (hb) hb.onclick = () => { st.hintShown = true; save(); renderQuestion(); };
    $('#lnkSchema').onclick = (e) => { e.preventDefault(); showLeftTab('schema'); };

    renderSolutionTab();
    renderSchemaTab();
    renderTimer();
  }

  function renderSolutionTab() {
    const q = current, st = qstate(q.id);
    const el = $('#tab-solution');
    if (!st.solutionShown && st.status !== 'solved') {
      el.innerHTML = `<div class="callout">Try to solve it first — struggling a bit is how it sticks.
        ${st.attempts >= 2 ? '' : '<br><span class="muted">Tip: make at least 2 attempts and read the hint before peeking.</span>'}</div>
        <p><button class="btn" id="btnReveal">👁 Reveal solution</button></p>`;
      $('#btnReveal').onclick = () => {
        if (!confirm('Reveal the reference solution? The question will be marked as "solution viewed".')) return;
        st.solutionShown = true; save(); renderSolutionTab(); renderList();
      };
      return;
    }
    el.innerHTML = `<div class="section-label" style="margin-top:0">Reference solution</div>
      <pre class="solution">${esc(q.solution)}</pre>
      <p class="muted">There is usually more than one correct query. If yours returns the same result, it's accepted.</p>
      <button class="btn" id="btnLoadSol">Copy into editor</button>`;
    $('#btnLoadSol').onclick = () => {
      cm.setValue(cm.getValue().replace(/\s*$/, '') + '\n\n/* reference solution */\n' + q.solution + '\n');
      cm.focus();
    };
  }

  async function renderSchemaTab() {
    const q = current;
    const el = $('#tab-schema');
    el.innerHTML = '<div class="muted">Loading schema…</div>';
    try {
      const tables = await getSchemaInfo(q.schema);
      if (current !== q) return;
      const hintTables = {};
      tables.forEach((t) => { hintTables[t.name] = t.cols.map((c) => c.name); });
      cm.setOption('hintOptions', { completeSingle: false, tables: hintTables });
      el.innerHTML = `<p class="muted" style="margin-top:0">${esc(SCHEMAS[q.schema].description)}
        Click a table or column name to insert it into the editor.</p>` +
        tables.map((t) => `
        <details class="tbl-card" open>
          <summary><span class="tname" data-ins="${esc(t.name)}">${esc(t.name)}</span><span class="muted">${t.count} rows</span></summary>
          <div class="colslist">${t.cols.map((c) => `<span data-ins="${esc(c.name)}" class="${c.pk ? 'pk' : ''}">${esc(c.name)} <em>${esc(c.type || '')}${c.pk ? ' PK' : ''}</em></span>`).join('')}</div>
          ${renderGrid(t.sample, { scroll: true })}
          ${t.count > t.sample.values.length ? `<div class="muted" style="padding:4px 12px;font-size:12px">Showing ${t.sample.values.length} of ${t.count} rows — run <code>SELECT * FROM ${esc(t.name)};</code> to see all.</div>` : ''}
        </details>`).join('');
      el.querySelectorAll('[data-ins]').forEach((n) => n.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation(); cm.replaceSelection(n.dataset.ins); cm.focus();
      }));
    } catch (e) {
      el.innerHTML = `<div class="error-box">${esc(e.message)}</div>`;
    }
  }

  function showLeftTab(name) {
    $$('#leftTabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    ['desc', 'schema', 'solution'].forEach((t) => $('#tab-' + t).classList.toggle('hidden', t !== name));
  }
  function showOutTab(name) {
    $$('#outTabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    ['result', 'expected'].forEach((t) => $('#out-' + t).classList.toggle('hidden', t !== name));
  }

  function renderStats() {
    const solved = QUESTIONS.filter((q) => qstate(q.id).status === 'solved');
    $('#progressFill').style.width = (solved.length / QUESTIONS.length * 100) + '%';
    $('#progressText').textContent = `${solved.length} / ${QUESTIONS.length}`;
    $('#diffStats').innerHTML = LEVELS.map((l) => {
      const total = QUESTIONS.filter((q) => q.difficulty === l).length;
      const done = solved.filter((q) => q.difficulty === l).length;
      return `<span><span class="badge ${l}" style="padding:0 6px">${l}</span> <b>${done}</b>/${total}</span>`;
    }).join('');
  }

  function renderList() {
    const term = $('#qSearch').value.trim().toLowerCase();
    const fd = $('#fDiff').value, fs = $('#fStatus').value, fsc = $('#fSchema').value;
    const items = QUESTIONS.filter((q) => {
      const st = qstate(q.id);
      if (fd && q.difficulty !== fd) return false;
      if (fs && st.status !== fs) return false;
      if (fsc && q.schema !== fsc) return false;
      if (term && !(q.title.toLowerCase().includes(term) || q.tags.join(' ').toLowerCase().includes(term) || String(q.id) === term)) return false;
      return true;
    });
    let html = '', lastLevel = null;
    for (const q of items) {
      if (q.difficulty !== lastLevel) {
        lastLevel = q.difficulty;
        const mins = Math.round(BASE_MIN[q.difficulty] * Number(store.settings.pace || 1));
        html += `<li class="group">${q.difficulty}${Number(store.settings.pace) > 0 ? ` · ~${mins} min each` : ''}</li>`;
      }
      const st = qstate(q.id);
      const icon = st.status === 'solved' ? '✅' : st.status === 'attempted' ? '◐' : '';
      html += `<li class="item ${current && current.id === q.id ? 'current' : ''}" data-id="${q.id}">
        <span class="dot ${q.difficulty}"></span><span class="num">${q.id}</span>
        <span class="ttl">${esc(q.title)}${st.solutionShown ? ' <span title="Solution viewed">👁</span>' : ''}</span><span class="st">${icon}</span></li>`;
    }
    $('#qList').innerHTML = html || '<li class="group">No questions match.</li>';
    $$('#qList li.item').forEach((li) => li.onclick = () => { goTo(Number(li.dataset.id)); closeDrawer(); });
  }

  /* ------------------------------------------------------------------ navigation */
  function goTo(id) {
    const q = BY_ID.get(id);
    if (!q) return;
    timerStop();
    current = q;
    store.current = id; save();
    if (location.hash !== '#q' + id) history.replaceState(null, '', '#q' + id);
    const st = qstate(id);
    cm.setValue(st.code != null ? st.code : starter(q));
    cm.clearHistory();
    cm.setCursor(cm.lineCount(), 0);
    timer.notified = st.elapsed >= budgetSec(q);
    $('#verdict').classList.add('hidden');
    $('#expectedTabBtn').classList.add('hidden');
    $('#out-result').innerHTML = '<div class="placeholder">Write a query and press <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to run it.<br>Press <b>Submit</b> when you think it\'s right.</div>';
    $('#outInfo').textContent = '';
    showOutTab('result');
    showLeftTab('desc');
    renderQuestion();
    renderList();
    document.title = `${q.id}. ${q.title} — SQL Dojo`;
    timerStart();
    setTimeout(() => cm.focus(), 0);
  }
  const step = (d) => goTo(((current.id - 1 + d + QUESTIONS.length) % QUESTIONS.length) + 1);

  /* ------------------------------------------------------------------ run / submit */
  let busy = false;
  function setBusy(b) { busy = b; $('#btnRun').disabled = b; $('#btnSubmit').disabled = b; }

  async function runQuery() {
    if (busy || !current) return;
    const sql = (cm.somethingSelected() ? cm.getSelection() : cm.getValue()).trim();
    if (!stripComments(sql)) return toast('Editor is empty — write a query first.');
    setBusy(true);
    $('#verdict').classList.add('hidden');
    showOutTab('result');
    try {
      const [r] = await runner.run(current.schema, [sql]);
      showResult(r, cm.somethingSelected() ? ' (selection)' : '');
    } catch (e) {
      $('#out-result').innerHTML = `<div class="error-box">${esc(e.message)}</div>`;
    } finally { setBusy(false); }
  }

  function showResult(r, suffix = '') {
    if (!r.ok) {
      $('#out-result').innerHTML = `<div class="error-box">${esc(r.error)}</div>${explainError(r.error)}`;
      $('#outInfo').textContent = 'Error';
      return;
    }
    $('#out-result').innerHTML = renderGrid(r) + (r.truncated ? '<p class="muted">Showing first 5000 rows.</p>' : '');
    $('#outInfo').textContent = r.columns.length
      ? `${r.values.length}${r.truncated ? '+' : ''} row${r.values.length === 1 ? '' : 's'} · ${r.ms.toFixed(1)} ms${suffix}`
      : `Done · ${r.ms.toFixed(1)} ms${suffix}`;
  }

  function stripComments(s) { return s.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim(); }

  function explainError(msg) {
    const tips = [
      [/no such column: (\S+)/i, (m) => `Column <code>${esc(m[1])}</code> doesn't exist in the tables you're querying. Check spelling in the Schema tab, and whether you need a JOIN or a table alias prefix.`],
      [/no such table: (\S+)/i, (m) => `Table <code>${esc(m[1])}</code> doesn't exist in this dataset. Available: ${tablesOf(current.schema).map((t) => `<code>${t}</code>`).join(' ')}.`],
      [/ambiguous column name: (\S+)/i, (m) => `<code>${esc(m[1])}</code> exists in more than one joined table. Prefix it with a table alias, e.g. <code>e.${esc(m[1])}</code>.`],
      [/near "(.+?)": syntax error/i, (m) => `Syntax problem just before <code>${esc(m[1])}</code>. Common causes: a missing comma between columns, an extra comma before FROM, or clauses in the wrong order (WHERE → GROUP BY → HAVING → ORDER BY → LIMIT).`],
      [/misuse of aggregate/i, () => 'Aggregates like SUM/COUNT can\'t be used in WHERE. Filter groups with <code>HAVING</code> instead.'],
      [/misuse of window function/i, () => 'Window functions can\'t be used in WHERE / GROUP BY / HAVING. Compute them in a CTE or subquery, then filter the outer query.'],
      [/incomplete input/i, () => 'The statement ended unexpectedly — check for an unclosed parenthesis or quote.'],
      [/unrecognized token/i, () => 'Unrecognised token — often a stray quote. Text values use single quotes: <code>\'like this\'</code>.'],
    ];
    for (const [re, fn] of tips) { const m = msg.match(re); if (m) return `<div class="callout hint" style="margin-top:10px">💡 ${fn(m)}</div>`; }
    return '';
  }

  async function submit() {
    if (busy || !current) return;
    const q = current, st = qstate(q.id);
    const sql = cm.getValue().trim();
    if (!stripComments(sql)) return toast('Editor is empty — write a query first.');
    setBusy(true);
    try {
      const [mine, expected] = await runner.run(q.schema, [sql, q.solution]);
      expectedCache[q.id] = expected;
      showOutTab('result');
      showResult(mine);
      if (current !== q) return;
      let verdict;
      if (!mine.ok) verdict = { pass: false, reason: 'Your query has an error (see below).' };
      else if (!mine.columns.length) verdict = { pass: false, reason: 'Your last statement did not return any rows. The final statement must be a SELECT.' };
      else verdict = Grader.compare(expected, mine, q.ordered);

      if (verdict.pass) {
        const firstSolve = st.status !== 'solved';
        if (firstSolve) { timerTick(); st.solvedIn = Math.round(st.elapsed); st.status = 'solved'; st.solvedAt = new Date().toISOString(); }
        st.attempts++;
        timerStop();
        const target = budgetSec(q);
        const paceMsg = Number(store.settings.pace) > 0
          ? (st.solvedIn <= target ? `in ${fmt(st.solvedIn)} — under the ${fmt(target)} target 🎯` : `in ${fmt(st.solvedIn)} (target ${fmt(target)}) — speed comes with reps`)
          : `in ${fmt(st.solvedIn)}`;
        showVerdict(true, `Accepted!`, `${firstSolve ? 'Solved' : 'Solved again — originally'} ${paceMsg}.`);
      } else {
        st.attempts++;
        if (st.status !== 'solved') st.status = 'attempted';
        showVerdict(false, 'Not quite', verdict.reason);
      }
      save(true);
      renderQuestion(); renderList(); renderStats();
    } catch (e) {
      $('#out-result').innerHTML = `<div class="error-box">${esc(e.message)}</div>`;
    } finally { setBusy(false); }
  }

  function showVerdict(ok, title, msg) {
    const v = $('#verdict');
    v.className = 'verdict ' + (ok ? 'ok' : 'bad');
    v.innerHTML = `<span class="big">${ok ? '✅' : '❌'} ${esc(title)}</span><span>${esc(msg)}</span><span class="spacer"></span>` +
      (ok ? '<button class="btn primary" id="vNext">Next question →</button>'
          : '<button class="btn" id="vExpected">Compare with expected output</button>');
    if (ok) $('#vNext').onclick = nextUnsolvedOrNext;
    else $('#vExpected').onclick = () => {
      const exp = expectedCache[current.id];
      $('#out-expected').innerHTML = `<p class="muted" style="margin-top:0">This is what the correct query returns${current.ordered ? ' (order matters)' : ''}. Work out what your query does differently.</p>` + renderGrid(exp);
      $('#expectedTabBtn').classList.remove('hidden');
      showOutTab('expected');
    };
  }

  function nextUnsolvedOrNext() {
    const after = QUESTIONS.find((q) => q.id > current.id && qstate(q.id).status !== 'solved');
    goTo(after ? after.id : (current.id % QUESTIONS.length) + 1);
  }

  /* ------------------------------------------------------------------ UI wiring */
  let toastTimer;
  function toast(msg, ms = 2600) {
    const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
  }
  function openDrawer() { renderList(); $('#drawer').classList.add('open'); $('#scrim').classList.remove('hidden'); $('#qSearch').focus(); }
  function closeDrawer() { $('#drawer').classList.remove('open'); $('#scrim').classList.add('hidden'); }
  const openModal = (id) => $(id).classList.remove('hidden');
  $$('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m || e.target.hasAttribute('data-close')) m.classList.add('hidden'); }));

  $('#btnRun').onclick = runQuery;
  $('#btnSubmit').onclick = submit;
  $('#btnPrev').onclick = () => step(-1);
  $('#btnNext').onclick = () => step(1);
  $('#btnRandom').onclick = () => {
    const pool = QUESTIONS.filter((q) => qstate(q.id).status !== 'solved' && q.id !== current.id);
    if (!pool.length) return toast('Everything is solved. 🏆');
    goTo(pool[Math.floor(Math.random() * pool.length)].id);
  };
  $('#btnResetCode').onclick = () => { if (confirm('Replace your code with the starter template?')) { cm.setValue(starter(current)); cm.focus(); } };
  $('#btnTimerPause').onclick = () => (timer.running ? timerStop() : timerStart());
  $('#btnTimerAdd').onclick = () => { const st = qstate(current.id); st.extra = (st.extra || 0) + 300; timer.notified = st.elapsed >= budgetSec(current); save(); renderTimer(); toast('+5 minutes added'); };
  $('#btnTimerReset').onclick = () => {
    const st = qstate(current.id);
    if (st.status === 'solved' && !confirm('This question is solved. Restart the timer and practise it again? It will count as unsolved until you submit a correct answer again.')) return;
    if (st.status === 'solved') { st.status = 'attempted'; st.solvedIn = null; st.wasSolved = true; }
    st.elapsed = 0; st.extra = 0; timer.notified = false; save(); renderQuestion(); renderStats(); timerStop(); timerStart();
  };
  $$('#leftTabs button').forEach((b) => b.onclick = () => showLeftTab(b.dataset.tab));
  $$('#outTabs button').forEach((b) => b.onclick = () => showOutTab(b.dataset.tab));
  $('#btnDrawer').onclick = openDrawer;
  $('#btnDrawerClose').onclick = closeDrawer;
  $('#scrim').onclick = closeDrawer;
  ['#qSearch', '#fDiff', '#fStatus', '#fSchema'].forEach((s) => $(s).addEventListener('input', renderList));
  $('#fSchema').innerHTML += Object.entries(SCHEMAS).map(([k, v]) => `<option value="${k}">${esc(v.title)}</option>`).join('');
  $('#cheatBody').innerHTML = window.CHEATSHEET;
  $('#btnCheat').onclick = () => openModal('#modalCheat');

  /* settings */
  function applySettings() {
    const s = store.settings;
    $('#split').classList.toggle('swapped', !!s.swapped);
    document.documentElement.style.setProperty('--left-w', s.leftW + '%');
    document.documentElement.style.setProperty('--editor-h', s.editorH + '%');
    document.querySelector('.CodeMirror').style.fontSize = s.font + 'px';
    cm.refresh();
  }
  function paceTable() {
    const p = Number($('#sPace').value);
    $('#paceTable').textContent = p ? 'Targets: ' + LEVELS.map((l) => `${l} ${Math.round(BASE_MIN[l] * p)} min`).join(' · ') +
      '. The timer is soft: when it runs out it just switches to overtime.' : 'The timer is hidden. Solve times are still recorded.';
  }
  $('#btnSettings').onclick = () => {
    $('#sPace').value = String(store.settings.pace);
    $('#sAutoPause').checked = !!store.settings.autoPause;
    $('#sFont').value = store.settings.font; $('#sFontVal').textContent = store.settings.font;
    paceTable(); openModal('#modalSettings');
  };
  $('#sPace').onchange = () => { store.settings.pace = Number($('#sPace').value); paceTable(); save(); renderQuestion(); renderList(); timer.notified = qstate(current.id).elapsed >= budgetSec(current); };
  $('#sAutoPause').onchange = () => { store.settings.autoPause = $('#sAutoPause').checked; save(); };
  $('#sFont').oninput = () => { store.settings.font = Number($('#sFont').value); $('#sFontVal').textContent = store.settings.font; applySettings(); save(); };
  $('#btnSwap').onclick = () => { store.settings.swapped = !store.settings.swapped; applySettings(); save(); };
  $('#btnResetAll').onclick = () => {
    if (!confirm('Delete ALL progress, saved code and timers? This cannot be undone.')) return;
    const settings = store.settings; store = defaults(); store.settings = settings; save(true);
    $('#modalSettings').classList.add('hidden'); renderStats(); goTo(1);
  };
  $('#btnExport').onclick = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `sql-dojo-progress-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#fileImport').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || typeof data.q !== 'object') throw new Error('Not a SQL Dojo progress file');
      timerStop(); store = { ...defaults(), ...data, settings: { ...defaults().settings, ...data.settings } }; save(true);
      applySettings(); renderStats(); goTo(store.current || 1); toast('Progress imported');
    } catch (err) { alert('Import failed: ' + err.message); }
    e.target.value = '';
  };

  /* resizable panes */
  function dragger(gutter, onMove) {
    gutter.addEventListener('mousedown', (e) => {
      e.preventDefault(); gutter.classList.add('dragging'); document.body.style.userSelect = 'none';
      const move = (ev) => onMove(ev);
      const up = () => { gutter.classList.remove('dragging'); document.body.style.userSelect = '';
        window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); cm.refresh(); save(); };
      window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
    });
  }
  dragger($('#gutterV'), (e) => {
    const r = $('#split').getBoundingClientRect();
    let pct = ((e.clientX - r.left) / r.width) * 100;
    if (store.settings.swapped) pct = 100 - pct;
    store.settings.leftW = Math.min(70, Math.max(22, pct)); applySettings();
  });
  dragger($('#gutterH'), (e) => {
    const pane = $('#editorPane').getBoundingClientRect();
    const top = $('#editorWrap').getBoundingClientRect().top;
    const pct = ((e.clientY - top) / (pane.bottom - top)) * 100;
    store.settings.editorH = Math.min(85, Math.max(15, pct)); applySettings();
  });

  /* global keys */
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Escape') { closeDrawer(); $$('.modal').forEach((m) => m.classList.add('hidden')); }
    if (mod && e.key === 'Enter' && !cm.hasFocus()) { e.preventDefault(); e.shiftKey ? submit() : runQuery(); }
    if (e.altKey && (e.key === 'l' || e.key === 'L')) { e.preventDefault(); $('#drawer').classList.contains('open') ? closeDrawer() : openDrawer(); }
    if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  document.addEventListener('visibilitychange', () => {
    if (!store.settings.autoPause || !current) return;
    if (document.hidden) { if (timer.running) { timerStop(); timer.autoPaused = true; } }
    else if (timer.autoPaused) { timer.autoPaused = false; timerStart(); }
  });
  window.addEventListener('beforeunload', () => { if (timer.running) timerTick(); save(true); });
  window.addEventListener('hashchange', () => { const m = location.hash.match(/^#q(\d+)$/); if (m && Number(m[1]) !== current.id) goTo(Number(m[1])); });

  /* boot */
  applySettings();
  renderStats();
  const fromHash = location.hash.match(/^#q(\d+)$/);
  goTo(fromHash && BY_ID.has(Number(fromHash[1])) ? Number(fromHash[1]) : (BY_ID.has(store.current) ? store.current : 1));
  if (!localStorage.getItem('sqldojo.welcomed')) {
    localStorage.setItem('sqldojo.welcomed', '1');
    setTimeout(() => toast('Welcome! Ctrl+Enter runs, Submit grades. Open 📘 Cheat sheet anytime. Timer is soft — no lock-outs.', 7000), 400);
  }
})();
