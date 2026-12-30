/* SQL Dojo — multi-track practice app (SQL, Python, Docker & Terraform, Security, AI) */
(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SCHEMAS = window.SCHEMAS;
  const QUESTION_LEVELS = ['Easy', 'Medium', 'Hard', 'Extreme'];
  const CODE_MIN = { Easy: 10, Medium: 20, Hard: 35, Extreme: 50 };
  const QUIZ_MIN = { Easy: 2, Medium: 3, Hard: 5, Extreme: 7 };

  /* ------------------------------------------------------------------ tracks */
  const TRACKS = [
    { key: 'sql', label: 'SQL', icon: '🗄️', engine: 'sql', items: window.QUESTIONS.concat(window.PROJECTS), base: CODE_MIN, storeKey: 'sqldojo.v1',
      blurb: 'Real SQLite in your browser · 100 questions + 20 mini-projects' },
    { key: 'sqlwrite', label: 'SQL Writes & Modeling', icon: '✍️', engine: 'sql', items: window.SQL_WRITE, base: CODE_MIN, storeKey: 'dojo.sqlwrite.v1',
      blurb: '22 hands-on tasks · INSERT/UPDATE/DELETE, UPSERT, transactions, constraints, schema design & indexing — graded on the resulting data' },
    { key: 'python', label: 'Python', icon: '🐍', engine: 'python', items: window.PY_QUESTIONS.concat(window.PY_PROJECTS), base: CODE_MIN, storeKey: 'dojo.python.v1',
      blurb: 'Real Python 3 (Pyodide) in your browser · standard library only · 100 questions + 20 mini-projects' },
    { key: 'devops', label: 'Docker & Terraform', icon: '🐳', engine: 'config', items: window.DEVOPS_PROJECTS, base: {}, storeKey: 'dojo.devops.v1',
      blurb: '20 mini-projects · graded against acceptance criteria like a code review' },
    { key: 'security', label: 'Service Auth & TLS', icon: '🔐', engine: 'quiz', items: window.SEC_QUESTIONS, base: QUIZ_MIN, storeKey: 'dojo.security.v1',
      blurb: '30 concept questions · service-to-service authentication and transport security' },
    { key: 'ai', label: 'AI & Architecture', icon: '🤖', engine: 'quiz', items: window.AI_QUESTIONS, base: QUIZ_MIN, storeKey: 'dojo.ai.v1',
      blurb: '49 concept questions · ML, LLMs, LangChain/LangGraph, RAG patterns, system & cloud architecture (with diagrams)' },
    { key: 'redhat', label: 'Red Hat / OpenShift & Ansible', icon: '🎩', engine: 'quiz', items: window.RH_QUESTIONS, base: QUIZ_MIN, storeKey: 'dojo.redhat.v1',
      blurb: 'Concept questions for the Red Hat CSE / Solution Architect interview · OpenShift, Ansible Automation Platform, OpenShift AI (KServe/vLLM), GitOps, observability, GPU & secure/air-gapped design' },
  ];
  TRACKS.forEach((t) => { t.byId = new Map(t.items.map((q) => [q.id, q])); });
  const TRACK = Object.fromEntries(TRACKS.map((t) => [t.key, t]));

  // Shuffle a track's questions, but keep them within their difficulty tier
  // (Easy block, then Medium, …). Projects keep their original order after the questions.
  // Runs once per session, and again after a Reset so the order is fresh each time.
  function shuffleTrack(t) {
    const swap = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const tmp = a[i]; a[i] = a[j]; a[j] = tmp; } return a; };
    const proj = (q) => Array.isArray(q.tasks);
    const qs = t.items.filter((q) => !proj(q)), ps = t.items.filter(proj);
    if (!qs.length) return; // nothing to shuffle (e.g. project-only tracks)
    const ordered = [];
    QUESTION_LEVELS.forEach((l) => swap(qs.filter((q) => q.difficulty === l)).forEach((q) => ordered.push(q)));
    qs.filter((q) => !QUESTION_LEVELS.includes(q.difficulty)).forEach((q) => ordered.push(q)); // any stragglers
    t.items = ordered.concat(ps);
  }
  TRACKS.forEach(shuffleTrack);

  const isProj = (q) => Array.isArray(q.tasks);
  const pace = () => Number(settings.pace);

  /* ------------------------------------------------------------------ storage */
  const SETTINGS_KEY = 'dojo.settings.v1';
  const defaultSettings = { pace: 1.5, autoPause: true, font: 14, swapped: false, leftW: 42, editorH: 55 };
  let settings = (() => {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY));
      if (s) return { ...defaultSettings, ...s };
      const legacy = JSON.parse(localStorage.getItem('sqldojo.v1'));   // migrate v1 settings
      if (legacy && legacy.settings) return { ...defaultSettings, ...legacy.settings };
    } catch (_) { /* ignore */ }
    return { ...defaultSettings };
  })();
  const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

  const stores = {};
  function loadStore(t) {
    try {
      const s = JSON.parse(localStorage.getItem(t.storeKey));
      if (s && s.q) return { q: s.q, current: s.current || t.items[0].id };
    } catch (_) { /* ignore */ }
    return { q: {}, current: t.items[0].id };
  }
  TRACKS.forEach((t) => { stores[t.key] = loadStore(t); });

  let T = TRACKS[0];
  let store = stores.sql;
  let saveTimer = null;
  function save(now) {
    clearTimeout(saveTimer);
    const key = T.storeKey, data = store;
    const write = () => localStorage.setItem(key, JSON.stringify(data));
    if (now) write(); else saveTimer = setTimeout(write, 400);
  }
  function qstate(id) {
    const st = (store.q[id] = store.q[id] || {});
    if (st.status == null) st.status = 'todo';
    st.attempts = st.attempts || 0; st.elapsed = st.elapsed || 0; st.extra = st.extra || 0;
    st.codes = st.codes || {}; st.done = st.done || {}; st.hints = st.hints || {}; st.sols = st.sols || {}; st.labs = st.labs || {};
    st.task = st.task || 0;
    if (st.hintShown) { st.hints[0] = true; delete st.hintShown; }
    if (st.solutionShown) { st.sols[0] = true; delete st.solutionShown; }
    return st;
  }
  const taskIdx = (q) => (isProj(q) ? Math.min(qstate(q.id).task, q.tasks.length - 1) : 0);
  const unit = (q) => (isProj(q) ? q.tasks[taskIdx(q)] : q);
  const doneCount = (q) => (isProj(q) ? q.tasks.filter((_, i) => qstate(q.id).done[i]).length : 0);
  function savedCode(q) { const st = qstate(q.id); return isProj(q) ? st.codes[taskIdx(q)] : st.code; }
  function storeCode(q, v) { const st = qstate(q.id); if (isProj(q)) st.codes[taskIdx(q)] = v; else st.code = v; }
  const baseMinutes = (q) => (isProj(q) ? q.minutes : T.base[q.difficulty]);

  /* ------------------------------------------------------------------ SQL runner (web worker) */
  class SqlRunner {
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
    call(msg, timeout = 8000) {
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
    lab(schema, sql, reset) { return this.call({ type: 'lab', schemaSql: SCHEMAS[schema].sql, sql, reset }).then((r) => r.lab); }
  }
  const sqlRunner = new SqlRunner();
  const schemaCache = {};
  function getSchemaInfo(schema) {
    if (!schemaCache[schema]) schemaCache[schema] = sqlRunner.describe(schema).catch((e) => { delete schemaCache[schema]; throw e; });
    return schemaCache[schema];
  }

  /* ------------------------------------------------------------------ Python runner (Pyodide module worker) */
  class PyRunner {
    constructor() { this.worker = null; this.ready = false; this.seq = 0; this.pending = new Map(); }
    ensure() {
      if (this.worker) return;
      this.ready = false;
      this.worker = new Worker('js/py-worker.js', { type: 'module' });
      this.worker.onmessage = (ev) => {
        const d = ev.data;
        if (d.type === 'ready') { this.ready = true; pyStatus('ready'); return; }
        if (d.type === 'fatal') { this.failAll(new Error('Python failed to start: ' + d.error)); return; }
        const p = this.pending.get(d.id);
        if (!p) return;
        clearTimeout(p.timer); this.pending.delete(d.id);
        d.error ? p.reject(new Error(d.error)) : p.resolve(d.result);
      };
      this.worker.onerror = (e) => { e.preventDefault(); this.failAll(new Error('Python worker error: ' + (e.message || 'could not load'))); };
      pyStatus('loading');
    }
    failAll(err) {
      for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(err); }
      this.pending.clear();
      if (this.worker) this.worker.terminate();
      this.worker = null; this.ready = false;
      pyStatus('stopped');
    }
    lab(code, snippet) { return this.run(code, null, false, null, snippet); }
    run(code, tests, unordered, limit, lab) {
      this.ensure();
      const id = ++this.seq;
      const timeout = this.ready ? 10000 : 90000;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => this.failAll(new Error(this.ready
          ? 'Your code ran for more than 10 seconds and was stopped — probably an infinite loop. Python will restart on the next run.'
          : 'Python took too long to start. Check your connection and try again.')), timeout);
        this.pending.set(id, { resolve, reject, timer });
        this.worker.postMessage({ id, code, tests, unordered, limit, lab: lab == null ? null : lab });
      });
    }
  }
  const pyRunner = new PyRunner();
  function pyStatus(s) {
    if (T.engine !== 'python') return;
    const el = $('#outInfo');
    if (s === 'loading') el.textContent = '⏳ Starting Python…';
    else if (s === 'ready') { if (el.textContent.startsWith('⏳')) el.textContent = '🐍 Python ready'; }
    else if (s === 'stopped') el.textContent = 'Python stopped';
  }
  const pyTests = (u) => (u.fn ? u.tests.map(([args, exp]) => [`${u.fn}(${args})`, exp]) : u.tests);

  /* ------------------------------------------------------------------ editor */
  if (window.CodeMirror && CodeMirror.defineSimpleMode) {
    CodeMirror.defineSimpleMode('hcl', {
      start: [
        { regex: /"(?:[^\\"]|\\.)*?"/, token: 'string' },
        { regex: /(#|\/\/).*/, token: 'comment' },
        { regex: /\/\*/, token: 'comment', next: 'comment' },
        { regex: /<<-?\s*\w+/, token: 'string-2' },
        { regex: /\b(resource|data|variable|output|module|provider|terraform|locals|moved|import|check|dynamic|content|lifecycle|backend|required_providers)\b/, token: 'keyword' },
        { regex: /\b(for_each|count|depends_on|for|in|if|true|false|null|each|var|local|self)\b/, token: 'builtin' },
        { regex: /\b\d+(\.\d+)?\b/, token: 'number' },
        { regex: /[A-Za-z_][\w-]*(?=\s*=)/, token: 'variable-2' },
        { regex: /[{}[\]()]/, token: 'bracket' },
      ],
      comment: [{ regex: /.*?\*\//, token: 'comment', next: 'start' }, { regex: /.*/, token: 'comment' }],
      meta: { lineComment: '#' },
    });
  }
  const cm = CodeMirror.fromTextArea($('#editor'), {
    mode: 'text/x-sqlite', theme: 'pastel', lineNumbers: true, indentUnit: 2, tabSize: 4,
    matchBrackets: true, autoCloseBrackets: true, lineWrapping: false,
    extraKeys: {
      'Ctrl-Enter': () => runCode(), 'Cmd-Enter': () => runCode(),
      'Shift-Ctrl-Enter': () => submit(), 'Shift-Cmd-Enter': () => submit(),
      'Ctrl-Space': 'autocomplete',
      'Tab': (c) => (c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection(' '.repeat(c.getOption('indentUnit')))),
      'Shift-Tab': (c) => c.indentSelection('subtract'),
    },
    hintOptions: { completeSingle: false, tables: {} },
  });
  const labCm = CodeMirror($('#labEditor'), {
    mode: 'text/x-sqlite', theme: 'pastel', lineNumbers: true, indentUnit: 2, tabSize: 4, matchBrackets: true, autoCloseBrackets: true,
    extraKeys: { 'Ctrl-Enter': () => runLab(), 'Cmd-Enter': () => runLab(),
      'Tab': (c) => (c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection(' '.repeat(c.getOption('indentUnit')))) },
  });
  let loadingLab = false;
  labCm.on('change', () => { if (current && !loadingLab && T.engine !== 'config') { qstate(current.id).labs[taskIdx(current)] = labCm.getValue(); save(); } });
  let loadingEditor = false;
  cm.on('change', () => { if (current && !loadingEditor) { storeCode(current, cm.getValue()); save(); } });
  cm.on('inputRead', (c, ch) => { if (T.engine === 'sql' && /^[a-zA-Z_.]$/.test(ch.text[0]) && !c.state.completionActive) c.showHint(); });

  function tablesOf(schema) { return Array.from(SCHEMAS[schema].sql.matchAll(/CREATE TABLE\s+(\w+)/gi)).map((m) => m[1]); }
  function editorMode(q, u) {
    if (T.engine === 'sql') return 'text/x-sqlite';
    if (T.engine === 'python') return 'python';
    const lang = u.lang;
    if (lang === 'hcl') return 'hcl';
    if (lang === 'dockerfile') return 'dockerfile';
    if (lang === 'yaml') return 'yaml';
    if (lang === 'shell') return 'shell';
    if (/nginx/.test(u.file || '')) return 'nginx';
    return 'text/plain';
  }
  function starter(q) {
    const u = unit(q), i = taskIdx(q);
    if (T.engine === 'sql') {
      if (isProj(q)) return `-- Project #${q.id} ${q.title}\n-- Task ${i + 1}/${q.tasks.length}: ${q.tasks[i].title}\n-- Tables: ${tablesOf(q.schema).join(', ')}\n-- Each task runs on a fresh copy of the data.\n\n`;
      return `-- #${q.id} ${q.title}\n-- Tables: ${tablesOf(q.schema).join(', ')}\n\n`;
    }
    if (T.engine === 'python') {
      const head = isProj(q) ? `# Project #${q.id} ${q.title} — Task ${i + 1}: ${u.title}\n` : `# #${q.id} ${q.title}\n`;
      return head + (u.starter || `${u.sig}\n    # write your code here\n    pass\n`);
    }
    if (T.engine === 'config') return u.starter || '';
    return '';
  }

  /* ------------------------------------------------------------------ timer */
  const timer = { running: false, last: 0, interval: null, notified: false, autoPaused: false };
  const budgetSec = (q) => Math.round(baseMinutes(q) * 60 * pace()) + (qstate(q.id).extra || 0);
  const fmt = (s) => {
    s = Math.max(0, Math.floor(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${String(m).padStart(2, '0')}:${sec}`;
  };
  const fmtMin = (min) => (min >= 60 ? `${Math.floor(min / 60)}h ${Math.round(min % 60) ? Math.round(min % 60) + 'm' : ''}`.trim() : `${Math.round(min)} min`);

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
    if (pace() > 0 && !timer.notified && st.elapsed >= budgetSec(current)) {
      timer.notified = true;
      toast('⏰ Target time reached. No lock-out — keep going, overtime is just tracked.', 5000);
    }
    renderTimer();
    save();
  }
  function renderTimer() {
    const el = $('#timer');
    if (!current) return;
    const st = qstate(current.id);
    el.className = 'timer';
    if (pace() === 0) el.classList.add('off');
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
    else { if (left < 60) el.classList.add('warn'); $('#timerLabel').textContent = '⏱'; $('#timerValue').textContent = fmt(left); }
    if (!timer.running) el.classList.add('paused');
    $('#btnTimerPause').textContent = timer.running ? '⏸' : '▶';
  }

  /* ------------------------------------------------------------------ rendering helpers */
  let current = null;
  let listMode = 'all';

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
  function seededPerm(n, seedStr) {
    let s = 0;
    for (const ch of seedStr) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return (s >>> 8) / 16777216; };
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const quizOrder = (q) => seededPerm(q.options.length, T.key + ':' + q.id);
  const LETTERS = 'ABCDEFGH';

  /* ------------------------------------------------------------------ description pane */
  function renderQuestion() {
    const q = current, st = qstate(q.id), u = unit(q), idx = taskIdx(q);
    $('#qTitle').textContent = `${q.id}. ${q.title}`;
    const d = $('#qDiff');
    d.textContent = isProj(q) ? `${q.tool ? q.tool + ' project' : 'Mini-project'} · ${q.level}` : q.difficulty;
    d.className = 'badge ' + q.difficulty;
    const sp = $('#qStatus');
    sp.className = 'status-pill ' + st.status;
    if (isProj(q)) sp.textContent = st.status === 'solved' ? '✅ Completed' : `${doneCount(q)} / ${q.tasks.length} tasks done`;
    else sp.textContent = st.status === 'solved' ? '✅ Solved' : st.status === 'attempted' ? `◐ ${st.attempts} attempt${st.attempts === 1 ? '' : 's'}` : '';
    const dataset = T.engine === 'sql' ? `<span>Dataset: <b>${esc(SCHEMAS[q.schema].title)}</b></span> · ` : '';
    $('#qMeta').innerHTML = dataset + q.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join(' ') +
      (pace() > 0 ? ` · <span>Target ${fmtMin(baseMinutes(q) * pace())}${st.extra ? ` (+${Math.round(st.extra / 60)} min)` : ''}</span>` : '');

    let html = '';
    if (isProj(q)) {
      html += `<div class="callout brief"><b>📋 Brief.</b> ${q.brief}</div>
        <div class="section-label">Tasks — click to switch</div>
        <div class="stepper">${q.tasks.map((t, i) => `<button class="step ${i === idx ? 'active' : ''} ${st.done[i] ? 'done' : ''}" data-task="${i}">${st.done[i] ? '✓' : i + 1 + '.'} ${esc(t.title)}</button>`).join('')}</div>
        <div class="task-title">Task ${idx + 1} of ${q.tasks.length} · ${esc(u.title)}</div>`;
    }
    if (T.engine === 'config' && u.file) html += `<div class="file-chip">📄 ${esc(u.file)}</div>`;
    html += `<div class="prompt">${u.prompt}</div>`;
    html += engineDescription(q, u);
    html += `<div class="section-label">Hint</div>
      ${st.hints[idx] ? `<div class="callout hint">${u.hint}</div>` : '<button class="btn" id="btnHint">💡 Show hint</button>'}`;
    if (T.engine === 'sql') {
      html += `<div class="section-label">Tables in this dataset</div>
        <div class="muted">${esc(SCHEMAS[q.schema].description)} Open the <a href="#" id="lnkSchema">Schema &amp; Data</a> tab to see columns and sample rows.</div>
        <div class="cols" style="margin-top:6px">${tablesOf(q.schema).map((t) => `<code>${t}</code>`).join('')}</div>`;
    }
    $('#tab-desc').innerHTML = html;
    const hb = $('#btnHint');
    if (hb) hb.onclick = () => { st.hints[idx] = true; save(); renderQuestion(); };
    const ls = $('#lnkSchema');
    if (ls) ls.onclick = (e) => { e.preventDefault(); showLeftTab('schema'); };
    $$('#tab-desc .step').forEach((b) => b.onclick = () => selectTask(Number(b.dataset.task)));

    renderSolutionTab();
    if (T.engine === 'sql') renderSchemaTab();
    if (T.engine === 'quiz') renderQuiz();
    renderTimer();
  }

  function engineDescription(q, u) {
    if (T.engine === 'sql') {
      if (u.check) {
        return `<div class="section-label">How this is graded</div>
          <p class="muted small">Write the statements that make the change. They run on a <b>fresh copy</b> of the data, then this is compared against the reference answer — <b>${esc(u.checkLabel || 'the resulting data')}</b></p>
          <p class="muted small"><b>Run</b> shows your resulting state; the 🧪 Test Lab keeps your changes so you can experiment. Row order is ignored.</p>`;
      }
      return `<div class="section-label">Expected columns (in this order)</div>
        <div class="cols">${u.columns.map((c) => `<code>${esc(c)}</code>`).join('')}</div>
        <p class="muted small">Column names are not graded, only values${u.ordered ? ' <b>and row order</b>' : ' (row order is ignored)'}. Numbers are compared to 2 decimal places.</p>`;
    }
    if (T.engine === 'python') {
      const ex = pyTests(u).slice(0, 3);
      const sig = u.sig ? `<div class="section-label">Signature</div><pre class="snippet">${esc(u.sig)}</pre>` : '';
      return sig + `<div class="section-label">Examples</div>
        <div class="examples">${ex.map(([e, x]) => `<div class="example"><code>${esc(e)}</code> <span class="arrow">→</span> <code>${esc(x)}</code></div>`).join('')}</div>
        <p class="muted small"><b>Run</b> checks these examples; <b>Submit</b> runs all ${pyTests(u).length} tests. Return values (don't print them). ${u.unordered ? 'List order is ignored.' : ''} Floats are compared to 6 decimals.</p>`;
    }
    if (T.engine === 'config') {
      return `<div class="section-label">Acceptance criteria (${u.checks.length})</div>
        <ul class="criteria">${u.checks.map((c) => `<li>${esc(c.d)}</li>`).join('')}</ul>
        <p class="muted small">Graded like a strict code review: each criterion is checked against your file (full-line comments are ignored). Nothing is executed. <b>Check</b> shows progress; <b>Submit</b> records it.</p>`;
    }
    const multi = u.answer.length > 1;
    const notesHint = (window.STUDY_NOTES || {})[T.key] ? ` · <a href="#" class="js-open-notes">📖 study notes</a>` : '';
    return diagramSection(q, u) + `<p class="muted small">${multi ? '☑ <b>Select all that apply</b>, then Submit.' : '◉ <b>Choose one answer</b>, then Submit.'} Options are on the ${settings.swapped ? 'left' : 'right'}. Keys <kbd>1</kbd>–<kbd>${u.options.length}</kbd> toggle options.${notesHint}</p>`;
  }

  function diagramSection(q, u) {
    if (!u.diagram) return '';
    if (u.diagram.after && !solutionUnlocked(q)) return `<div class="section-label">🗺️ Architecture</div><div class="diagram-locked">A diagram of how the components connect appears here after you answer.</div>`;
    return `<div class="section-label">🗺️ Architecture${u.diagram.after ? ' — how it works' : ''}</div>${Diagram.render(u.diagram)}`;
  }

  function solutionUnlocked(q) {
    const st = qstate(q.id), idx = taskIdx(q);
    if (st.sols[idx]) return true;
    if (isProj(q)) return !!st.done[idx];
    if (T.engine === 'quiz') return st.status === 'solved' || (st.attempts - (st.status === 'solved' ? 1 : 0)) >= 2;
    return st.status === 'solved';
  }

  function renderSolutionTab() {
    const q = current, st = qstate(q.id), u = unit(q), idx = taskIdx(q);
    const el = $('#tab-solution');
    const label = isProj(q) ? `task ${idx + 1}` : 'this question';
    if (!solutionUnlocked(q)) {
      el.innerHTML = `<div class="callout">Try ${label} first — struggling a bit is how it sticks.
        <br><span class="muted">${T.engine === 'quiz' ? 'The answer unlocks automatically after 2 wrong attempts.' : 'Tip: read the hint and make at least 2 attempts before peeking.'}</span></div>
        <p><button class="btn" id="btnReveal">👁 Reveal ${T.engine === 'quiz' ? 'answer' : 'solution'} for ${label}</button></p>`;
      $('#btnReveal').onclick = () => {
        if (!confirm(`Reveal the ${T.engine === 'quiz' ? 'answer' : 'reference solution'} for ${label}? It will be marked as "solution viewed".`)) return;
        st.sols[idx] = true; save(); renderSolutionTab(); renderList(); if (T.engine === 'quiz') renderQuiz();
      };
      return;
    }
    if (T.engine === 'quiz') {
      const order = quizOrder(u);
      const letters = u.answer.map((a) => LETTERS[order.indexOf(a)]).sort();
      el.innerHTML = `<div class="section-label" style="margin-top:0">Answer</div>
        <div class="callout ok-callout"><b>${letters.join(', ')}</b> — ${u.answer.map((a) => esc(stripTags(u.options[a]))).join(' · ')}</div>
        <div class="section-label">Why</div><div class="prompt">${u.explain}</div>${u.diagram ? '<div class="section-label">Architecture</div>' + Diagram.render(u.diagram) : ''}`;
      return;
    }
    el.innerHTML = `<div class="section-label" style="margin-top:0">Reference solution${isProj(q) ? ` — task ${idx + 1}` : ''}${u.file ? ` · ${esc(u.file)}` : ''}</div>
      <pre class="solution">${esc(u.solution)}</pre>
      <p class="muted">There is usually more than one correct answer. If yours ${T.engine === 'config' ? 'meets every criterion' : 'produces the same result'}, it's accepted.</p>
      <button class="btn" id="btnLoadSol">Copy into editor</button>`;
    $('#btnLoadSol').onclick = () => {
      const c = T.engine === 'sql' ? '/* reference solution */' : '# reference solution';
      cm.setValue(T.engine === 'config' ? u.solution : cm.getValue().replace(/\s*$/, '') + `\n\n${c}\n` + u.solution + '\n');
      cm.focus();
    };
  }
  const stripTags = (h) => String(h).replace(/<[^>]+>/g, '');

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
      el.innerHTML = `<p class="muted" style="margin-top:0">${esc(SCHEMAS[q.schema].description)} Click a table or column name to insert it into the editor.</p>` +
        tables.map((t) => `
        <details class="tbl-card" open>
          <summary><span class="tname" data-ins="${esc(t.name)}">${esc(t.name)}</span><span class="muted">${t.count} rows</span></summary>
          <div class="colslist">${t.cols.map((c) => `<span data-ins="${esc(c.name)}" class="${c.pk ? 'pk' : ''}">${esc(c.name)} <em>${esc(c.type || '')}${c.pk ? ' PK' : ''}</em></span>`).join('')}</div>
          ${renderGrid(t.sample, { scroll: true })}
          ${t.count > t.sample.values.length ? `<div class="muted" style="padding:5px 13px;font-size:12px">Showing ${t.sample.values.length} of ${t.count} rows — run <code>SELECT * FROM ${esc(t.name)};</code> to see all.</div>` : ''}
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
    ['result', 'expected', 'lab'].forEach((t) => $('#out-' + t).classList.toggle('hidden', t !== name));
    $('#verdict').classList.toggle('lab-hidden', name === 'lab');
    $('#editorPane').classList.toggle('lab-open', name === 'lab');
    cm.refresh();
    if (name === 'lab') { labCm.refresh(); if (T.engine === 'config') runLab(); }
  }

  /* ------------------------------------------------------------------ quiz panel */
  let quizSel = new Set();
  function renderQuiz(feedback) {
    const q = current, st = qstate(q.id), u = q;
    const order = quizOrder(u);
    const multi = u.answer.length > 1;
    const solved = st.status === 'solved';
    const reveal = solutionUnlocked(q);
    const panel = $('#quizPanel');
    panel.innerHTML = `
      <div class="quiz-head">${multi ? '☑ Select all that apply' : '◉ Choose one answer'}</div>
      <div class="quiz-q">${u.prompt}</div>
      <div class="options">${order.map((oi, di) => {
        const sel = quizSel.has(oi);
        const correct = u.answer.includes(oi);
        let cls = sel ? 'selected' : '';
        if (solved || reveal) cls += correct ? ' correct' : (sel ? ' wrong' : '');
        else if (feedback && sel) cls += feedback.pass ? ' correct' : ' tried';
        return `<button class="opt ${cls}" data-oi="${oi}" ${solved ? 'disabled' : ''}>
          <span class="letter">${(solved || reveal) && correct ? '✓' : multi ? (sel ? '☑' : '☐') : LETTERS[di]}</span><span class="otext">${multi ? `<b>${LETTERS[di]}.</b> ` : ''}${u.options[oi]}</span></button>`;
      }).join('')}</div>
      <div id="quizFeedback"></div>`;
    $$('#quizPanel .opt').forEach((b) => b.onclick = () => toggleOption(Number(b.dataset.oi)));
    const fb = $('#quizFeedback');
    if (solved) fb.innerHTML = `<div class="verdict ok"><span class="big">✅ Correct!</span></div><div class="explain">${u.explain}</div>
      <div class="row-right"><button class="btn primary" id="qNext">Next question →</button></div>`;
    else if (feedback && !feedback.pass) fb.innerHTML = `<div class="verdict bad"><span class="big">❌ Not quite</span><span>${esc(feedback.reason)}</span></div>` +
      (reveal ? `<div class="explain"><b>Answer:</b> ${u.answer.map((a) => LETTERS[order.indexOf(a)]).sort().join(', ')}<br>${u.explain}</div>` : '');
    else if (reveal) fb.innerHTML = `<div class="explain"><b>Answer:</b> ${u.answer.map((a) => LETTERS[order.indexOf(a)]).sort().join(', ')}<br>${u.explain}</div>`;
    const nx = $('#qNext');
    if (nx) nx.onclick = nextUnsolvedOrNext;
  }
  function toggleOption(oi) {
    const q = current;
    if (qstate(q.id).status === 'solved') return;
    if (q.answer.length > 1) { quizSel.has(oi) ? quizSel.delete(oi) : quizSel.add(oi); }
    else { quizSel = new Set([oi]); }
    renderQuiz();
  }

  /* ------------------------------------------------------------------ stats, list */
  function renderStats() {
    const items = T.items;
    const solved = items.filter((q) => qstate(q.id).status === 'solved');
    $('#progressFill').style.width = (solved.length / items.length * 100) + '%';
    $('#progressText').textContent = `${solved.length} / ${items.length}`;
    const chip = (cls, label, done, total) => `<span><span class="badge ${cls}" style="padding:0 7px">${label}</span> <b>${done}</b>/${total}</span>`;
    const parts = QUESTION_LEVELS.filter((l) => items.some((q) => q.difficulty === l)).map((l) =>
      chip(l, l, solved.filter((q) => q.difficulty === l).length, items.filter((q) => q.difficulty === l).length));
    const projects = items.filter(isProj);
    if (projects.length) parts.push(chip('Project', 'Projects', solved.filter(isProj).length, projects.length));
    $('#diffStats').innerHTML = parts.join('');
    $$('#trackTabs button').forEach((b) => {
      const t = TRACK[b.dataset.track];
      const st = stores[t.key];
      const n = t.items.filter((q) => st.q[q.id] && st.q[q.id].status === 'solved').length;
      b.querySelector('.cnt').textContent = `${n}/${t.items.length}`;
    });
  }

  function groupLabel(q) {
    if (!isProj(q)) return q.difficulty;
    return q.tool ? `${q.tool} · ${q.level}` : `Mini-projects · ${q.level}`;
  }
  function renderList() {
    const term = $('#qSearch').value.trim().toLowerCase();
    const fd = $('#fDiff').value, fs = $('#fStatus').value;
    const items = T.items.filter((q) => {
      const st = qstate(q.id);
      if (listMode === 'q' && isProj(q)) return false;
      if (listMode === 'p' && !isProj(q)) return false;
      if (fd && q.difficulty !== fd) return false;
      if (fs && st.status !== fs) return false;
      if (term && !(q.title.toLowerCase().includes(term) || q.tags.join(' ').toLowerCase().includes(term) || String(q.id) === term)) return false;
      return true;
    });
    let html = '', lastGroup = null;
    for (const q of items) {
      const group = groupLabel(q);
      if (group !== lastGroup) {
        lastGroup = group;
        const note = !isProj(q) && pace() > 0 ? ` · ~${Math.round(T.base[q.difficulty] * pace())} min each` : '';
        html += `<li class="group">${esc(group)}${note}</li>`;
      }
      const st = qstate(q.id);
      let icon = st.status === 'solved' ? '✅' : st.status === 'attempted' ? '◐' : '';
      if (isProj(q) && st.status !== 'solved' && doneCount(q)) icon = `${doneCount(q)}/${q.tasks.length}`;
      const viewed = Object.keys(st.sols).length ? ' <span title="Solution viewed">👁</span>' : '';
      const sub = isProj(q) ? `<div class="sub">${q.tasks.length} tasks · ${fmtMin(q.minutes * (pace() || 1))}${q.schema && SCHEMAS[q.schema] && T.engine === 'sql' ? ' · ' + esc(SCHEMAS[q.schema].title) : ''}</div>` : '';
      html += `<li class="item ${current && current.id === q.id ? 'current' : ''}" data-id="${q.id}">
        <span class="dot ${q.difficulty}"></span><span class="num">${q.id}</span>
        <span class="ttl">${esc(q.title)}${viewed}${sub}</span><span class="st">${icon}</span></li>`;
    }
    $('#qList').innerHTML = html || '<li class="group">Nothing matches.</li>';
    $$('#qList li.item').forEach((li) => li.onclick = () => { goTo(Number(li.dataset.id)); closeDrawer(); });
    $$('#modeSwitch button').forEach((b) => b.classList.toggle('active', b.dataset.mode === listMode));
  }

  /* ------------------------------------------------------------------ track switching */
  function applyTrackUI() {
    $$('#trackTabs button').forEach((b) => b.classList.toggle('active', b.dataset.track === T.key));
    document.body.dataset.engine = T.engine;
    $('#trackBlurb').textContent = T.blurb;
    const hasQ = T.items.some((q) => !isProj(q)), hasP = T.items.some(isProj);
    $('#modeSwitch').classList.toggle('hidden', !(hasQ && hasP));
    $('#btnProjects').classList.toggle('hidden', !(hasQ && hasP));
    if (!(hasQ && hasP)) listMode = 'all';
    // level filter options
    const levels = QUESTION_LEVELS.filter((l) => T.items.some((q) => q.difficulty === l));
    $('#fDiff').innerHTML = '<option value="">All levels</option>' + levels.map((l) => `<option>${l}</option>`).join('') + (hasP ? '<option value="Project">Mini-projects</option>' : '');
    // left tabs
    $('#leftTabs [data-tab="schema"]').classList.toggle('hidden', T.engine !== 'sql');
    $('#leftTabs [data-tab="solution"]').textContent = T.engine === 'quiz' ? 'Answer' : 'Solution';
    // right pane layout
    const quiz = T.engine === 'quiz';
    ['#editorWrap', '#gutterH', '#output', '#btnRun', '#btnResetCode'].forEach((s) => $(s).classList.toggle('hidden', quiz));
    $('#quizPanel').classList.toggle('hidden', !quiz);
    $('#btnRun').textContent = T.engine === 'config' ? '✔ Check' : T.engine === 'python' ? '▶ Run examples' : '▶ Run';
    cm.setOption('indentUnit', T.engine === 'python' ? 4 : 2);
    labCm.setOption('indentUnit', T.engine === 'python' ? 4 : 2);
    $('#labTabBtn').classList.toggle('hidden', quiz);
    $('#btnLab').classList.toggle('hidden', quiz);
    $('#labEditor').classList.toggle('hidden', T.engine === 'config');
    $('#btnLabReset').classList.toggle('hidden', T.engine !== 'sql');
    $('#btnLabCopy').classList.toggle('hidden', T.engine !== 'sql');
    $('#btnLabRun').textContent = T.engine === 'config' ? '▶ Simulate' : '▶ Run in lab';
    if (T.engine === 'python') pyRunner.ensure();
  }
  function switchTrack(key, id) {
    if (!TRACK[key]) return;
    if (current) { timerStop(); save(true); }
    T = TRACK[key];
    store = stores[T.key];
    localStorage.setItem('dojo.track', T.key);
    current = null;
    applyTrackUI();
    renderStats();
    goTo(id != null && T.byId.has(id) ? id : (T.byId.has(store.current) ? store.current : T.items[0].id));
    maybeNudgeNotes();
  }
  function maybeNudgeNotes() {
    if (T.engine !== 'quiz' || !(window.STUDY_NOTES || {})[T.key]) return;
    const nk = 'dojo.notes.nudged.' + T.key;
    try {
      if (localStorage.getItem(nk) || localStorage.getItem('dojo.notes.read.' + T.key)) return;
      if (T.items.some((q) => qstate(q.id).status === 'solved')) return;
      localStorage.setItem(nk, '1');
      setTimeout(() => toast(`📖 New to ${T.label}? The Study Notes button (top) covers the background first — it usually lifts your score.`, 6000), 500);
    } catch (_) { /* ignore */ }
  }

  /* ------------------------------------------------------------------ navigation */
  function resetOutput() {
    $('#verdict').classList.add('hidden');
    $('#expectedTabBtn').classList.add('hidden');
    const tips = {
      sql: 'Write a query and press <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to run it.<br>Press <b>Submit</b> when you think it\'s right.',
      python: 'Write your function, then <kbd>Ctrl</kbd>+<kbd>Enter</kbd> runs the examples.<br><b>Submit</b> runs every test. <span class="muted">(First run loads Python — a few seconds.)</span>',
      config: 'Write your file, then <kbd>Ctrl</kbd>+<kbd>Enter</kbd> checks it against the acceptance criteria.<br>Press <b>Submit</b> to record your result.',
    };
    $('#out-result').innerHTML = `<div class="placeholder">${tips[T.engine] || ''}</div>`;
    if (!(T.engine === 'python' && !pyRunner.ready && pyRunner.worker)) $('#outInfo').textContent = '';
    showOutTab('result');
  }
  function loadEditor() {
    if (T.engine === 'quiz') return;
    const u = unit(current);
    const code = savedCode(current);
    loadingEditor = true;
    cm.setOption('mode', editorMode(current, u));
    cm.setValue(code != null ? code : starter(current));
    cm.clearHistory();
    loadingEditor = false;
    cm.setCursor(cm.lineCount(), 0);
    loadLab();
  }
  function labStarter(q) {
    const u = unit(q);
    if (T.engine === 'sql') {
      const t = tablesOf(q.schema);
      return `-- 🧪 Test Lab: a live copy of the "${SCHEMAS[q.schema].title}" dataset.\n-- Try anything: SELECT, INSERT, UPDATE, DELETE, CREATE VIEW...\n-- Changes stay until you press "Reset data". Nothing here affects grading.\nSELECT * FROM ${t[0]} LIMIT 5;\n`;
    }
    if (T.engine === 'python') {
      const first = pyTests(u)[0];
      return `# 🧪 Test Lab: your code from the editor is loaded first, then this runs.\n# Try your own inputs. print() works, and the last line's value is shown.\n${first ? first[0] : ''}\n`;
    }
    return '';
  }
  function loadLab() {
    $('#labOut').innerHTML = '';
    $('#labInfo').textContent = '';
    const intro = {
      sql: `A live sandbox database with the <b>${esc(SCHEMAS[current.schema || 'company'] ? SCHEMAS[current.schema || 'company'].title : '')}</b> data. Run anything; changes persist between runs until you reset. Grading always uses fresh data.`,
      python: 'A scratch console: your editor code is loaded, then the snippet below runs. Call your functions with your own inputs to see how they behave.',
      config: `See what ${unit(current).lang === 'hcl' ? 'Terraform' : 'Docker'} would do with <b>${esc(unit(current).file || 'your file')}</b>: ${unit(current).lang === 'hcl' ? 'an execution plan and a dependency graph' : unit(current).lang === 'yaml' ? 'the startup sequence and a topology diagram' : unit(current).lang === 'dockerfile' ? 'the build log, the resulting image and its stages' : unit(current).lang === 'shell' ? 'what each command does and its typical output' : 'how the file is interpreted'}. Simulated — nothing is executed.`,
    }[T.engine];
    $('#labIntro').innerHTML = intro || '';
    if (T.engine === 'config' || T.engine === 'quiz') return;
    const saved = qstate(current.id).labs[taskIdx(current)];
    loadingLab = true;
    labCm.setOption('mode', T.engine === 'python' ? 'python' : 'text/x-sqlite');
    labCm.setValue(saved != null ? saved : labStarter(current));
    labCm.clearHistory();
    loadingLab = false;
  }

  let labBusy = false;
  async function runLab(reset) {
    if (labBusy || !current || T.engine === 'quiz') return;
    const q = current, u = unit(q);
    labBusy = true; $('#btnLabRun').disabled = true;
    const out = $('#labOut');
    try {
      if (T.engine === 'config') {
        out.innerHTML = Simulators.simulate(u, cm.getValue());
        $('#labInfo').textContent = 'simulated';
      } else if (T.engine === 'sql') {
        const r = await sqlRunner.lab(q.schema, reset ? '' : labCm.getValue(), !!reset);
        if (reset) { out.innerHTML = '<div class="placeholder">Data reset to the original dataset.</div>'; $('#labInfo').textContent = 'fresh data'; return; }
        if (!r.ok) { out.innerHTML = `<div class="error-box">${esc(r.error)}</div>${explainSqlError(r.error)}`; $('#labInfo').textContent = 'Error'; return; }
        const objs = (r.objects || []).map(([n, t]) => `<span class="tag">${t === 'view' ? '👁 ' : ''}${esc(n)}</span>`).join(' ');
        out.innerHTML = (r.sets.length ? r.sets.map((rs) => renderGrid(rs) + (rs.total > rs.values.length ? `<p class="muted small">Showing ${rs.values.length} of ${rs.total} rows.</p>` : '')).join('<div style="height:10px"></div>')
          : '<div class="placeholder">Done — no result set. Add a SELECT to look at the data.</div>') +
          `<p class="muted small">Objects in the lab database: ${objs}</p>`;
        $('#labInfo').textContent = `${r.changes} row${r.changes === 1 ? '' : 's'} changed · ${r.ms.toFixed(1)} ms`;
      } else {
        out.innerHTML = `<div class="placeholder">${pyRunner.ready ? 'Running…' : '⏳ Starting Python…'}</div>`;
        const r = await pyRunner.lab(cm.getValue(), labCm.getValue());
        let html = '';
        if (r.stdout) html += `<div class="section-label" style="margin-top:0">Printed output</div><pre class="stdout">${esc(r.stdout)}</pre>`;
        if (!r.ok) html += `<div class="section-label">${r.stage === 'code' ? 'Error in your editor code' : 'Error'}</div><div class="error-box">${esc(r.error)}</div>${explainPyError(r.error)}`;
        else if (r.value != null) html += `<div class="section-label" ${r.stdout ? '' : 'style="margin-top:0"'}>Value of the last line</div><pre class="lab-value">${esc(r.value)}</pre>`;
        else if (!r.stdout) html += '<div class="placeholder">Ran without output. End with an expression (e.g. a function call) to see its value.</div>';
        out.innerHTML = html;
        $('#labInfo').textContent = r.ok ? 'ok' : 'error';
      }
    } catch (e) {
      out.innerHTML = `<div class="error-box">${esc(e.message)}</div>`;
    } finally { labBusy = false; $('#btnLabRun').disabled = false; }
  }

  function goTo(id) {
    const q = T.byId.get(id);
    if (!q) return;
    timerStop();
    current = q;
    quizSel = new Set();
    store.current = id; save();
    const hash = `#${T.key}/${id}`;
    if (location.hash !== hash) history.replaceState(null, '', hash);
    timer.notified = qstate(id).elapsed >= budgetSec(q);
    loadEditor();
    resetOutput();
    showLeftTab('desc');
    renderQuestion();
    renderList();
    renderStats();
    document.title = `${q.title} — ${T.label} — Dev Dojo`;
    timerStart();
    if (T.engine !== 'quiz') setTimeout(() => cm.focus(), 0);
  }
  function selectTask(i) {
    const st = qstate(current.id);
    if (i === taskIdx(current)) return;
    st.task = i; save();
    loadEditor();
    resetOutput();
    renderQuestion();
    cm.focus();
  }
  function step(d) {
    const i = T.items.indexOf(current);
    goTo(T.items[(i + d + T.items.length) % T.items.length].id);
  }
  function nextUnsolvedOrNext() {
    const i = T.items.indexOf(current);
    const after = T.items.slice(i + 1).find((q) => qstate(q.id).status !== 'solved');
    goTo(after ? after.id : T.items[(i + 1) % T.items.length].id);
  }

  /* ------------------------------------------------------------------ run / submit */
  let busy = false;
  function setBusy(b) { busy = b; $('#btnRun').disabled = b; $('#btnSubmit').disabled = b; }
  const stripSqlComments = (s) => s.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim();

  async function runCode() {
    if (busy || !current || T.engine === 'quiz') return;
    const q = current, u = unit(q);
    const code = cm.getValue();
    setBusy(true);
    $('#verdict').classList.add('hidden');
    showOutTab('result');
    try {
      if (T.engine === 'sql') {
        const sel = cm.somethingSelected();
        let sql = (sel ? cm.getSelection() : code).trim();
        if (!stripSqlComments(sql)) return toast('Editor is empty — write a query first.');
        if (u.check && !sel) sql = sql + '\n;\n' + u.check;   // show the resulting state after your changes
        const [r] = await sqlRunner.run(q.schema, [sql]);
        showSqlResult(r, sel ? ' (selection)' : (u.check ? ' (resulting state)' : ''));
      } else if (T.engine === 'python') {
        $('#out-result').innerHTML = `<div class="placeholder">${pyRunner.ready ? 'Running…' : '⏳ Starting Python (first run only)…'}</div>`;
        const r = await pyRunner.run(code, pyTests(u).slice(0, 3), !!u.unordered, 3);
        showPyResult(r, 'examples');
      } else if (T.engine === 'config') {
        showConfigResult(ConfigChecker.runChecks(code, u.checks));
      }
    } catch (e) {
      $('#out-result').innerHTML = `<div class="error-box">${esc(e.message)}</div>`;
    } finally { setBusy(false); }
  }

  function showSqlResult(r, suffix = '') {
    if (!r.ok) {
      $('#out-result').innerHTML = `<div class="error-box">${esc(r.error)}</div>${explainSqlError(r.error)}`;
      $('#outInfo').textContent = 'Error';
      return;
    }
    $('#out-result').innerHTML = renderGrid(r) + (r.truncated ? '<p class="muted">Showing first 5000 rows.</p>' : '');
    $('#outInfo').textContent = r.columns.length
      ? `${r.values.length}${r.truncated ? '+' : ''} row${r.values.length === 1 ? '' : 's'} · ${r.ms.toFixed(1)} ms${suffix}`
      : `Done · ${r.ms.toFixed(1)} ms${suffix}`;
  }
  function explainSqlError(msg) {
    const tips = [
      [/no such column: (\S+)/i, (m) => `Column <code>${esc(m[1])}</code> doesn't exist in the tables you're querying. Check spelling in the Schema tab, and whether you need a JOIN or a table alias prefix.`],
      [/no such table: (\S+)/i, (m) => `Table <code>${esc(m[1])}</code> doesn't exist in this dataset. Available: ${tablesOf(current.schema).map((t) => `<code>${t}</code>`).join(' ')}.`],
      [/ambiguous column name: (\S+)/i, (m) => `<code>${esc(m[1])}</code> exists in more than one joined table. Prefix it with a table alias, e.g. <code>e.${esc(m[1])}</code>.`],
      [/near "(.+?)": syntax error/i, (m) => `Syntax problem just before <code>${esc(m[1])}</code>. Common causes: a missing comma between columns, an extra comma before FROM, a missing semicolon between statements, or clauses in the wrong order (WHERE → GROUP BY → HAVING → ORDER BY → LIMIT).`],
      [/misuse of aggregate/i, () => 'Aggregates like SUM/COUNT can\'t be used in WHERE. Filter groups with <code>HAVING</code> instead.'],
      [/misuse of window function/i, () => 'Window functions can\'t be used in WHERE / GROUP BY / HAVING. Compute them in a CTE or subquery, then filter the outer query.'],
      [/incomplete input/i, () => 'The statement ended unexpectedly — check for an unclosed parenthesis or quote.'],
      [/unrecognized token/i, () => 'Unrecognised token — often a stray quote. Text values use single quotes: <code>\'like this\'</code>.'],
      [/already exists/i, () => 'You\'re creating something twice. Each run starts from fresh data, so only create it once per submission.'],
    ];
    for (const [re, fn] of tips) { const m = msg.match(re); if (m) return `<div class="callout hint" style="margin-top:10px">💡 ${fn(m)}</div>`; }
    return '';
  }
  function explainPyError(tb) {
    const tips = [
      [/IndentationError/, 'Python uses indentation to define blocks. Make sure the body of each <code>def</code>/<code>if</code>/<code>for</code> is indented by 4 spaces, consistently.'],
      [/NameError: name '(\w+)' is not defined/, (m) => `<code>${esc(m[1])}</code> isn't defined. Check spelling, and make sure your function/class is named exactly as the question asks.`],
      [/SyntaxError/, 'Syntax error — look for a missing colon after <code>def</code>/<code>if</code>/<code>for</code>, unbalanced brackets, or a stray quote.'],
      [/TypeError: .*NoneType/, 'Something is <code>None</code> — did your function forget to <code>return</code> a value?'],
      [/RecursionError/, 'Infinite recursion — check your base case.'],
      [/ModuleNotFoundError/, 'Only the Python standard library is available here.'],
    ];
    for (const [re, fn] of tips) { const m = tb.match(re); if (m) return `<div class="callout hint" style="margin-top:10px">💡 ${typeof fn === 'function' ? fn(m) : fn}</div>`; }
    return '';
  }
  function showPyResult(r, kind) {
    let html = '';
    if (r.stdout) html += `<div class="section-label" style="margin-top:0">Printed output</div><pre class="stdout">${esc(r.stdout)}</pre>`;
    if (!r.ok) {
      html += `<div class="section-label" ${r.stdout ? '' : 'style="margin-top:0"'}>Error</div><div class="error-box">${esc(r.error)}</div>${explainPyError(r.error)}`;
      $('#outInfo').textContent = 'Error';
    } else {
      const passed = r.tests.filter((t) => t.passed).length;
      const allNone = r.tests.length && r.tests.every((t) => t.got === 'None');
      html += `<div class="section-label" ${r.stdout ? '' : 'style="margin-top:0"'}>${kind === 'examples' ? 'Examples' : 'Tests'} — ${passed}/${r.tests.length} passed</div>
        <table class="grid tests"><thead><tr><th></th><th>Call</th><th>Expected</th><th>Got</th></tr></thead><tbody>` +
        r.tests.map((t) => `<tr class="${t.passed ? 'pass' : 'fail'}"><td>${t.passed ? '✅' : '❌'}</td><td><code>${esc(t.expr.length > 140 ? t.expr.slice(0, 137) + '…' : t.expr)}</code></td>
          <td><code>${esc(t.expected == null ? '—' : t.expected)}</code></td><td>${t.error ? `<pre class="cell-err">${esc(t.error)}</pre>` : `<code>${esc(t.got)}</code>`}</td></tr>`).join('') +
        '</tbody></table>' + (allNone ? '<div class="callout hint" style="margin-top:10px">💡 Every call returned <code>None</code> — did you <code>print</code> instead of <code>return</code>, or forget the return statement?</div>' : '');
      $('#outInfo').textContent = `${passed}/${r.tests.length} ${kind === 'examples' ? 'examples' : 'tests'} passed`;
    }
    $('#out-result').innerHTML = html;
  }
  function showConfigResult(results) {
    const passed = results.filter((r) => r.passed).length;
    $('#out-result').innerHTML = `<div class="section-label" style="margin-top:0">Acceptance criteria — ${passed}/${results.length} met</div>
      <ul class="checklist">${results.map((r) => `<li class="${r.passed ? 'pass' : 'fail'}"><span>${r.passed ? '✅' : '❌'}</span> ${esc(r.d)}${r.not && !r.passed ? ' <span class="muted">(found something that must not be there)</span>' : ''}</li>`).join('')}</ul>`;
    $('#outInfo').textContent = `${passed}/${results.length} criteria met`;
  }

  async function submit() {
    if (busy || !current) return;
    const q = current, st = qstate(q.id), idx = taskIdx(q), u = unit(q);
    let verdict;
    if (T.engine === 'quiz') {
      if (st.status === 'solved') return toast('Already solved. Use ↺ Reset to try it again.');
      if (!quizSel.size) return toast('Pick an answer first.');
      const want = new Set(u.answer);
      const pass = quizSel.size === want.size && [...quizSel].every((x) => want.has(x));
      const missing = [...want].filter((x) => !quizSel.has(x)).length, extra = [...quizSel].filter((x) => !want.has(x)).length;
      verdict = { pass, reason: u.answer.length > 1 ? (extra && missing ? 'Some choices are wrong and some correct ones are missing.' : extra ? 'You included at least one wrong option.' : `You missed ${missing} correct option${missing > 1 ? 's' : ''}.`) : 'That\'s not the best answer. Read the hint and try again.' };
      recordResult(q, st, idx, verdict);
      renderQuiz(verdict);
      return;
    }
    const code = cm.getValue();
    if (!code.trim()) return toast('Editor is empty.');
    setBusy(true);
    try {
      if (T.engine === 'sql') {
        if (!stripSqlComments(code)) return toast('Editor is empty — write your SQL first.');
        const SEP = '\n;\n';
        const pair = u.check ? [code + SEP + u.check, u.solution + SEP + u.check] : [code, u.solution];
        const [mine, expected] = await sqlRunner.run(q.schema, pair);
        showOutTab('result');
        showSqlResult(mine);
        if (current !== q || taskIdx(q) !== idx) return;
        lastExpected = expected;
        if (!mine.ok) verdict = { pass: false, reason: u.check ? 'Your statements raised an error (see below).' : 'Your query has an error (see below).' };
        else if (!mine.columns.length) verdict = { pass: false, reason: u.check ? 'The check came back empty — did your changes run? Make sure you created the right table / rows.' : 'Your last statement did not return any rows. The final statement must be a SELECT.' };
        else verdict = Grader.compare(expected, mine, u.ordered);
        verdict.expected = true;
      } else if (T.engine === 'python') {
        $('#out-result').innerHTML = `<div class="placeholder">${pyRunner.ready ? 'Running all tests…' : '⏳ Starting Python (first run only)…'}</div>`;
        const r = await pyRunner.run(code, pyTests(u), !!u.unordered);
        if (current !== q || taskIdx(q) !== idx) return;
        showPyResult(r, 'tests');
        const failed = r.ok ? r.tests.filter((t) => !t.passed).length : -1;
        verdict = failed === 0 ? { pass: true } : { pass: false, reason: failed < 0 ? 'Your code raised an error before the tests could run (see below).' : `${failed} of ${r.tests.length} tests failed — see the table below.` };
      } else {
        const res = ConfigChecker.runChecks(code, u.checks);
        showConfigResult(res);
        const failed = res.filter((r) => !r.passed).length;
        verdict = failed === 0 ? { pass: true } : { pass: false, reason: `${failed} of ${res.length} acceptance criteria not met yet.` };
      }
      recordResult(q, st, idx, verdict);
    } catch (e) {
      $('#out-result').innerHTML = `<div class="error-box">${esc(e.message)}</div>`;
    } finally { setBusy(false); }
  }
  let lastExpected = null;

  function recordResult(q, st, idx, verdict) {
    st.attempts++;
    if (verdict.pass) {
      const wasSolved = st.status === 'solved';
      if (isProj(q)) st.done[idx] = true;
      const complete = !isProj(q) || q.tasks.every((_, i) => st.done[i]);
      if (complete && !wasSolved) { timerTick(); st.solvedIn = Math.round(st.elapsed); st.status = 'solved'; st.solvedAt = new Date().toISOString(); timerStop(); }
      else if (!complete && st.status === 'todo') st.status = 'attempted';
      if (T.engine !== 'quiz') {
        if (complete) {
          const target = budgetSec(q);
          const paceMsg = pace() > 0
            ? (st.solvedIn <= target ? `in ${fmt(st.solvedIn)} — under the ${fmt(target)} target 🎯` : `in ${fmt(st.solvedIn)} (target ${fmt(target)}) — speed comes with reps`)
            : `in ${fmt(st.solvedIn)}`;
          showVerdict('ok', isProj(q) ? 'Project complete! 🎉' : 'Accepted!', `${wasSolved ? 'Solved again — originally' : (isProj(q) ? 'All tasks done' : 'Solved')} ${paceMsg}.`, 'next');
        } else {
          showVerdict('ok', `Task ${idx + 1} passed!`, `${doneCount(q)} of ${q.tasks.length} tasks done. The project timer keeps running.`, 'task');
        }
      }
    } else {
      if (st.status !== 'solved') st.status = 'attempted';
      if (T.engine !== 'quiz') showVerdict('bad', 'Not quite', verdict.reason, verdict.expected ? 'expected' : null);
    }
    save(true);
    renderQuestion(); renderList(); renderStats();
  }

  function showVerdict(kind, title, msg, action) {
    const v = $('#verdict');
    v.className = 'verdict ' + kind;
    let btn = '';
    if (action === 'next') btn = '<button class="btn primary" id="vAct">Next →</button>';
    else if (action === 'task') btn = '<button class="btn primary" id="vAct">Next task →</button>';
    else if (action === 'expected') btn = '<button class="btn" id="vExpected">Compare with expected output</button>';
    v.innerHTML = `<span class="big">${kind === 'ok' ? '✅' : '❌'} ${esc(title)}</span><span>${esc(msg)}</span><span class="spacer"></span>${btn}`;
    if (action === 'next') $('#vAct').onclick = nextUnsolvedOrNext;
    else if (action === 'task') $('#vAct').onclick = () => {
      const st = qstate(current.id), i = taskIdx(current);
      const order = current.tasks.map((_, k) => (i + 1 + k) % current.tasks.length);
      const nxt = order.find((k) => !st.done[k]);
      selectTask(nxt != null ? nxt : (i + 1) % current.tasks.length);
    };
    else if (action === 'expected') $('#vExpected').onclick = () => {
      $('#out-expected').innerHTML = `<p class="muted" style="margin-top:0">This is what the correct query returns${unit(current).ordered ? ' (order matters)' : ''}. Work out what your query does differently.</p>` + renderGrid(lastExpected);
      $('#expectedTabBtn').classList.remove('hidden');
      showOutTab('expected');
    };
  }

  /* ------------------------------------------------------------------ reset */
  function resetScopes() {
    const out = [['current', 'Only the current ' + (isProj(current) ? 'project' : 'question')], ['all', `Everything in ${T.label} (${T.items.length} items)`]];
    const qs = T.items.filter((q) => !isProj(q)), ps = T.items.filter(isProj);
    if (qs.length && ps.length) { out.push(['questions', `All ${qs.length} questions`]); out.push(['projects', `All ${ps.length} mini-projects`]); }
    QUESTION_LEVELS.forEach((l) => { const n = qs.filter((q) => q.difficulty === l).length; if (n) out.push([l, `${l} questions only (${n})`]); });
    return out;
  }
  function resetTargets(scope) {
    switch (scope) {
      case 'current': return [current];
      case 'all': return T.items;
      case 'questions': return T.items.filter((q) => !isProj(q));
      case 'projects': return T.items.filter(isProj);
      default: return T.items.filter((q) => !isProj(q) && q.difficulty === scope);
    }
  }
  function updateResetPreview() {
    const targets = resetTargets($('#rScope').value);
    const solved = targets.filter((q) => qstate(q.id).status === 'solved').length;
    const touched = targets.filter((q) => qstate(q.id).status !== 'todo').length;
    $('#rPreview').innerHTML = `This resets <b>${targets.length}</b> item${targets.length === 1 ? '' : 's'} in <b>${esc(T.label)}</b>: ` +
      `<b>${solved}</b> solved and <b>${touched - solved}</b> in progress go back to "not started". ` +
      `Timers, attempts, hints and revealed solutions are cleared${T.engine === 'quiz' ? '' : ($('#rCode').checked ? ', and your saved code is wiped' : '; your saved code is kept')}. Other tracks are not affected.`;
  }
  function doReset() {
    const targets = resetTargets($('#rScope').value);
    const keepCode = !$('#rCode').checked;
    timerStop();
    for (const q of targets) {
      const old = store.q[q.id];
      delete store.q[q.id];
      if (keepCode && old) { const st = qstate(q.id); st.code = old.code; st.codes = old.codes || {}; }
    }
    save(true);
    shuffleTrack(T);   // re-shuffle questions (within their difficulty tier) on every reset
    $('#modalReset').classList.add('hidden');
    renderStats();
    goTo(current.id);
    toast(`↺ Reset ${targets.length} item${targets.length === 1 ? '' : 's'} and reshuffled. Fresh start!`);
  }

  /* ------------------------------------------------------------------ UI wiring */
  let toastTimer;
  function toast(msg, ms = 2600) {
    const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
  }
  function openDrawer(mode) {
    if (mode) { listMode = mode; $('#fDiff').value = ''; }
    renderList(); $('#drawer').classList.add('open'); $('#scrim').classList.remove('hidden'); $('#qSearch').focus();
  }
  function closeDrawer() { $('#drawer').classList.remove('open'); $('#scrim').classList.add('hidden'); }
  const openModal = (id) => $(id).classList.remove('hidden');
  $$('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) m.classList.add('hidden'); }));

  $('#trackTabs').innerHTML = TRACKS.map((t) => `<button data-track="${t.key}" title="${esc(t.blurb)}"><span class="ti">${t.icon}</span><span class="tl">${esc(t.label)}</span><span class="cnt"></span></button>`).join('');
  $$('#trackTabs button').forEach((b) => b.onclick = () => { if (b.dataset.track !== T.key) switchTrack(b.dataset.track); });

  $('#btnRun').onclick = runCode;
  $('#btnLabRun').onclick = () => runLab();
  $('#btnLabReset').onclick = () => runLab(true);
  $('#btnLabCopy').onclick = () => { labCm.setValue(cm.getValue()); labCm.focus(); };
  $('#btnLab').onclick = () => { showOutTab('lab'); if (T.engine !== 'config') labCm.focus(); };
  $('#btnSubmit').onclick = submit;
  $('#btnPrev').onclick = () => step(-1);
  $('#btnNext').onclick = () => step(1);
  $('#btnRandom').onclick = () => {
    const pool = T.items.filter((q) => qstate(q.id).status !== 'solved' && q.id !== current.id && isProj(q) === isProj(current));
    if (!pool.length) return toast('Everything here is solved. 🏆');
    goTo(pool[Math.floor(Math.random() * pool.length)].id);
  };
  $('#btnResetCode').onclick = () => { if (confirm('Clear the editor and go back to the starter template?')) { cm.setValue(starter(current)); cm.focus(); } };
  $('#btnTimerPause').onclick = () => (timer.running ? timerStop() : timerStart());
  $('#btnTimerAdd').onclick = () => { const st = qstate(current.id); st.extra += 300; timer.notified = st.elapsed >= budgetSec(current); save(); renderQuestion(); toast('+5 minutes added'); };
  $('#btnTimerReset').onclick = () => {
    const st = qstate(current.id);
    if (st.status === 'solved') return toast('Already solved. Use ↺ Reset → "Only the current question" to try it again.');
    st.elapsed = 0; st.extra = 0; timer.notified = false; save(); timerStop(); timerStart(); renderQuestion();
  };
  $$('#leftTabs button').forEach((b) => b.onclick = () => showLeftTab(b.dataset.tab));
  $$('#outTabs button').forEach((b) => b.onclick = () => showOutTab(b.dataset.tab));
  $$('#modeSwitch button').forEach((b) => b.onclick = () => { listMode = b.dataset.mode; renderList(); });
  $('#btnDrawer').onclick = () => openDrawer();
  $('#btnProjects').onclick = () => openDrawer('p');
  $('#btnDrawerClose').onclick = closeDrawer;
  $('#scrim').onclick = closeDrawer;
  ['#qSearch', '#fDiff', '#fStatus'].forEach((s) => $(s).addEventListener('input', renderList));
  /* ------------------------------------------------ cheat sheet (all tracks, tabbed) */
  const CHEAT_TITLES = { sql: 'SQL cheat sheet (SQLite dialect)', python: 'Python cheat sheet', devops: 'Docker & Terraform cheat sheet', security: 'Service auth & TLS glossary', ai: 'AI, ML & architecture glossary' };
  let cheatTrack = 'sql';
  function renderCheat() {
    const CS = window.CHEATSHEETS || {};
    $('#cheatTitle').textContent = CHEAT_TITLES[cheatTrack] || 'Cheat sheet';
    $('#cheatTracks').innerHTML = TRACKS.filter((t) => CS[t.key]).map((t) =>
      `<button class="ntrack ${t.key === cheatTrack ? 'active' : ''}" data-ct="${t.key}">${t.icon} ${esc(t.label)}</button>`).join('');
    $('#cheatBody').innerHTML = CS[cheatTrack] || '';
    $$('#cheatTracks .ntrack').forEach((b) => b.onclick = () => { cheatTrack = b.dataset.ct; renderCheat(); $('#cheatBody').scrollTop = 0; });
  }
  function openCheat() { cheatTrack = (window.CHEATSHEETS || {})[T.key] ? T.key : 'sql'; renderCheat(); openModal('#modalCheat'); }
  $('#btnCheat').onclick = openCheat;

  /* ------------------------------------------------ interview playlists (tabbed) */
  let interviewPl = 'faangSql';
  function renderInterview(key) {
    const PL = window.PLAYLISTS || {};
    const keys = Object.keys(PL); if (!keys.length) return;
    if (key && PL[key]) interviewPl = key;
    if (!PL[interviewPl]) interviewPl = keys[0];
    const pl = PL[interviewPl];
    const T2 = TRACK[pl.track], pstore = stores[pl.track];
    const pstate = (id) => (pstore.q[id] || {});
    const items = pl.ids.map((id) => T2.byId.get(id)).filter(Boolean);
    const total = items.length, solved = items.filter((q) => pstate(q.id).status === 'solved').length;
    const pct = total ? Math.round((solved / total) * 100) : 0;
    let html = `<div class="notes-tracks">${keys.map((k) =>
      `<button class="ntrack ${k === interviewPl ? 'active' : ''}" data-pl="${k}">${TRACK[PL[k].track] ? TRACK[PL[k].track].icon : ''} ${esc(PL[k].title.replace(/ Pack.*$| Interview Pack$/, ''))}</button>`).join('')}</div>
      <div class="pl-head">
      <p class="pl-blurb">${esc(pl.blurb)}</p>
      <div class="pl-prog"><div class="pl-prog-bar" style="width:${pct}%"></div></div>
      <div class="pl-count"><b>${solved} / ${total}</b> solved · ${pct}%</div></div>`;
    QUESTION_LEVELS.forEach((lvl) => {
      const group = items.filter((q) => q.difficulty === lvl);
      if (!group.length) return;
      const gsolved = group.filter((q) => pstate(q.id).status === 'solved').length;
      html += `<div class="pl-group"><span class="dot ${lvl}"></span>${lvl} <span class="pl-gcount">${gsolved}/${group.length}</span></div>`;
      group.forEach((q) => {
        const s = pstate(q.id), icon = s.status === 'solved' ? '✅' : s.status === 'attempted' ? '◐' : '';
        html += `<button class="pl-item${s.status === 'solved' ? ' done' : ''}" data-id="${q.id}">
          <span class="pl-num">#${q.id}</span>
          <span class="pl-ttl">${esc(q.title)}<span class="pl-tags">${(q.tags || []).slice(0, 3).map((t) => esc(t)).join(' · ')}</span></span>
          <span class="pl-st">${icon}</span></button>`;
      });
    });
    $('#interviewBody').innerHTML = html;
    $$('#interviewBody .ntrack').forEach((b) => b.onclick = () => { renderInterview(b.dataset.pl); $('#interviewBody').scrollTop = 0; });
    $$('#interviewBody .pl-item').forEach((b) => b.onclick = () => { $('#modalInterview').classList.add('hidden'); switchTrack(pl.track, Number(b.dataset.id)); });
  }
  $('#btnInterview').onclick = () => { renderInterview(); openModal('#modalInterview'); };

  /* ---- Study Notes ---- */
  let notesTrack = null;
  function openNotes(key) { notesTrack = key || T.key; renderNotes(); openModal('#modalNotes'); try { localStorage.setItem('dojo.notes.read.' + notesTrack, '1'); } catch (_) { /* ignore */ } }
  function renderNotes() {
    const NOTES = window.STUDY_NOTES || {};
    const data = NOTES[notesTrack];
    $('#notesTracks').innerHTML = TRACKS.filter((t) => NOTES[t.key]).map((t) =>
      `<button class="ntrack ${t.key === notesTrack ? 'active' : ''}" data-nt="${t.key}">${t.icon} ${esc(t.label)}${t.engine === 'quiz' ? ' <span class="q-flag">quiz</span>' : ''}</button>`).join('');
    $$('#notesTracks .ntrack').forEach((b) => b.onclick = () => { notesTrack = b.dataset.nt; renderNotes(); $('#notesContent').scrollTop = 0; try { localStorage.setItem('dojo.notes.read.' + notesTrack, '1'); } catch (_) { /* ignore */ } });
    if (!data) { $('#notesContent').innerHTML = '<div class="placeholder">No notes for this track yet.</div>'; $('#notesToc').innerHTML = ''; $('#notesReadTime').textContent = ''; return; }
    const words = data.topics.reduce((a, t) => a + t.body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length, 0);
    $('#notesReadTime').textContent = `· ${TRACK[notesTrack].label} · ~${Math.max(1, Math.round(words / 200))} min read`;
    $('#notesToc').innerHTML = `<div class="toc-label">On this page</div>` + data.topics.map((t) => `<a href="#" data-goto="note-${t.id}">${esc(t.title)}</a>`).join('');
    $('#notesContent').innerHTML = `<div class="notes-intro">${data.intro}</div>` +
      data.topics.map((t) => `<section class="note-topic" id="note-${t.id}"><h3>${esc(t.title)}</h3>${t.body}</section>`).join('');
    $$('#notesToc a').forEach((a) => a.onclick = (e) => {
      e.preventDefault();
      const el = document.getElementById(a.dataset.goto);
      if (el) $('#notesContent').scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' });
      $$('#notesToc a').forEach((x) => x.classList.remove('active')); a.classList.add('active');
    });
    const isQuiz = TRACK[notesTrack].engine === 'quiz';
    $('#notesFootHint').innerHTML = isQuiz ? '💡 Reading these first typically improves your quiz score — but you can jump straight in.' : '💡 Use the 🧪 Test Lab to experiment freely while you work.';
    $('#btnNotesStart').textContent = notesTrack === T.key ? 'Start the questions →' : `Go to ${TRACK[notesTrack].label} →`;
  }
  $('#btnNotes').onclick = () => openNotes();
  // Hooks for Game Mode's end-of-run review (jump into Practice / Study Notes)
  window.DojoOpenNotes = (key) => { if (key && TRACK[key] && key !== T.key) switchTrack(key); openNotes(key && TRACK[key] ? key : T.key); };
  window.DojoPractice = (key, id) => { if (TRACK[key]) { location.hash = `#${key}/${id}`; if (key === T.key && Number(id) !== (current && current.id)) goTo(Number(id)); } };
  $('#btnNotesStart').onclick = () => { $('#modalNotes').classList.add('hidden'); if (notesTrack && notesTrack !== T.key) switchTrack(notesTrack); };
  document.addEventListener('click', (e) => { const n = e.target.closest('.js-open-notes'); if (n) { e.preventDefault(); openNotes(); } });
  $('#btnReset').onclick = () => {
    $('#rScope').innerHTML = resetScopes().map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('');
    $('#rCodeRow').classList.toggle('hidden', T.engine === 'quiz');
    updateResetPreview(); openModal('#modalReset');
  };
  $('#rScope').onchange = updateResetPreview;
  $('#rCode').onchange = updateResetPreview;
  $('#btnDoReset').onclick = () => {
    const scope = $('#rScope').value;
    if (scope !== 'current' && !confirm('Reset progress for: ' + $('#rScope').selectedOptions[0].textContent + '? This cannot be undone.')) return;
    doReset();
  };

  /* settings */
  function applySettings() {
    $('#split').classList.toggle('swapped', !!settings.swapped);
    document.documentElement.style.setProperty('--left-w', settings.leftW + '%');
    document.documentElement.style.setProperty('--editor-h', settings.editorH + '%');
    document.querySelector('.CodeMirror').style.fontSize = settings.font + 'px';
    cm.refresh();
  }
  function paceTable() {
    const p = Number($('#sPace').value);
    $('#paceTable').textContent = p ? `Coding questions: ${QUESTION_LEVELS.map((l) => `${l} ${Math.round(CODE_MIN[l] * p)} min`).join(' · ')}. Quiz questions: ${Math.round(QUIZ_MIN.Easy * p)}–${Math.round(QUIZ_MIN.Extreme * p)} min. Mini-projects: ${fmtMin(45 * p)}–${fmtMin(120 * p)}. The timer is soft: when it runs out it just switches to overtime.`
      : 'The timer is hidden. Solve times are still recorded.';
  }
  $('#btnSettings').onclick = () => {
    $('#sPace').value = String(settings.pace);
    $('#sAutoPause').checked = !!settings.autoPause;
    $('#sFont').value = settings.font; $('#sFontVal').textContent = settings.font;
    paceTable(); openModal('#modalSettings');
  };
  $('#sPace').onchange = () => { settings.pace = Number($('#sPace').value); paceTable(); saveSettings(); renderQuestion(); renderList(); timer.notified = qstate(current.id).elapsed >= budgetSec(current); };
  $('#sAutoPause').onchange = () => { settings.autoPause = $('#sAutoPause').checked; saveSettings(); };
  $('#sFont').oninput = () => { settings.font = Number($('#sFont').value); $('#sFontVal').textContent = settings.font; applySettings(); saveSettings(); };
  $('#btnSwap').onclick = () => { settings.swapped = !settings.swapped; applySettings(); saveSettings(); if (T.engine === 'quiz') renderQuestion(); };
  $('#btnExport').onclick = () => {
    const data = { version: 2, settings, tracks: Object.fromEntries(TRACKS.map((t) => [t.key, stores[t.key]])) };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `dev-dojo-progress-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#fileImport').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      timerStop();
      if (data && data.tracks) {
        for (const t of TRACKS) if (data.tracks[t.key] && data.tracks[t.key].q) { stores[t.key] = data.tracks[t.key]; localStorage.setItem(t.storeKey, JSON.stringify(stores[t.key])); }
        if (data.settings) { settings = { ...defaultSettings, ...data.settings }; saveSettings(); }
      } else if (data && data.q) {             // v1 export (SQL only)
        stores.sql = { q: data.q, current: data.current || 1 }; localStorage.setItem(TRACK.sql.storeKey, JSON.stringify(stores.sql));
        if (data.settings) { settings = { ...defaultSettings, ...data.settings }; saveSettings(); }
      } else throw new Error('Not a SQL Dojo progress file');
      store = stores[T.key]; current = null;
      applySettings(); switchTrack(T.key); toast('Progress imported');
    } catch (err) { alert('Import failed: ' + err.message); }
    e.target.value = '';
  };

  /* resizable panes */
  function dragger(gutter, onMove) {
    gutter.addEventListener('mousedown', (e) => {
      e.preventDefault(); gutter.classList.add('dragging'); document.body.style.userSelect = 'none';
      const move = (ev) => onMove(ev);
      const up = () => { gutter.classList.remove('dragging'); document.body.style.userSelect = '';
        window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); cm.refresh(); saveSettings(); };
      window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
    });
  }
  dragger($('#gutterV'), (e) => {
    const r = $('#split').getBoundingClientRect();
    let pct = ((e.clientX - r.left) / r.width) * 100;
    if (settings.swapped) pct = 100 - pct;
    settings.leftW = Math.min(70, Math.max(22, pct)); applySettings();
  });
  dragger($('#gutterH'), (e) => {
    const pane = $('#editorPane').getBoundingClientRect();
    const top = $('#editorWrap').getBoundingClientRect().top;
    const pct = ((e.clientY - top) / (pane.bottom - top)) * 100;
    settings.editorH = Math.min(85, Math.max(15, pct)); applySettings();
  });

  /* global keys */
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || cm.hasFocus();
    if (e.key === 'Escape') { closeDrawer(); $$('.modal').forEach((m) => m.classList.add('hidden')); }
    if (mod && e.key === 'Enter' && !cm.hasFocus()) { e.preventDefault(); e.shiftKey || T.engine === 'quiz' ? submit() : runCode(); }
    if (e.altKey && (e.key === 'l' || e.key === 'L')) { e.preventDefault(); $('#drawer').classList.contains('open') ? closeDrawer() : openDrawer(); }
    if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (T.engine === 'quiz' && !typing && !mod && !e.altKey && /^[1-8]$/.test(e.key)) {
      const order = quizOrder(current); const di = Number(e.key) - 1;
      if (di < order.length) toggleOption(order[di]);
    }
    if (T.engine === 'quiz' && !typing && e.key === 'Enter' && !mod) { e.preventDefault(); submit(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (!settings.autoPause || !current) return;
    if (document.hidden) { if (timer.running) { timerStop(); timer.autoPaused = true; } }
    else if (timer.autoPaused) { timer.autoPaused = false; timerStart(); }
  });
  window.addEventListener('beforeunload', () => { if (timer.running) timerTick(); save(true); });
  function parseHash() {
    const m = location.hash.match(/^#(\w+)\/(\d+)$/);
    if (m && TRACK[m[1]]) return [m[1], Number(m[2])];
    const legacy = location.hash.match(/^#q(\d+)$/);
    if (legacy) return ['sql', Number(legacy[1])];
    return null;
  }
  window.addEventListener('hashchange', () => {
    const h = parseHash();
    if (!h) return;
    if (h[0] !== T.key) switchTrack(h[0], h[1]);
    else if (h[1] !== current.id && T.byId.has(h[1])) goTo(h[1]);
  });

  /* boot */
  applySettings();
  const h = parseHash();
  const startTrack = h ? h[0] : (TRACK[localStorage.getItem('dojo.track')] ? localStorage.getItem('dojo.track') : 'sql');
  switchTrack(startTrack, h ? h[1] : null);
  if (!localStorage.getItem('dojo.welcomed.v2')) {
    localStorage.setItem('dojo.welcomed.v2', '1');
    setTimeout(() => toast('Welcome! Switch tracks with the tabs at the top: SQL, Python, Docker & Terraform, Service Auth & TLS, AI & Architecture.', 7000), 400);
  }
})();
