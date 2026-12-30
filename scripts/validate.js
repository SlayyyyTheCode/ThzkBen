#!/usr/bin/env node
/*
 * Sanity-checks every track. Runs as the Vercel build step, so a broken question never ships.
 *  - SQL:     every reference solution runs on its dataset and returns rows with the declared columns
 *  - Python:  every reference solution passes all its tests in real CPython (Pyodide); every starter fails
 *  - DevOps:  every reference solution meets all acceptance criteria; every starter misses at least one
 *  - Quizzes: structure, answer indexes, explanations
 * Usage: node scripts/validate.js [--show <sqlId>]
 */
const path = require('path');
const pub = (p) => path.join(__dirname, '../public', p);
const initSqlJs = require(pub('vendor/sqljs/sql-wasm.js'));
const SCHEMAS = require(pub('js/schemas.js'));
const QUESTIONS = require(pub('js/questions.js'));
const PROJECTS = require(pub('js/projects.js'));
const SQL_WRITE = require(pub('js/sql-write-questions.js'));
const PLAYLISTS = require(pub('js/playlists.js'));
const LESSONS = require(pub('js/interactive.js'));
const PY_QUESTIONS = require(pub('js/py-questions.js'));
const PY_PROJECTS = require(pub('js/py-projects.js'));
const DEVOPS = require(pub('js/devops-projects.js'));
const { SEC_QUESTIONS, AI_QUESTIONS } = require(pub('js/quizzes.js'));
const RH_QUESTIONS = require(pub('js/rh-questions.js'));
const { compare } = require(pub('js/grader.js'));
const { runChecks } = require(pub('js/config-checker.js'));
const PY_HARNESS = require(pub('js/py-harness.js'));
const Diagram = require(pub('js/diagram.js'));
const Simulators = require(pub('js/simulators.js'));

const LEVELS = ['Easy', 'Medium', 'Hard', 'Extreme'];
const showIdx = process.argv.indexOf('--show');
const showId = showIdx > -1 ? Number(process.argv[showIdx + 1]) : null;
let failures = 0;
const fail = (msg) => { console.error('✗ ' + msg); failures++; };

function checkIds(name, items, expectedCount) {
  const ids = new Set();
  items.forEach((q) => { if (ids.has(q.id)) fail(`${name}: duplicate id ${q.id}`); ids.add(q.id); });
  if (expectedCount != null && items.length !== expectedCount) fail(`${name}: expected ${expectedCount} items, found ${items.length}`);
  items.forEach((q) => {
    if (!q.title) fail(`${name} #${q.id}: missing title`);
    if (q.tasks) { if (!q.minutes || !q.brief || !q.level || q.tasks.length < 3) fail(`${name} #${q.id}: projects need minutes, brief, level and >= 3 tasks`); }
    else if (!LEVELS.includes(q.difficulty)) fail(`${name} #${q.id}: bad difficulty ${q.difficulty}`);
  });
}
const flatten = (items) => items.flatMap((q) => (q.tasks ? q.tasks.map((t, i) => ({ ...t, schema: q.schema, label: `${q.id}.${i + 1}`, parent: q.id })) : [{ ...q, label: String(q.id), parent: q.id }]));
const counts = (items) => items.reduce((m, q) => ((m[q.difficulty] = (m[q.difficulty] || 0) + 1), m), {});

async function validateSql() {
  checkIds('SQL', QUESTIONS.concat(PROJECTS));
  const SQL = await initSqlJs({ locateFile: (f) => pub('vendor/sqljs/' + f) });
  const units = flatten(QUESTIONS.concat(PROJECTS));
  for (const u of units) {
    if (!SCHEMAS[u.schema]) { fail(`SQL ${u.label}: unknown schema ${u.schema}`); continue; }
    const db = new SQL.Database();
    try {
      db.exec(SCHEMAS[u.schema].sql);
      const res = db.exec(u.solution);
      const last = res[res.length - 1] || { columns: [], values: [] };
      if (!last.values.length) fail(`SQL ${u.label}: solution returned 0 rows`);
      if (last.columns.length !== u.columns.length) fail(`SQL ${u.label}: columns ${JSON.stringify(last.columns)} != declared ${JSON.stringify(u.columns)}`);
      if (!compare(last, last, u.ordered).pass) fail(`SQL ${u.label}: self-compare failed`);
      if (showId != null && (showId === u.parent || showId === 0)) {
        console.log(`\n#${u.label} ${u.title}  (${last.values.length} rows)\n${last.columns.join(' | ')}`);
        last.values.forEach((r) => console.log(r.map((v) => (v === null ? 'NULL' : v)).join(' | ')));
      }
    } catch (e) { fail(`SQL ${u.label}: ${e.message}`); } finally { db.close(); }
  }
  console.log(`SQL      ${QUESTIONS.length} questions + ${PROJECTS.length} projects (${units.length} graded items)`, counts(QUESTIONS));
}

