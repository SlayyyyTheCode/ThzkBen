#!/usr/bin/env node
/* Runs every reference solution against its dataset and sanity-checks the question bank.
   Usage: node scripts/validate.js [--show <id>] */
const path = require('path');
const initSqlJs = require('../public/vendor/sqljs/sql-wasm.js');
const SCHEMAS = require('../public/js/schemas.js');
const QUESTIONS = require('../public/js/questions.js');
const PROJECTS = require('../public/js/projects.js');
const { compare } = require('../public/js/grader.js');

const showIdx = process.argv.indexOf('--show');
const showId = showIdx > -1 ? Number(process.argv[showIdx + 1]) : null;

initSqlJs({ locateFile: (f) => path.join(__dirname, '../public/vendor/sqljs', f) }).then((SQL) => {
  let failures = 0;
  const ids = new Set();
  const counts = {};
  // Flatten: each project task is checked like a question.
  const items = [];
  for (const q of QUESTIONS.concat(PROJECTS)) {
    counts[q.difficulty] = (counts[q.difficulty] || 0) + 1;
    if (ids.has(q.id)) { console.error(`Duplicate id ${q.id}`); failures++; }
    ids.add(q.id);
    if (q.tasks) {
      if (!q.minutes || !q.brief || q.tasks.length < 3) { console.error(`P${q.id}: needs minutes, brief and >= 3 tasks`); failures++; }
      q.tasks.forEach((t, i) => items.push({ ...t, id: `${q.id}.${i + 1}`, schema: q.schema, showKey: q.id }));
    } else items.push({ ...q, showKey: q.id });
  }
  for (const q of items) {
    if (!SCHEMAS[q.schema]) { console.error(`Q${q.id}: unknown schema ${q.schema}`); failures++; continue; }
    const db = new SQL.Database();
    try {
      db.exec(SCHEMAS[q.schema].sql);
      const res = db.exec(q.solution);
      const last = res[res.length - 1] || { columns: [], values: [] };
      if (!last.values.length) { console.error(`Q${q.id}: solution returned 0 rows`); failures++; }
      if (last.columns.length !== q.columns.length) {
        console.error(`Q${q.id}: columns ${JSON.stringify(last.columns)} != declared ${JSON.stringify(q.columns)}`); failures++;
      }
      if (!compare(last, last, q.ordered).pass) { console.error(`Q${q.id}: self-compare failed`); failures++; }
      if (showId === q.showKey || showId === 0) {
        console.log(`\n#${q.id} ${q.title}  (${last.values.length} rows)`);
        console.log(last.columns.join(' | '));
        last.values.forEach((r) => console.log(r.map((v) => (v === null ? 'NULL' : v)).join(' | ')));
      }
    } catch (e) {
      console.error(`Q${q.id}: ${e.message}`); failures++;
    } finally { db.close(); }
  }
  for (let i = 1; i <= QUESTIONS.length; i++) if (!ids.has(i)) { console.error(`Missing id ${i}`); failures++; }
  console.log(`\n${QUESTIONS.length} questions + ${PROJECTS.length} projects (${items.length} graded items)`, counts);
  console.log(failures ? `${failures} problem(s) found` : 'All solutions OK');
  process.exit(failures ? 1 : 0);
});