async function validateSqlWrite() {
  checkIds('SQL-Write', SQL_WRITE);
  const SQL = await initSqlJs({ locateFile: (f) => pub('vendor/sqljs/' + f) });
  for (const q of SQL_WRITE) {
    if (!q.title || !q.prompt || !q.hint) { fail(`SQL-Write #${q.id}: needs title, prompt, hint`); continue; }
    if (!q.solution || !q.check) { fail(`SQL-Write #${q.id}: needs solution and check`); continue; }
    if (!LEVELS.includes(q.difficulty)) fail(`SQL-Write #${q.id}: bad difficulty ${q.difficulty}`);
    if (!SCHEMAS[q.schema]) { fail(`SQL-Write #${q.id}: unknown schema ${q.schema}`); continue; }
    const graded = (setup) => {
      const db = new SQL.Database();
      try {
        db.exec(SCHEMAS[q.schema].sql);
        const res = db.exec(setup + '\n;\n' + q.check);
        for (let i = res.length - 1; i >= 0; i--) if (res[i].columns && res[i].columns.length) return res[i];
        return null;
      } finally { db.close(); }
    };
    try {
      const expected = graded(q.solution);
      if (!expected || !expected.values.length) { fail(`SQL-Write #${q.id}: solution+check returned no rows`); continue; }
      if (!compare(expected, expected, q.ordered).pass) fail(`SQL-Write #${q.id}: self-compare failed`);
    } catch (e) { fail(`SQL-Write #${q.id}: ${e.message}`); }
  }
  console.log(`SQL-Write ${SQL_WRITE.length} write/modeling tasks (all solutions pass their state check)`, counts(SQL_WRITE));
}

async function validatePython() {
  checkIds('Python', PY_QUESTIONS.concat(PY_PROJECTS));
  const { loadPyodide } = require(pub('vendor/pyodide/pyodide.js'));
  const py = await loadPyodide({ indexURL: pub('vendor/pyodide') + path.sep });
  py.runPython(PY_HARNESS);
  const run = py.globals.get('_dojo_run_json');
  const tests = (u) => (u.fn ? u.tests.map(([a, e]) => [`${u.fn}(${a})`, e]) : u.tests);
  const exec = (code, u) => JSON.parse(run(code, py.toPy(tests(u)), !!u.unordered, 1e6));
  const units = flatten(PY_QUESTIONS.concat(PY_PROJECTS));
  for (const u of units) {
    if (!u.tests || u.tests.length < 2) fail(`Python ${u.label}: needs at least 2 tests`);
    if (!u.fn && !u.starter) fail(`Python ${u.label}: class/expression tasks need a starter`);
    const r = exec(u.solution, u);
    if (!r.ok) fail(`Python ${u.label}: solution error ${r.error}`);
    else r.tests.filter((t) => !t.passed).forEach((t) => fail(`Python ${u.label}: ${t.expr.slice(0, 80)} expected ${t.expected} got ${t.got} ${t.error || ''}`));
    const s = exec(u.starter || `${u.sig}\n    pass\n`, u);
    if (s.ok && s.tests.every((t) => t.passed)) fail(`Python ${u.label}: starter code already passes`);
  }
  console.log(`Python   ${PY_QUESTIONS.length} questions + ${PY_PROJECTS.length} projects (${units.length} graded items)`, counts(PY_QUESTIONS));
}

function validateDevops() {
  checkIds('DevOps', DEVOPS, 20);
  const units = flatten(DEVOPS);
  for (const u of units) {
    if (!u.file || !u.lang || !u.checks || u.checks.length < 3) fail(`DevOps ${u.label}: needs file, lang and >= 3 checks`);
    const sol = runChecks(u.solution, u.checks).filter((r) => !r.passed);
    if (sol.length) fail(`DevOps ${u.label}: solution misses ${sol.map((r) => r.d).join('; ')}`);
    if (runChecks(u.starter, u.checks).every((r) => r.passed)) fail(`DevOps ${u.label}: starter already passes`);
    for (const [kind, txt] of [['solution', u.solution], ['starter', u.starter]]) {
      const html = Simulators.simulate(u, txt);
      if (/could not understand|No simulator/.test(html)) fail(`DevOps ${u.label}: Test Lab simulator failed on ${kind}`);
    }
  }
  const tools = DEVOPS.reduce((m, p) => ((m[p.tool] = (m[p.tool] || 0) + 1), m), {});
  console.log(`DevOps   ${DEVOPS.length} projects (${units.length} graded tasks, all simulate in the Test Lab)`, tools);
}

function validatePlaylists() {
  const banks = { sql: new Set(QUESTIONS.map((q) => q.id)), python: new Set(PY_QUESTIONS.map((q) => q.id)) };
  for (const [key, pl] of Object.entries(PLAYLISTS)) {
    if (!pl.ids || !pl.ids.length) { fail(`Playlist ${key}: no ids`); continue; }
    const bank = banks[pl.track];
    const seen = new Set();
    pl.ids.forEach((id) => {
      if (seen.has(id)) fail(`Playlist ${key}: duplicate id ${id}`); seen.add(id);
      if (bank && !bank.has(id)) fail(`Playlist ${key}: id ${id} not found in the ${pl.track} question bank`);
    });
    console.log(`Playlist  ${key} — ${pl.ids.length} questions, all resolve`);
  }
}

function validateLessons() {
  const banks = {
    sql: new Set(QUESTIONS.map((q) => q.id)), python: new Set(PY_QUESTIONS.map((q) => q.id)),
    devops: new Set(DEVOPS.map((p) => p.id)), security: new Set(SEC_QUESTIONS.map((q) => q.id)), ai: new Set(AI_QUESTIONS.map((q) => q.id)),
  };
  const kinds = new Set(['tables', 'boxes', 'frames']);
  const seen = new Set();
  let count = 0;
  for (const track of Object.keys(LESSONS)) {
    for (const L of LESSONS[track]) {
      count++;
      if (!L.id || !L.title || !L.concept) fail(`Lesson ${track}/${L.id}: needs id, title, concept`);
      if (seen.has(L.id)) fail(`Lesson: duplicate id ${L.id}`); seen.add(L.id);
      if (L.track !== track) fail(`Lesson ${L.id}: track field "${L.track}" != "${track}"`);
      if (!Array.isArray(L.steps) || L.steps.length < 2) fail(`Lesson ${L.id}: needs >= 2 steps`);
      (L.steps || []).forEach((s, i) => {
        if (!s.say) fail(`Lesson ${L.id} step ${i}: missing narration`);
        if (!s.scene || !kinds.has(s.scene.kind)) fail(`Lesson ${L.id} step ${i}: bad scene kind`);
        if (s.code && (!Array.isArray(s.code.lines) || !s.code.lines.length)) fail(`Lesson ${L.id} step ${i}: code needs lines`);
      });
      if (banks[track] && !banks[track].has(L.tryId)) fail(`Lesson ${L.id}: tryId ${L.tryId} not in the ${track} question bank`);
    }
  }
  console.log(`Lessons  ${count} interactive lessons (all scenes valid, every "try" question resolves)`);
}

function validateNotes() {
  const NOTES = require(pub('js/study-notes.js'));
  const tracks = ['sql', 'python', 'devops', 'security', 'ai', 'redhat'];
  let topics = 0, words = 0;
  for (const k of tracks) {
    const d = NOTES[k];
    if (!d || !d.intro || !Array.isArray(d.topics) || d.topics.length < 4) { fail(`Study notes: ${k} missing intro or >= 4 topics`); continue; }
    const ids = new Set();
    for (const t of d.topics) {
      topics++;
      if (!t.id || !t.title || !t.body) { fail(`Study notes ${k}: topic missing id/title/body`); continue; }
      if (ids.has(t.id)) fail(`Study notes ${k}: duplicate topic id ${t.id}`); ids.add(t.id);
      const noSelf = t.body.replace(/<[a-z0-9]+(?:\s[^>]*)?\/>/gi, ''); // self-closing (SVG) tags are balanced
      const opens = (noSelf.match(/<([a-z0-9]+)(?:\s[^>]*)?>/gi) || []).length;
      const closes = (noSelf.match(/<\/[a-z0-9]+>/gi) || []).length;
      if (opens !== closes) fail(`Study notes ${k}/${t.id}: unbalanced HTML tags (${opens} open, ${closes} close)`);
      words += t.body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    }
  }
  console.log(`Notes    ${topics} study-note topics across ${tracks.length} tracks (~${Math.round(words / 200)} min total read)`);
}

function validateQuiz(name, items, expected) {
  checkIds(name, items, expected);
  for (const q of items) {
    if (!Array.isArray(q.options) || q.options.length < 2) fail(`${name} #${q.id}: needs >= 2 options`);
    if (!Array.isArray(q.answer) || !q.answer.length) fail(`${name} #${q.id}: needs an answer`);
    else if (q.answer.some((a) => !Number.isInteger(a) || a < 0 || a >= q.options.length) || new Set(q.answer).size !== q.answer.length) fail(`${name} #${q.id}: bad answer indexes`);
    if (!q.explain || !q.hint || !q.prompt) fail(`${name} #${q.id}: needs prompt, hint and explain`);
    if (q.diagram) {
      const ids = new Set(q.diagram.nodes.map((n) => n.id));
      q.diagram.edges.forEach((e) => { if (!ids.has(e.a) || !ids.has(e.b)) fail(`${name} #${q.id}: diagram edge ${e.a}→${e.b} references a missing node`); });
      if (!Diagram.render(q.diagram).includes('<svg')) fail(`${name} #${q.id}: diagram did not render`);
    }
  }
  console.log(`${name.padEnd(8)} ${items.length} questions (${items.filter((q) => q.diagram).length} with architecture diagrams)`, counts(items));
}

(async () => {
  await validateSql();
  await validateSqlWrite();
  await validatePython();
  validateDevops();
  validateQuiz('Security', SEC_QUESTIONS, 30);
  validateQuiz('AI', AI_QUESTIONS, 49);
  validateQuiz('RedHat', RH_QUESTIONS);
  validatePlaylists();
  validateLessons();
  validateNotes();
  console.log(failures ? `\n${failures} problem(s) found` : '\nAll tracks OK');
  process.exit(failures ? 1 : 0);
})();
