/*
 * Interactive Study — an animated, step-through "professor" that teaches the hard
 * functions (SQL JOIN / GROUP BY / subqueries / CTE / window functions / LAG, and
 * Python basics) on tiny live examples, then points you at a matching practice
 * question. Self-contained overlay (like Game Mode). No build step.
 *
 * A lesson = { id, track, title, concept, tryId, steps:[ {say, code?, scene} ] }.
 *   code  = { lang:'sql'|'py', lines:[...], hi:[lineIndexes] }
 *   scene = one of:
 *     { kind:'tables', cap?, tables:[ {title, cols, rows, build?, note?} ] }   // rows: cell = "txt" | [txt, class]
 *     { kind:'boxes',  cap?, groups:[ {label, items:[ "v" | [k,v,class] ], mono?, note?} ] }
 *     { kind:'frames', cap?, dir:'down'|'right', frames:[ {t, s?, c?, active?} ] }
 *   cell/box classes: hl · ok · no · dim · new · k0 · k1 · k2 · k3
 */
(function (root) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ================================================================= lessons */
  const TRACKS = [
    { key: 'sql', label: 'SQL', icon: '🗄️' },
    { key: 'python', label: 'Python', icon: '🐍' },
    { key: 'devops', label: 'Docker & Terraform', icon: '🐳' },
    { key: 'security', label: 'Service Auth & TLS', icon: '🔐' },
    { key: 'ai', label: 'AI & Architecture', icon: '🤖' },
  ];

  // ---- small authoring helpers ----
  const T = (title, cols, rows, extra) => Object.assign({ title, cols, rows }, extra || {});
  const tablesScene = (cap, tables) => ({ kind: 'tables', cap, tables });
  const boxesScene = (cap, groups) => ({ kind: 'boxes', cap, groups });
  const framesScene = (cap, dir, frames) => ({ kind: 'frames', cap, dir, frames });

  const LESSONS = {
    sql: [
      /* ====================================================== SELECT / WHERE */
      {
        id: 'sql-select', track: 'sql', title: 'SELECT, WHERE & the query engine', concept: 'tables · projection · filtering · order', tryId: 1,
        intro: 'The foundation: what a table really is, and how a query picks columns and rows — in the order the database actually runs it.',
        steps: [
          { say: '<p>First, <b>what a table is</b>. A table is a named grid: each <b>column</b> is a field with a fixed <b>type</b> (number, text, date…), and each <b>row</b> is one record. A special column, the <b>primary key</b> (here <code>id</code>), uniquely identifies each row.</p>',
            scene: tablesScene('employees — columns are typed fields, rows are records, id is the primary key.', [
              T('employees', ['id (PK)', 'name', 'dept', 'salary'], [
                [['1', 'k0'], 'Alice', '1', '120'], [['2', 'k0'], 'Bob', '1', '100'], [['3', 'k0'], 'Cara', '2', '90'],
              ]),
            ]) },
          { say: '<p>A query answers a question about that grid. <b>SELECT</b> chooses which <b>columns</b> to return — this is called <i>projection</i>. <code>*</code> means every column.</p>',
            code: { lang: 'sql', lines: ['SELECT name, salary   -- projection: just these two columns', 'FROM employees;'], hi: [0] },
            scene: tablesScene('SELECT name, salary keeps two columns, drops the rest.', [
              T('result', ['name', 'salary'], [[['Alice', 'hl'], ['120', 'hl']], [['Bob', 'hl'], ['100', 'hl']], [['Cara', 'hl'], ['90', 'hl']]], { build: true }),
            ]) },
          { say: '<p>Add <b>DISTINCT</b> to drop duplicate rows, and <b>WHERE</b> to choose which <b>rows</b> to keep. WHERE evaluates a condition per row and keeps only the <code>TRUE</code> ones.</p>',
            code: { lang: 'sql', lines: ['SELECT DISTINCT dept FROM employees;   -- unique depts', '', 'SELECT name, salary FROM employees', 'WHERE salary >= 100;                   -- row filter'], hi: [3] },
            scene: tablesScene('salary >= 100 is TRUE for Alice & Bob, FALSE for Cara.', [
              T('employees', ['name', 'salary', 'salary >= 100'], [
                [['Alice', 'ok'], ['120', 'ok'], ['TRUE', 'ok']], [['Bob', 'ok'], ['100', 'ok'], ['TRUE', 'ok']], [['Cara', 'no'], ['90', 'no'], ['FALSE', 'no']],
              ]) ]) },
          { say: '<p>WHERE conditions combine comparison operators with <b>AND / OR / NOT</b>. Learn these building blocks — most filtering is just these:</p>',
            code: { lang: 'sql', lines: ["WHERE salary BETWEEN 90 AND 110      -- range (inclusive)", "WHERE dept IN (1, 2)                 -- membership", "WHERE name LIKE 'A%'                 -- pattern: starts with A", "WHERE email IS NULL                  -- missing value (never = NULL)", "WHERE dept = 1 AND salary > 100      -- combine with AND/OR"], hi: [0, 1, 2, 3, 4] },
            scene: framesScene('The WHERE toolbox', 'right', [
              { t: '= <> > <', s: 'compare', c: 'k0' }, { t: 'BETWEEN · IN', s: 'range · set', c: 'k1' }, { t: 'LIKE', s: 'text patterns', c: 'k2' }, { t: 'IS NULL', s: 'missing', c: 'k3' },
            ]) },
          { say: '<p>Finally <b>ORDER BY</b> sorts the survivors (<code>ASC</code> default, <code>DESC</code> for high→low), and <b>LIMIT</b>/<b>OFFSET</b> slices a page out of the result.</p>',
            code: { lang: 'sql', lines: ['SELECT name, salary FROM employees', 'WHERE salary >= 100', 'ORDER BY salary DESC   -- highest first', 'LIMIT 2;               -- keep top 2'], hi: [2, 3] },
            scene: tablesScene('Sorted high→low, then the first 2 kept.', [
              T('result', ['name', 'salary'], [[['Alice', 'new'], ['120', 'new']], [['Bob', 'new'], ['100', 'new']]], { build: true }),
            ]) },
          { say: '<p>Crucial: you <i>write</i> SELECT first, but the engine <b>runs</b> the clauses in a different order. This explains most beginner errors — e.g. you can’t use a SELECT alias in WHERE, because WHERE runs before SELECT.</p>',
            scene: framesScene('The real execution order', 'down', [
              { t: '1 · FROM / JOIN', s: 'gather rows', c: 'k0' }, { t: '2 · WHERE', s: 'filter rows', c: 'k1' }, { t: '3 · GROUP BY → HAVING', s: 'group & filter groups', c: 'k2' }, { t: '4 · SELECT', s: 'pick columns, make aliases', c: 'k3' }, { t: '5 · ORDER BY → LIMIT', s: 'sort & slice', c: 'k0' },
            ]) },
          { say: '<p><b>Recap.</b> Table = typed columns + rows + a key · SELECT projects columns (DISTINCT de-dupes) · WHERE filters rows (=, BETWEEN, IN, LIKE, IS NULL, AND/OR) · ORDER BY sorts · LIMIT slices · and the engine runs FROM→WHERE→GROUP→SELECT→ORDER→LIMIT. Try an easy query.</p>',
            scene: framesScene('A whole query, start to finish', 'right', [{ t: 'SELECT', s: 'columns', c: 'k0' }, { t: 'WHERE', s: 'rows', c: 'k1' }, { t: 'ORDER/LIMIT', s: 'shape', c: 'k2' }]) },
        ],
      },
      /* ====================================================== JOIN */
      {
        id: 'sql-join', track: 'sql', title: 'JOIN — combining tables', concept: 'keys · INNER/LEFT/etc · fan-out', tryId: 38,
        intro: 'Why data is split across tables, how keys link them, and every join type — plus the duplication trap.',
        steps: [
          { say: '<p><b>Why two tables?</b> Storing the department <i>name</i> on every employee would repeat it and risk typos. So we <b>normalise</b>: keep each fact once. Employees store a <b>foreign key</b> (<code>dept</code>) that points at the <b>primary key</b> (<code>id</code>) of departments.</p>',
            scene: tablesScene('dept (foreign key) → departments.id (primary key). Same colour = same key.', [
              T('employees', ['name', 'dept →'], [['Alice', ['1', 'k0']], ['Bob', ['1', 'k0']], ['Cara', ['2', 'k1']], ['Dan', ['3', 'k2']]]),
              T('departments', ['id (PK)', 'name'], [[['1', 'k0'], 'Sales'], [['2', 'k1'], 'Eng']]),
            ]) },
          { say: '<p>A <b>JOIN</b> re-stitches them. The <code>ON</code> clause is the rule for matching a left row to a right row — here <code>e.dept = d.id</code>.</p>',
            code: { lang: 'sql', lines: ['SELECT e.name, d.name AS dept', 'FROM employees e', 'JOIN departments d', '  ON e.dept = d.id;   -- the matching rule'], hi: [3] },
            scene: tablesScene('Each left row looks for a right row with an equal key.', [
              T('employees', ['name', 'dept'], [[['Alice', 'ok'], ['1', 'k0']], [['Bob', 'ok'], ['1', 'k0']], [['Cara', 'ok'], ['2', 'k1']], [['Dan', 'no'], ['3', 'k2']]]),
              T('departments', ['id', 'name'], [[['1', 'k0'], ['Sales', 'ok']], [['2', 'k1'], ['Eng', 'ok']]]),
            ]) },
          { say: '<p><b>INNER JOIN</b> (the default) keeps only rows that match on <b>both</b> sides. Dan→3 has no department, so he’s dropped. Each match becomes one row carrying columns from both tables.</p>',
            scene: tablesScene('result (INNER): matched rows only.', [
              T('result', ['name', 'dept'], [[['Alice', 'new'], ['Sales', 'new']], [['Bob', 'new'], ['Sales', 'new']], [['Cara', 'new'], ['Eng', 'new']]], { build: true, note: 'Dan is gone — no matching department.' }),
            ]) },
          { say: '<p>Need to keep <i>unmatched</i> rows? Pick the side to preserve. <b>LEFT JOIN</b> keeps every left row and fills missing right columns with <code>NULL</code>. (RIGHT = keep right; FULL = keep both.)</p>',
            code: { lang: 'sql', lines: ['FROM employees e', 'LEFT JOIN departments d ON e.dept = d.id;'], hi: [1] },
            scene: tablesScene('result (LEFT): Dan stays, dept is NULL.', [
              T('result', ['name', 'dept'], [['Alice', 'Sales'], ['Bob', 'Sales'], ['Cara', 'Eng'], [['Dan', 'new'], ['NULL', 'no']]], { build: true }),
            ]) },
          { say: '<p>Two more shapes you’ll meet: a <b>self-join</b> joins a table to itself (e.g. employee → their manager, both in <code>employees</code>), and a <b>junction table</b> models many-to-many (a student takes many courses, a course has many students).</p>',
            scene: framesScene('Beyond two tables', 'right', [
              { t: 'self-join', s: 'table ⨝ itself', c: 'k0' }, { t: 'junction table', s: 'many-to-many', c: 'k1' }, { t: 'chain joins', s: 'A ⨝ B ⨝ C', c: 'k2' },
            ]) },
          { say: '<p>⚠️ The big trap: <b>fan-out</b>. Joining a “one” row to its “many” rows <i>duplicates</i> the one side, so a later <code>SUM()</code> double-counts. Fix: aggregate the “many” side first (in a CTE) or use <code>COUNT(DISTINCT …)</code>. Also, a filter on a LEFT-joined table in WHERE secretly turns it back into an INNER join — put it in <code>ON</code>.</p>',
            scene: boxesScene('One customer, two orders → the customer row is duplicated.', [
              { label: 'after join (fan-out)', items: [['Amy · order 1', '✓', 'hl'], ['Amy · order 2', '✓', 'hl']], note: 'SUM would count Amy twice. Pre-aggregate orders first.' },
            ]) },
          { say: '<p><b>Recap.</b> Normalise → link by <b>PK/FK</b> · JOIN … <b>ON</b> matches them · INNER = matches only, LEFT = keep all left + NULLs · self-join & junction tables extend it · watch <b>fan-out</b> double-counting. Try a LEFT-JOIN question.</p>',
            scene: framesScene('Pick the right join', 'right', [{ t: 'INNER', s: 'both match', c: 'k0' }, { t: 'LEFT', s: 'keep left', c: 'k1' }, { t: 'FULL', s: 'keep both', c: 'k2' }]) },
        ],
      },
      /* ====================================================== GROUP BY */
      {
        id: 'sql-group', track: 'sql', title: 'GROUP BY & aggregates', concept: 'fold rows · summarise · HAVING', tryId: 41,
        intro: 'How many “per category” questions work: bucket rows into groups and collapse each to a summary.',
        steps: [
          { say: '<p>An <b>aggregate function</b> takes many values and returns one: <code>COUNT</code>, <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code>. On its own it collapses the whole table to a single number.</p>',
            code: { lang: 'sql', lines: ['SELECT COUNT(*), SUM(amount), AVG(amount) FROM orders;'], hi: [0] },
            scene: tablesScene('All rows → one summary row.', [
              T('orders', ['amount'], [['30'], ['20'], ['50']]),
              T('summary', ['count', 'sum', 'avg'], [[['3', 'hl'], ['100', 'hl'], ['33.3', 'hl']]], { build: true }),
            ]) },
          { say: '<p><b>GROUP BY</b> splits rows into buckets that share a value, then the aggregate runs <i>per bucket</i>. Same colour = same group.</p>',
            code: { lang: 'sql', lines: ['SELECT customer, SUM(amount) AS total', 'FROM orders', 'GROUP BY customer;'], hi: [2] },
            scene: tablesScene('Rows gather by customer.', [
              T('orders', ['customer', 'amount'], [[['Amy', 'k0'], ['30', 'k0']], [['Amy', 'k0'], ['20', 'k0']], [['Ben', 'k1'], ['50', 'k1']], [['Amy', 'k0'], ['10', 'k0']], [['Ben', 'k1'], ['40', 'k1']]]),
            ]) },
          { say: '<p>Each group collapses to one output row. The result has <b>one row per group</b>, with the aggregate filled in.</p>',
            scene: tablesScene('Amy 30+20+10 = 60 · Ben 50+40 = 90.', [
              T('result', ['customer', 'total'], [[['Amy', 'new'], ['60', 'new']], [['Ben', 'new'], ['90', 'new']]], { build: true }),
            ]) },
          { say: '<p>The golden rule: every column in SELECT must either be <b>in the GROUP BY</b> or <b>inside an aggregate</b>. You can also group by several columns (e.g. <code>GROUP BY country, year</code>).</p>',
            code: { lang: 'sql', lines: ['SELECT country, year, COUNT(*)   -- country & year are grouped', 'FROM sales', 'GROUP BY country, year;          -- …so both are allowed in SELECT'], hi: [2] },
            scene: boxesScene('Allowed in SELECT alongside GROUP BY country, year', [
              { label: 'grouped columns', items: [['country', '✓', 'ok'], ['year', '✓', 'ok']] },
              { label: 'aggregates', items: [['COUNT(*)', '✓', 'ok'], ['SUM(x)', '✓', 'ok']] },
              { label: 'raw column', items: [['customer', '✗', 'no']] },
            ]) },
          { say: '<p>⚠️ NULL-aware counting: <code>COUNT(*)</code> counts rows; <code>COUNT(col)</code> skips NULLs; <code>COUNT(DISTINCT col)</code> counts unique non-NULL values. SUM/AVG also quietly skip NULLs.</p>',
            scene: tablesScene('Different counts, same column.', [
              T('COUNT variants', ['COUNT(*)', 'COUNT(email)', 'COUNT(DISTINCT email)'], [[['5', 'k0'], ['4', 'k1'], ['3', 'k2']]]),
            ]) },
          { say: '<p>To filter <b>groups</b> (not rows) use <b>HAVING</b> — it runs <i>after</i> grouping, so it can test an aggregate. (WHERE filters rows <i>before</i> grouping and can’t see aggregates.)</p>',
            code: { lang: 'sql', lines: ['SELECT customer, SUM(amount) AS total', 'FROM orders', 'WHERE amount > 0        -- filter rows (before)', 'GROUP BY customer', 'HAVING SUM(amount) > 70; -- filter groups (after)'], hi: [2, 4] },
            scene: tablesScene('Keep only groups with total > 70.', [
              T('result', ['customer', 'total'], [[['Amy', 'no'], ['60', 'no']], [['Ben', 'ok'], ['90', 'ok']]]),
            ]) },
          { say: '<p><b>Recap.</b> aggregates (COUNT/SUM/AVG/MIN/MAX) collapse many→one · GROUP BY makes one row per group · every SELECT column is grouped or aggregated · COUNT(*) vs COUNT(col) vs DISTINCT · WHERE (rows, before) vs HAVING (groups, after). Try a GROUP BY question.</p>',
            scene: framesScene('Row filter vs group filter', 'down', [{ t: 'WHERE', s: 'rows · first', c: 'k2' }, { t: 'GROUP BY', s: 'fold', c: 'k0' }, { t: 'HAVING', s: 'groups · last', c: 'k1' }]) },
        ],
      },
      /* ====================================================== SUBQUERIES */
      {
        id: 'sql-subquery', track: 'sql', title: 'Subqueries', concept: 'scalar · IN/EXISTS · correlated · derived', tryId: 45,
        intro: 'A query inside a query — to compute a value you need before you can ask the real question.',
        steps: [
          { say: '<p>Sometimes you need an answer <i>first</i>. “Who earns above average?” needs the average — a value you don’t know yet. A <b>scalar subquery</b> returns exactly one value the outer query can use.</p>',
            code: { lang: 'sql', lines: ['SELECT name FROM employees', 'WHERE salary > (SELECT AVG(salary) FROM employees);'], hi: [1] },
            scene: tablesScene('Inner runs first → 100. Then outer filters salary > 100.', [
              T('employees', ['name', 'salary'], [[['Alice', 'ok'], ['120', 'ok']], [['Bob', 'no'], ['100', 'no']], [['Cara', 'no'], ['80', 'no']]]),
              T('(inner)', ['AVG'], [[['100', 'hl']]], { build: true }),
            ]) },
          { say: '<p>A subquery can also return a <b>list</b>, tested with <b>IN</b>, or just a yes/no existence, tested with <b>EXISTS</b>. EXISTS stops at the first match, so it’s often faster.</p>',
            code: { lang: 'sql', lines: ['-- list membership', 'WHERE id IN (SELECT department_id FROM employees)', '', '-- existence (true/false per row)', 'WHERE EXISTS (SELECT 1 FROM employees e WHERE e.department_id = d.id)'], hi: [1, 4] },
            scene: framesScene('Three shapes of subquery result', 'right', [
              { t: 'scalar', s: 'one value', c: 'k0' }, { t: 'a list', s: 'IN (…)', c: 'k1' }, { t: 'yes/no', s: 'EXISTS', c: 'k2' },
            ]) },
          { say: '<p>A <b>correlated</b> subquery references the outer row, so it re-runs <i>per row</i>. “Earns more than their own department’s average” — the inner AVG depends on each employee’s dept.</p>',
            code: { lang: 'sql', lines: ['SELECT e.name FROM employees e', 'WHERE e.salary > (', '  SELECT AVG(x.salary) FROM employees x', '  WHERE x.department_id = e.department_id  -- links to outer row', ');'], hi: [3] },
            scene: boxesScene('Correlated = the inner query sees the current outer row.', [
              { label: 'non-correlated', items: [['runs', 'once', 'ok']] }, { label: 'correlated', items: [['runs', 'per row', 'hl']] },
            ]) },
          { say: '<p>A subquery in <b>FROM</b> is a <b>derived table</b> — a temporary result you query again. Useful to aggregate first, then filter the aggregate.</p>',
            code: { lang: 'sql', lines: ['SELECT dept, avg_pay FROM (', '  SELECT department_id AS dept, AVG(salary) AS avg_pay', '  FROM employees GROUP BY department_id', ') WHERE avg_pay > 100000;'], hi: [0] },
            scene: framesScene('Where a subquery can sit', 'right', [{ t: 'in WHERE', s: 'value / list', c: 'k0' }, { t: 'in SELECT', s: 'one value/row', c: 'k1' }, { t: 'in FROM', s: 'derived table', c: 'k2' }]) },
          { say: '<p>⚠️ <code>NOT IN (…)</code> returns <b>no rows</b> if the list contains a single <code>NULL</code> — a classic silent bug. Prefer <code>NOT EXISTS</code> for “has no match”. And correlated subqueries can be slow; a JOIN or window function is often clearer.</p>',
            scene: boxesScene('NOT IN with a NULL in the list = empty result.', [
              { label: 'NOT IN (1, 2, NULL)', items: [['result', 'empty', 'no']] }, { label: 'NOT EXISTS', items: [['result', 'correct', 'ok']] },
            ]) },
          { say: '<p><b>Recap.</b> inner runs first (except correlated, which runs per row) · scalar / IN-list / EXISTS / derived-table · use <code>NOT EXISTS</code>, not <code>NOT IN</code>, when NULLs are possible. Try an “above average” question.</p>',
            scene: framesScene('Order of thinking', 'down', [{ t: '1 · inner', s: 'compute', c: 'k0' }, { t: '2 · outer', s: 'use it', c: 'k1' }]) },
        ],
      },
      /* ====================================================== CTE */
      {
        id: 'sql-cte', track: 'sql', title: 'CTEs — the WITH statement', concept: 'named steps · chaining · recursion', tryId: 77,
        intro: 'Turn one scary nested query into a readable list of named steps — including queries that call themselves.',
        steps: [
          { say: '<p>A <b>CTE</b> (common table expression) is a named helper query written with <code>WITH</code>. Read it as “let <i>per_dept</i> = …”, then use that name like a table. It only exists for this one query.</p>',
            code: { lang: 'sql', lines: ['WITH per_dept AS (', '  SELECT dept, AVG(salary) AS avg_pay', '  FROM employees GROUP BY dept', ')', 'SELECT * FROM per_dept WHERE avg_pay > 100;'], hi: [0, 4] },
            scene: framesScene('WITH names a result you reuse', 'down', [
              { t: 'WITH per_dept AS ( … )', s: 'step 1: compute', c: 'k0', active: true }, { t: 'SELECT … FROM per_dept', s: 'step 2: use it', c: 'k1' },
            ]) },
          { say: '<p>Step 1 runs and produces a named mini-table.</p>',
            scene: tablesScene('per_dept — a temporary, named result.', [T('per_dept', ['dept', 'avg_pay'], [[['1', 'k0'], ['110', 'k0']], [['2', 'k1'], ['90', 'k1']]], { build: true })]) },
          { say: '<p>Why bother over a subquery? <b>Readability and reuse.</b> You can chain several CTEs, each using the ones above it — the query reads top-to-bottom like a recipe instead of nesting inward.</p>',
            code: { lang: 'sql', lines: ['WITH a AS ( … ),        -- step 1', '     b AS ( … uses a … ) -- step 2 reuses step 1', 'SELECT … FROM a JOIN b …;'], hi: [0, 1] },
            scene: framesScene('A readable pipeline of steps', 'right', [{ t: 'WITH a', s: 'step 1', c: 'k0' }, { t: 'WITH b (uses a)', s: 'step 2', c: 'k1' }, { t: 'final SELECT', s: 'uses a & b', c: 'k2' }]) },
          { say: '<p>A <b>recursive</b> CTE calls itself. It has three parts: an <b>anchor</b> (the seed row), <code>UNION ALL</code> a <b>recursive step</b> that builds the next rows from the last, and a <b>termination</b> condition that stops it.</p>',
            code: { lang: 'sql', lines: ['WITH RECURSIVE days(d) AS (', "  SELECT '2024-01-01'          -- anchor (seed)", '  UNION ALL', "  SELECT date(d, '+1 day')     -- recursive step", "  FROM days WHERE d < '2024-01-03'  -- termination", ')', 'SELECT d FROM days;'], hi: [1, 3, 4] },
            scene: tablesScene('seed → +1 day → +1 day → stop.', [T('days', ['d'], [[['2024-01-01', 'new']], [['2024-01-02', 'new']], [['2024-01-03', 'new']]], { build: true })]) },
          { say: '<p>Recursion is how you walk a <b>hierarchy</b> (org chart: employee → manager → manager…) or a <b>graph</b> (routes between airports), and how you generate sequences to fill gaps in a calendar.</p>',
            scene: framesScene('What recursion unlocks', 'right', [{ t: 'hierarchies', s: 'org trees', c: 'k0' }, { t: 'graphs', s: 'paths', c: 'k1' }, { t: 'sequences', s: 'date series', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> <code>WITH name AS (…)</code> names a step; chain several for readable pipelines · a recursive CTE = anchor + <code>UNION ALL</code> + termination · ideal for hierarchies, graphs and gap-filling. Try a CTE question.</p>',
            scene: framesScene('CTE in a nutshell', 'right', [{ t: 'name steps', s: 'WITH', c: 'k0' }, { t: 'chain', s: 'reuse', c: 'k1' }, { t: 'recurse', s: 'self-reference', c: 'k2' }]) },
        ],
      },
      /* ====================================================== WINDOW FUNCTIONS */
      {
        id: 'sql-window', track: 'sql', title: 'Window functions', concept: 'OVER · partition · rank · frames', tryId: 57,
        intro: 'Compute across related rows while keeping every row — the engine of analytics SQL.',
        steps: [
          { say: '<p>GROUP BY <i>collapses</i> rows — you lose the detail. A <b>window function</b> keeps every row and adds a new column computed over a “window” of related rows. The keyword is <code>OVER (…)</code>.</p>',
            scene: tablesScene('GROUP BY collapses · a window keeps all rows and adds a column.', [
              T('GROUP BY', ['dept', 'avg'], [['1', '110'], ['2', '90']]),
              T('window', ['name', 'salary', '+ rank'], [['Alice', '120', ['1', 'hl']], ['Bob', '100', ['2', 'hl']], ['Cara', '90', ['3', 'hl']]]),
            ]) },
          { say: '<p>The <code>OVER()</code> clause has three parts. <b>PARTITION BY</b> = restart per group (like GROUP BY, but rows stay). <b>ORDER BY</b> = the order the calculation walks. <b>Frame</b> = which rows count (more on that later).</p>',
            code: { lang: 'sql', lines: ['func() OVER (', '  PARTITION BY dept    -- per group (optional)', '  ORDER BY salary DESC -- in this order', ')'], hi: [1, 2] },
            scene: framesScene('Anatomy of OVER()', 'right', [{ t: 'func()', s: 'what to compute', c: 'k0' }, { t: 'PARTITION BY', s: 'per group', c: 'k1' }, { t: 'ORDER BY', s: 'walk order', c: 'k2' }]) },
          { say: '<p>The <b>ranking</b> family numbers rows within each partition. They differ only on <b>ties</b> — watch salaries 120, 100, 100, 90:</p>',
            code: { lang: 'sql', lines: ['ROW_NUMBER() -- 1,2,3,4   always unique', 'RANK()       -- 1,2,2,4   ties, then a GAP', 'DENSE_RANK() -- 1,2,2,3   ties, NO gap', 'NTILE(4)     -- splits rows into 4 equal buckets'], hi: [0, 1, 2] },
            scene: tablesScene('Same data, three behaviours.', [
              T('ranking', ['salary', 'ROW_NUMBER', 'RANK', 'DENSE_RANK'], [
                ['120', ['1', 'ok'], ['1', 'ok'], ['1', 'ok']], ['100', ['2', 'ok'], ['2', 'hl'], ['2', 'hl']], ['100', ['3', 'ok'], ['2', 'hl'], ['2', 'hl']], ['90', ['4', 'ok'], ['4', 'no'], ['3', 'ok']],
              ]) ]) },
          { say: '<p>Any <b>aggregate</b> works as a window too: <code>SUM() OVER (…)</code>, <code>AVG() OVER (…)</code> — e.g. compare each salary to its department average, side by side, without collapsing.</p>',
            code: { lang: 'sql', lines: ['SELECT name, salary,', '  AVG(salary) OVER (PARTITION BY dept) AS dept_avg,', '  salary - AVG(salary) OVER (PARTITION BY dept) AS vs_avg', 'FROM employees;'], hi: [1, 2] },
            scene: tablesScene('Keep the row, add the group average beside it.', [
              T('result', ['name', 'salary', 'dept_avg', 'vs_avg'], [['Alice', '120', ['110', 'k0'], ['+10', 'ok']], ['Bob', '100', ['110', 'k0'], ['-10', 'no']]]),
            ]) },
          { say: '<p><b>Navigation</b> functions look at neighbours: <code>LAG</code> (previous row), <code>LEAD</code> (next), <code>FIRST_VALUE</code>/<code>LAST_VALUE</code>. And a <b>frame</b> defines a sliding set: <code>ROWS BETWEEN 2 PRECEDING AND CURRENT ROW</code> → a running total or moving average.</p>',
            code: { lang: 'sql', lines: ['SUM(amount) OVER (ORDER BY day) AS running_total', 'revenue - LAG(revenue) OVER (ORDER BY month) AS mom_change', 'AVG(x) OVER (ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)'], hi: [0, 1, 2] },
            scene: framesScene('Frames & navigation', 'right', [{ t: 'LAG / LEAD', s: 'neighbours', c: 'k0' }, { t: 'SUM OVER ORDER', s: 'running total', c: 'k1' }, { t: 'ROWS BETWEEN', s: 'moving window', c: 'k2' }]) },
          { say: '<p><b>Top-N per group</b> — the classic. A window result is computed in SELECT (after WHERE), so you can’t filter it in WHERE. Rank in a <b>CTE</b> first, then filter the rank.</p>',
            code: { lang: 'sql', lines: ['WITH ranked AS (', '  SELECT name, dept,', '    ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) rn', '  FROM employees)', 'SELECT * FROM ranked WHERE rn <= 2;   -- top 2 per dept'], hi: [4] },
            scene: tablesScene('Rank in a CTE, then keep rn ≤ 2.', [
              T('result', ['name', 'dept', 'rn'], [[['Alice', 'new'], '1', '1'], [['Bob', 'new'], '1', '2']], { build: true }),
            ]) },
          { say: '<p><b>Recap.</b> <code>OVER()</code> keeps rows · PARTITION BY groups, ORDER BY orders, a frame limits the window · ROW_NUMBER unique / RANK gaps / DENSE_RANK no gaps / NTILE buckets · aggregates + LAG/LEAD + running totals · filter a rank in a CTE. Try a ranking question.</p>',
            scene: framesScene('The window toolkit', 'right', [{ t: 'rank', s: 'position', c: 'k0' }, { t: 'aggregate', s: 'per group', c: 'k1' }, { t: 'navigate', s: 'neighbours', c: 'k2' }]) },
        ],
      },
      /* ====================================================== LAG / running totals */
      {
        id: 'sql-lag', track: 'sql', title: 'Frames, LAG/LEAD & running totals', concept: 'neighbours · cumulative · moving windows', tryId: 72,
        intro: 'The time-series toolkit: look back a row, accumulate down the order, and average over a sliding frame.',
        steps: [
          { say: '<p>With <code>ORDER BY</code> inside <code>OVER</code>, a window function can see <b>neighbouring rows</b>. <code>LAG(col)</code> = the value one row back; <code>LEAD(col)</code> = one row ahead. (Both take an offset, e.g. <code>LAG(col, 2)</code>.)</p>',
            code: { lang: 'sql', lines: ['SELECT month, revenue,', '  LAG(revenue)  OVER (ORDER BY month) AS prev,', '  LEAD(revenue) OVER (ORDER BY month) AS next', 'FROM monthly;'], hi: [1, 2] },
            scene: tablesScene('prev = row above · next = row below.', [
              T('monthly', ['month', 'revenue', 'prev', 'next'], [['Jan', '100', [['NULL'], 'no'], ['150', 'k1']], ['Feb', '150', [['100'], 'new'], ['120', 'k1']], ['Mar', '120', [['150'], 'new'], [['NULL'], 'no']]], { build: true }),
            ]) },
          { say: '<p>Subtract to get <b>change since last period</b> — the heart of month-over-month growth and retention deltas.</p>',
            code: { lang: 'sql', lines: ['revenue - LAG(revenue) OVER (ORDER BY month) AS mom_change'], hi: [0] },
            scene: tablesScene('Feb +50 · Mar −30.', [T('result', ['month', 'change'], [['Jan', [['NULL'], 'dim']], ['Feb', [['+50'], 'ok']], ['Mar', [['-30'], 'no']]])]) },
          { say: '<p>A <b>running (cumulative) total</b> is <code>SUM(col) OVER (ORDER BY …)</code> — it accumulates row by row down the order.</p>',
            code: { lang: 'sql', lines: ['SUM(revenue) OVER (ORDER BY month) AS running_total'], hi: [0] },
            scene: tablesScene('100 → 100+150 → 250+120.', [T('result', ['month', 'running'], [['Jan', [['100'], 'new']], ['Feb', [['250'], 'new']], ['Mar', [['370'], 'new']]], { build: true })]) },
          { say: '<p>The <b>frame clause</b> controls exactly which rows the window covers. <code>ROWS BETWEEN 2 PRECEDING AND CURRENT ROW</code> gives a 3-row <b>moving average</b> — the frame slides down as you go.</p>',
            code: { lang: 'sql', lines: ['AVG(revenue) OVER (', '  ORDER BY month', '  ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)'], hi: [2] },
            scene: tablesScene('The frame looks back 2 rows and slides.', [
              T('frame', ['month', 'in frame?'], [['Jan', [['◻ out'], 'dim']], ['Feb', [['◼ in'], 'hl']], ['Mar', [['◼ current'], 'ok']]]),
            ]) },
          { say: '<p>⚠️ Frame gotcha: with <code>ORDER BY</code> but <b>no explicit frame</b>, the default is <code>RANGE … CURRENT ROW</code>, so tied rows share one cumulative value. For a strict per-row running total, say <code>ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code>.</p>',
            scene: boxesScene('Default RANGE vs explicit ROWS on ties.', [
              { label: 'RANGE (default)', items: [['tied rows', 'share total', 'hl']] }, { label: 'ROWS', items: [['each row', 'own total', 'ok']] },
            ]) },
          { say: '<p><b>Recap.</b> LAG/LEAD peek at neighbours · <code>SUM() OVER (ORDER BY …)</code> = running total · the <b>frame</b> (<code>ROWS BETWEEN …</code>) makes moving windows · mind the default RANGE on ties. These power growth, retention and trend questions. Try one.</p>',
            scene: framesScene('Time-series windows', 'right', [{ t: 'LAG/LEAD', s: 'deltas', c: 'k0' }, { t: 'running total', s: 'cumulative', c: 'k1' }, { t: 'moving avg', s: 'smooth', c: 'k2' }]) },
        ],
      },
    ],
    python: [
      /* ====================================================== variables & types */
      {
        id: 'py-vars', track: 'python', title: 'Variables, types & operators', concept: 'names → values · the core types', tryId: 1,
        intro: 'What a variable really is, the built-in types, how they behave, and the operators that act on them.',
        steps: [
          { say: '<p>A variable is a <b>name that points at a value</b> — a label on a box, not the box itself. <code>=</code> is assignment (not equality). Python is <b>dynamically typed</b>: it infers the type from the value, and a name can later point at a different type.</p>',
            code: { lang: 'py', lines: ['name = "Ben"   # name → a string', 'age = 30       # age  → an int', 'age = 31       # the name now points at a new value'], hi: [0, 1] },
            scene: boxesScene('Names point at values.', [{ label: 'variables', items: [['name', '"Ben"', 'k0'], ['age', '31', 'k1']] }]) },
          { say: '<p>The <b>core built-in types</b> you’ll use constantly:</p>',
            code: { lang: 'py', lines: ['n = 30          # int   — whole number', 'pi = 3.14       # float — decimal', 's = "hello"     # str   — text', 'ok = True       # bool  — True / False', 'nothing = None  # NoneType — "no value"'], hi: [0, 1, 2, 3, 4] },
            scene: framesScene('The everyday types', 'right', [{ t: 'int / float', s: 'numbers', c: 'k0' }, { t: 'str', s: 'text', c: 'k1' }, { t: 'bool', s: 'True/False', c: 'k2' }, { t: 'None', s: 'nothing', c: 'k3' }]) },
          { say: '<p><b>Type matters.</b> <code>"30"</code> (text) is not <code>30</code> (number). You can’t add text and number; convert with <code>int()</code>, <code>float()</code>, <code>str()</code>.</p>',
            code: { lang: 'py', lines: ['x = "30"', 'x + 1          # ✗ TypeError: str + int', 'int(x) + 1     # ✓ 31', 'str(30) + "!"  # ✓ "30!"'], hi: [1, 2] },
            scene: boxesScene('Same look, different type.', [{ label: 'str "30"', items: [['+ 1', 'error', 'no']] }, { label: 'int 30', items: [['+ 1', '31', 'ok']] }]) },
          { say: '<p><b>Operators</b> act on values. Arithmetic has a few Python-specific ones worth knowing: <code>/</code> always gives a float, <code>//</code> is integer division, <code>%</code> is remainder, <code>**</code> is power.</p>',
            code: { lang: 'py', lines: ['7 / 2    # 3.5   (true division)', '7 // 2   # 3     (floor division)', '7 % 2    # 1     (remainder / modulo)', '2 ** 3   # 8     (power)'], hi: [0, 1, 2, 3] },
            scene: boxesScene('Division family', [{ label: 'results', items: [['7 / 2', '3.5', 'k0'], ['7 // 2', '3', 'k1'], ['7 % 2', '1', 'k2'], ['2 ** 3', '8', 'k3']] }]) },
          { say: '<p><b>f-strings</b> are the clean way to build text: put an <code>f</code> before the quotes and drop variables (or expressions) inside <code>{ }</code>.</p>',
            code: { lang: 'py', lines: ['name, age = "Ben", 30', 'msg = f"Hi {name}, you are {age} ({age + 1} next year)"', 'print(msg)  # Hi Ben, you are 30 (31 next year)'], hi: [1] },
            scene: boxesScene('f-string fills in the values.', [{ label: 'Output', mono: true, items: ['Hi Ben, you are 30 (31 next year)'] }]) },
          { say: '<p><b>Recap.</b> a variable names a value (<code>=</code> assigns) · Python infers types · core types int/float/str/bool/None · convert with int()/str()/float() · know <code>/ // % **</code> · format with f-strings. Mixing text and numbers is the #1 beginner bug. Try an easy Python task.</p>',
            scene: framesScene('Values & how they combine', 'right', [{ t: 'types', s: 'what it is', c: 'k0' }, { t: 'convert', s: 'change it', c: 'k1' }, { t: 'operators', s: 'combine it', c: 'k2' }]) },
        ],
      },
      /* ====================================================== if / else */
      {
        id: 'py-if', track: 'python', title: 'Conditions & branching', concept: 'booleans · if/elif/else · logic', tryId: 2,
        intro: 'How code makes decisions: truthiness, comparison and logical operators, and indented blocks.',
        steps: [
          { say: '<p>A <b>condition</b> is any expression that evaluates to <code>True</code> or <code>False</code>. Comparison operators produce booleans: <code>==</code> equals, <code>!=</code> not-equal, <code>&lt;</code>, <code>&gt;</code>, <code>&lt;=</code>, <code>&gt;=</code>.</p>',
            code: { lang: 'py', lines: ['5 == 5    # True', '5 != 3    # True', '72 >= 50  # True', '"a" < "b" # True  (alphabetical)'], hi: [0, 1, 2] },
            scene: boxesScene('Comparisons give booleans.', [{ label: 'checks', items: [['72 >= 50', 'True', 'ok'], ['3 > 9', 'False', 'no']] }]) },
          { say: '<p>An <b>if</b> runs its block only when the condition is True. <b>Indentation</b> (4 spaces) marks what’s “inside” the branch — Python uses whitespace, not braces.</p>',
            code: { lang: 'py', lines: ['score = 72', 'if score >= 50:', '    print("Pass")   # indented = inside the if', 'print("done")       # not indented = always runs'], hi: [1, 2] },
            scene: boxesScene('score 72 → 72 >= 50 is True.', [{ label: 'condition', items: [['score >= 50', 'True', 'ok']] }, { label: 'runs?', items: [['print "Pass"', 'yes', 'ok']] }]) },
          { say: '<p>Add <b>else</b> for the “otherwise” path, and <b>elif</b> to chain more tests. Python checks them top-to-bottom and takes the <i>first</i> that’s True, then skips the rest.</p>',
            code: { lang: 'py', lines: ['if score >= 80:', '    grade = "A"', 'elif score >= 50:   # 72 lands here → stop', '    grade = "B"', 'else:', '    grade = "F"'], hi: [2, 3] },
            scene: boxesScene('80? no → 50? yes → stop.', [{ label: 'score >= 80', items: [['', 'False', 'no']] }, { label: 'score >= 50', items: [['', 'True → take', 'ok']] }, { label: 'grade', items: [['=', '"B"', 'new']] }]) },
          { say: '<p>Combine tests with <b>and / or / not</b>. <code>and</code> needs both true; <code>or</code> needs one; <code>not</code> flips it. They <b>short-circuit</b> — <code>or</code> stops at the first true, <code>and</code> at the first false.</p>',
            code: { lang: 'py', lines: ['age >= 18 and has_ticket   # both required', 'is_admin or is_owner       # either is enough', 'not banned                 # flips True/False'], hi: [0, 1, 2] },
            scene: framesScene('Logical operators', 'right', [{ t: 'and', s: 'both true', c: 'k0' }, { t: 'or', s: 'either true', c: 'k1' }, { t: 'not', s: 'flip', c: 'k2' }]) },
          { say: '<p><b>Truthiness</b>: many values act as True/False in a condition. Empty things are “falsy” — <code>0</code>, <code>""</code>, <code>[]</code>, <code>{}</code>, <code>None</code> are all False; almost everything else is True. So <code>if items:</code> means “if the list isn’t empty”.</p>',
            scene: boxesScene('Falsy vs truthy', [{ label: 'falsy', items: [['0 "" [] {} None', 'False', 'no']] }, { label: 'truthy', items: [['42 "x" [1] ', 'True', 'ok']] }]) },
          { say: '<p><b>Recap.</b> conditions give booleans (==, !=, <, >) · <code>if/elif/else</code> picks the first true branch · indentation defines the block · combine with <code>and/or/not</code> · empty values are falsy. Try a branching task.</p>',
            scene: framesScene('First true branch wins', 'down', [{ t: 'if', s: 'try first', c: 'k0' }, { t: 'elif', s: 'then this', c: 'k1' }, { t: 'else', s: 'otherwise', c: 'k2' }]) },
        ],
      },
      /* ====================================================== loops */
      {
        id: 'py-loop', track: 'python', title: 'Loops & iteration', concept: 'for · while · range · comprehensions', tryId: 3,
        intro: 'Repeating work over a collection, controlling the loop, and the compact comprehension form.',
        steps: [
          { say: '<p>A <b>for</b> loop walks through an <b>iterable</b> (a list, string, range…), handing you one item each pass via the loop variable.</p>',
            code: { lang: 'py', lines: ['nums = [10, 20, 30]', 'for n in nums:', '    print(n)   # runs once per item'], hi: [1] },
            scene: boxesScene('Visit each item in turn.', [{ label: 'n per pass', items: [['pass 1', '10', 'ok'], ['pass 2', '20', 'ok'], ['pass 3', '30', 'ok']] }, { label: 'Output', mono: true, items: ['10', '20', '30'] }]) },
          { say: '<p><b>range(n)</b> generates 0…n−1 — use it to loop a fixed number of times or over indexes. <code>range(start, stop, step)</code> gives more control. <b>enumerate</b> gives you index + item together.</p>',
            code: { lang: 'py', lines: ['for i in range(3):        # 0, 1, 2', '    print(i)', 'for i, v in enumerate(nums):  # (0,10) (1,20) (2,30)', '    print(i, v)'], hi: [0, 2] },
            scene: boxesScene('range & enumerate', [{ label: 'range(3)', items: [['0', '1', 'k0'], ['1', '', 'k0'], ['2', '', 'k0']] }, { label: 'enumerate', items: [['i=0', 'v=10', 'k1'], ['i=1', 'v=20', 'k1']] }]) },
          { say: '<p>The <b>accumulator</b> pattern: start a running result, update it each pass. This is how <code>sum()</code>, <code>max()</code> and counters work underneath.</p>',
            code: { lang: 'py', lines: ['total = 0', 'for n in nums:', '    total = total + n   # or: total += n', 'print(total)   # 60'], hi: [2] },
            scene: boxesScene('total grows: 0 → 10 → 30 → 60.', [{ label: 'total after each pass', items: [['start', '0', 'dim'], ['+10', '10', 'hl'], ['+20', '30', 'hl'], ['+30', '60', 'new']] }]) },
          { say: '<p>Control the loop with <b>break</b> (stop entirely) and <b>continue</b> (skip to the next pass). A <b>while</b> loop repeats as long as a condition stays true — use it when you don’t know the count in advance.</p>',
            code: { lang: 'py', lines: ['for n in nums:', '    if n == 20: continue   # skip 20', '    if n == 30: break      # stop at 30', 'n = 0', 'while n < 3:   # repeat until condition fails', '    n += 1'], hi: [1, 2, 5] },
            scene: framesScene('Loop control', 'right', [{ t: 'continue', s: 'skip this one', c: 'k0' }, { t: 'break', s: 'stop the loop', c: 'k1' }, { t: 'while', s: 'until false', c: 'k2' }]) },
          { say: '<p>A <b>list comprehension</b> is a compact loop that builds a new list in one line — optionally with a filter: <code>[expr for x in items if cond]</code>.</p>',
            code: { lang: 'py', lines: ['doubled = [n * 2 for n in nums]          # [20, 40, 60]', 'evens   = [n for n in nums if n % 2 == 0] # keep even'], hi: [0, 1] },
            scene: boxesScene('Transform (and filter) into a new list.', [{ label: 'doubled', items: [['', '20', 'new'], ['', '40', 'new'], ['', '60', 'new']] }]) },
          { say: '<p><b>Recap.</b> <code>for x in items</code> visits each · <code>range</code>/<code>enumerate</code> for counts & indexes · accumulate with a running total · <code>break</code>/<code>continue</code> and <code>while</code> control flow · <code>[f(x) for x in items if cond]</code> builds lists. Try a loop task.</p>',
            scene: framesScene('Loop shapes', 'right', [{ t: 'for', s: 'each item', c: 'k0' }, { t: 'while', s: 'until done', c: 'k1' }, { t: 'comprehension', s: 'build a list', c: 'k2' }]) },
        ],
      },
      /* ====================================================== functions */
      {
        id: 'py-func', track: 'python', title: 'Functions', concept: 'params · return · scope · *args', tryId: 4,
        intro: 'Reusable machines: inputs in, work done, a value returned — plus scope and flexible arguments.',
        steps: [
          { say: '<p><b>def</b> builds a function with <b>parameters</b> (the named inputs). Defining it runs nothing — you’ve just created the machine, ready to call later.</p>',
            code: { lang: 'py', lines: ['def area(w, h):     # parameters w, h', '    return w * h     # the work + hand back a value'], hi: [0, 1] },
            scene: framesScene('A reusable machine', 'right', [{ t: 'inputs w, h', s: 'parameters', c: 'k0' }, { t: 'w * h', s: 'the work', c: 'k1' }, { t: 'return', s: 'give back', c: 'k2' }]) },
          { say: '<p><b>Calling</b> it runs the body with your <b>arguments</b>. Arguments fill the parameters in order (positional), or by name (keyword).</p>',
            code: { lang: 'py', lines: ['area(4, 3)       # positional: w=4, h=3', 'area(h=3, w=4)   # keyword: order-independent'], hi: [0, 1] },
            scene: boxesScene('Arguments fill the parameters.', [{ label: 'inside area()', items: [['w', '4', 'k0'], ['h', '3', 'k1']] }]) },
          { say: '<p><b>return</b> sends a value back to the caller and ends the function. ⚠️ This is <i>not</i> <code>print</code>: <code>print</code> only displays text and returns <code>None</code>. The exercises grade the <b>returned</b> value.</p>',
            code: { lang: 'py', lines: ['def good(x): return x + 1   # good(5) → 6, usable', 'def bad(x):  print(x + 1)   # shows 6, returns None'], hi: [0, 1] },
            scene: boxesScene('return gives a value · print only shows it.', [{ label: 'good(5)', items: [['', '6', 'ok']] }, { label: 'bad(5)', items: [['', 'None', 'no']] }]) },
          { say: '<p><b>Default parameters</b> make inputs optional; <code>*args</code> captures extra positional args as a tuple, and <code>**kwargs</code> captures extra keyword args as a dict.</p>',
            code: { lang: 'py', lines: ['def greet(name, greeting="Hi"):   # default', '    return f"{greeting}, {name}"', 'def total(*nums):                 # any number of args', '    return sum(nums)'], hi: [0, 2] },
            scene: boxesScene('Flexible inputs', [{ label: 'default', items: [['greeting=', '"Hi"', 'k0']] }, { label: '*args', items: [['nums', '(1,2,3)', 'k1']] }]) },
          { say: '<p><b>Scope</b>: variables made inside a function are <b>local</b> — they vanish when it returns and can’t be seen outside. The function can read outer (global) values, but to change them it needs its own return value.</p>',
            code: { lang: 'py', lines: ['def f():', '    y = 10      # local — only exists inside f', '    return y', 'f()', 'print(y)        # ✗ NameError: y is not defined'], hi: [1, 4] },
            scene: boxesScene('Locals stay inside.', [{ label: 'inside f()', items: [['y', '10', 'ok']] }, { label: 'outside', items: [['y', 'gone', 'no']] }]) },
          { say: '<p><b>Recap.</b> <code>def name(params):</code> builds it · call with positional/keyword args · <code>return</code> hands back a value (not print!) · defaults + <code>*args</code>/<code>**kwargs</code> for flexibility · locals stay local. Return — don’t print — in the exercises. Try a function task.</p>',
            scene: framesScene('The function loop', 'down', [{ t: 'def', s: 'define', c: 'k0' }, { t: 'call(args)', s: 'run it', c: 'k1' }, { t: 'return', s: 'use result', c: 'k2' }]) },
        ],
      },
      /* ====================================================== data structures */
      {
        id: 'py-dict', track: 'python', title: 'Lists, dicts, tuples & sets', concept: 'the four containers · when to use each', tryId: 5,
        intro: 'Python’s core containers, how each stores and finds data, and how to pick the right one.',
        steps: [
          { say: '<p>A <b>list</b> <code>[]</code> is an <b>ordered, changeable</b> sequence, reached by <b>position</b> (index from 0; negatives count from the end). You can <b>slice</b> a sub-range.</p>',
            code: { lang: 'py', lines: ['nums = [10, 20, 30, 40]', 'nums[0]    # 10   (first)', 'nums[-1]   # 40   (last)', 'nums[1:3]  # [20, 30]  (slice: start..stop-1)'], hi: [1, 2, 3] },
            scene: boxesScene('Index = position, from 0.', [{ label: 'nums', items: [['[0]', '10', 'hl'], ['[1]', '20', 'k1'], ['[2]', '30', 'k2'], ['[3]', '40', 'k3']] }]) },
          { say: '<p>Lists are <b>mutable</b> — change them in place: <code>append</code> adds to the end, <code>pop</code> removes, and you can reassign by index.</p>',
            code: { lang: 'py', lines: ['nums.append(50)   # [10,20,30,40,50]', 'nums[0] = 99      # change in place', 'nums.pop()        # remove & return the last'], hi: [0, 1, 2] },
            scene: boxesScene('Grows and changes in place.', [{ label: 'nums', items: [['added', '50', 'new'], ['nums[0]', '99', 'hl']] }]) },
          { say: '<p>A <b>dict</b> <code>{}</code> maps a <b>key → value</b>. You look up by key (instant), not position — ideal for records and fast lookups.</p>',
            code: { lang: 'py', lines: ['user = {"name": "Ben", "age": 30}', 'user["name"]        # "Ben"', 'user["city"] = "SG" # add a key', 'user.get("x", 0)    # safe default if missing'], hi: [1, 2] },
            scene: boxesScene('Reach a value by its key.', [{ label: 'user', items: [['"name"', '"Ben"', 'ok'], ['"age"', '30', 'k1'], ['"city"', '"SG"', 'new']] }]) },
          { say: '<p>Two more: a <b>tuple</b> <code>()</code> is a <b>fixed, unchangeable</b> list (great for coordinates or returning several values), and a <b>set</b> <code>{}</code> holds <b>unique</b> items with fast membership tests.</p>',
            code: { lang: 'py', lines: ['point = (3, 4)        # tuple — immutable', 'seen = {1, 2, 2, 3}   # set → {1, 2, 3} (dedupes)', '2 in seen             # True — fast membership'], hi: [0, 1] },
            scene: boxesScene('Immutable vs unique', [{ label: 'tuple', items: [['(3, 4)', 'fixed', 'k0']] }, { label: 'set', items: [['{1,2,3}', 'unique', 'k1']] }]) },
          { say: '<p><b>Loop</b> over any of them: <code>for x in list</code>, or <code>for k, v in d.items()</code> for a dict’s pairs.</p>',
            code: { lang: 'py', lines: ['for k, v in user.items():', '    print(k, v)   # name Ben / age 30 / city SG'], hi: [0] },
            scene: boxesScene('Iterate a dict’s key/value pairs.', [{ label: 'Output', mono: true, items: ['name Ben', 'age 30', 'city SG'] }]) },
          { say: '<p><b>Recap.</b> <b>list</b> ordered & mutable (by index) · <b>dict</b> key→value lookups · <b>tuple</b> fixed · <b>set</b> unique & fast membership · loop with <code>for x in …</code> or <code>.items()</code>. Pick by how you’ll access the data. Try a container task.</p>',
            scene: framesScene('Pick your container', 'right', [{ t: 'list []', s: 'ordered', c: 'k0' }, { t: 'dict {}', s: 'by key', c: 'k1' }, { t: 'tuple ()', s: 'fixed', c: 'k2' }, { t: 'set {}', s: 'unique', c: 'k3' }]) },
        ],
      },
    ],
    devops: [
      /* ====================================================== intro */
      {
        id: 'dk-intro', track: 'devops', title: 'Docker & Terraform — the big picture', concept: 'containers vs VMs · image vs container · IaC', tryId: 1,
        intro: 'What a container really is, how it differs from a VM, and where Terraform fits.',
        steps: [
          { say: '<p>A <b>container</b> packages your app with everything it needs to run — so it behaves identically on your laptop, a teammate’s machine, and production. It ends “works on my machine”.</p>',
            scene: framesScene('Package once, run anywhere', 'right', [{ t: 'app + its deps', s: 'bundled', c: 'k0' }, { t: 'container', s: 'portable unit', c: 'k1' }, { t: 'runs anywhere', s: 'same behaviour', c: 'k2' }]) },
          { say: '<p><b>Container vs virtual machine.</b> A VM ships a <i>whole guest OS</i> (heavy, slow to boot). A container <b>shares the host’s kernel</b> and only bundles your app layer — so it’s megabytes not gigabytes, and starts in milliseconds.</p>',
            scene: boxesScene('Containers are lightweight.', [
              { label: 'VM', items: [['guest OS', 'per VM', 'no'], ['size', 'GBs', 'no'], ['boot', 'minutes', 'no']] },
              { label: 'container', items: [['kernel', 'shared', 'ok'], ['size', 'MBs', 'ok'], ['boot', 'ms', 'ok']] },
            ]) },
          { say: '<p>The key relationship: an <b>image</b> is the frozen template; a <b>container</b> is a running instance of it. Like a <i>class</i> and its <i>objects</i> — one image, many containers.</p>',
            scene: framesScene('Image → Container', 'right', [{ t: 'image', s: 'template (class)', c: 'k0' }, { t: 'docker run', s: 'instantiate', c: 'k1' }, { t: 'container', s: 'running (object)', c: 'k2' }]) },
          { say: '<p><b>Terraform</b> is a different job: <b>infrastructure as code</b>. You <i>declare</i> the cloud resources you want (servers, networks, buckets) in files, and Terraform makes reality match — repeatably, reviewable in Git.</p>',
            scene: framesScene('Declare your infrastructure', 'right', [{ t: '.tf files', s: 'desired state', c: 'k0' }, { t: 'Terraform', s: 'reconciles', c: 'k1' }, { t: 'cloud', s: 'made real', c: 'k2' }]) },
          { say: '<p>They pair up: Docker builds and ships the <b>app</b>; Terraform builds the <b>place it runs</b> (and can deploy the container there). Docker = the box; Terraform = the building.</p>',
            scene: boxesScene('Different jobs, one pipeline.', [{ label: 'Docker 🐳', items: [['packages', 'the app', 'k0']] }, { label: 'Terraform 🏗️', items: [['provisions', 'the servers', 'k1']] }]) },
          { say: '<p><b>Recap.</b> container = app + deps, shares the host kernel (light, fast) · <b>image</b> = template, <b>container</b> = running instance · Terraform = declarative infrastructure as code. Try a first Docker project.</p>',
            scene: framesScene('App vs infrastructure', 'right', [{ t: 'Docker', s: 'the app', c: 'k0' }, { t: 'Terraform', s: 'the infra', c: 'k1' }]) },
        ],
      },
      /* ====================================================== image anatomy (the user's example) */
      {
        id: 'dk-image', track: 'devops', title: 'Anatomy of a Docker image', concept: 'layers · image vs container · registry', tryId: 2,
        intro: 'What an image is actually made of, how a Dockerfile builds it layer by layer, and how it becomes a running container.',
        steps: [
          { say: '<p>An <b>image</b> is a stack of read-only <b>layers</b>, built bottom-up. Each layer adds one part of what your app needs. From the bottom: a <b>base OS</b>, then the <b>language runtime</b>, your <b>dependencies</b>, your <b>application code</b>, its <b>configuration</b>, and finally the <b>entrypoint / CMD</b> that says how to start.</p>',
            scene: framesScene('The layers of an image (bottom → top)', 'down', [
              { t: '1 · Base OS', s: 'e.g. debian-slim / alpine', c: 'k0' },
              { t: '2 · Runtime', s: 'e.g. Python / Node / JRE', c: 'k1' },
              { t: '3 · Dependencies', s: 'pip / npm packages', c: 'k2' },
              { t: '4 · Application code', s: 'your files', c: 'k3' },
              { t: '5 · Configuration', s: 'env vars, exposed port', c: 'k0' },
              { t: '6 · Entrypoint / CMD', s: 'how to start it', c: 'k1' },
            ]) },
          { say: '<p>A <b>Dockerfile</b> is the recipe — each instruction builds one of those layers. <code>FROM</code> picks the base + runtime, <code>COPY</code>/<code>RUN</code> add deps and code, <code>ENV</code>/<code>EXPOSE</code> set config, <code>CMD</code> sets the start command.</p>',
            code: { lang: 'sql', lines: ['FROM python:3.12-slim   # base OS + runtime', 'WORKDIR /app', 'COPY requirements.txt .', 'RUN pip install -r requirements.txt   # dependencies', 'COPY . .                # application code', 'ENV PORT=8000', 'EXPOSE 8000             # configuration', 'CMD ["python", "app.py"]  # entrypoint'], hi: [0, 3, 4, 7] },
            scene: boxesScene('Each instruction → one layer.', [{ label: 'Dockerfile → layers', items: [['FROM', 'base+runtime', 'k0'], ['RUN pip', 'deps', 'k1'], ['COPY . .', 'app', 'k2'], ['CMD', 'start', 'k3']] }]) },
          { say: '<p>Layers are <b>cached and shared</b>. If a layer and everything above it hasn’t changed, Docker reuses it — and many images can share the same base layer on disk. That’s why order matters: put slow, rarely-changing steps first.</p>',
            code: { lang: 'sql', lines: ['COPY requirements.txt .   # changes rarely →', 'RUN pip install ...       #   cached across builds', 'COPY . .                  # your code (changes often) → last'], hi: [0, 1, 2] },
            scene: boxesScene('Dependencies before code = fast rebuilds.', [{ label: 'cached (reused)', items: [['FROM', '✓', 'ok'], ['install deps', '✓', 'ok']] }, { label: 'rebuilt', items: [['your code', '↻', 'hl']] }]) },
          { say: '<p><b>Now the crucial part: an image doesn’t run — a container does.</b> The image is a read-only template. <code>docker run</code> creates a <b>container</b>: it adds a thin <b>writable layer</b> on top and starts the <code>CMD</code> as a live process.</p>',
            code: { lang: 'sql', lines: ['docker build -t myapp .      # Dockerfile → image', 'docker run -p 8000:8000 myapp # image → running container'], hi: [1] },
            scene: framesScene('Image (static) → Container (alive)', 'right', [
              { t: 'image', s: 'read-only layers', c: 'k0' }, { t: 'docker run', s: '+ writable layer', c: 'k1' }, { t: 'container', s: 'CMD runs as a process', c: 'k2' },
            ]) },
          { say: '<p>One image → <b>many containers</b> (scale out by running several). Each container is isolated with its own filesystem view, and changes it makes live only in its writable layer — delete the container and those changes are gone (that’s why data needs a <b>volume</b>).</p>',
            scene: boxesScene('One image, many isolated instances.', [{ label: 'myapp:latest (image)', items: [['container A', 'running', 'k0'], ['container B', 'running', 'k1'], ['container C', 'running', 'k2']] }]) },
          { say: '<p>Images are shared through a <b>registry</b> (Docker Hub, ECR…). You <b>push</b> a built image up and <b>pull</b> it down on any server — the base of <code>FROM python:3.12</code> comes from a registry too.</p>',
            scene: framesScene('Registry: push & pull', 'right', [{ t: 'docker push', s: 'upload image', c: 'k0' }, { t: 'registry', s: 'Docker Hub / ECR', c: 'k1' }, { t: 'docker pull', s: 'run on any host', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> an image = read-only <b>layers</b> (base OS → runtime → deps → code → config → CMD) built by a Dockerfile · layers are cached/shared (order deps before code) · a <b>container</b> is a <i>running instance</i> with a writable layer; one image runs as many containers · ship images via a <b>registry</b>. Try the image project.</p>',
            scene: framesScene('Build → Run → Share', 'right', [{ t: 'Dockerfile', s: 'build layers', c: 'k0' }, { t: 'run', s: 'container', c: 'k1' }, { t: 'registry', s: 'distribute', c: 'k2' }]) },
        ],
      },
      /* ====================================================== compose */
      {
        id: 'dk-compose', track: 'devops', title: 'Multi-container apps (Compose)', concept: 'services · networks · volumes · ports', tryId: 4,
        intro: 'Real apps are several containers; Compose defines and wires them together.',
        steps: [
          { say: '<p>A real app is usually <b>several</b> containers — a web service, a database, maybe a cache. <b>Docker Compose</b> declares them all in one <code>docker-compose.yml</code> and starts them together.</p>',
            code: { lang: 'yaml', lines: ['services:', '  web:', '    build: .', '    ports: ["8000:8000"]', '  db:', '    image: postgres:16'], hi: [1, 4] },
            scene: boxesScene('One app, several services.', [{ label: 'services', items: [['web', 'your app', 'k0'], ['db', 'postgres', 'k1'], ['cache', 'redis', 'k2']] }]) },
          { say: '<p>Compose puts them on one private <b>network</b> with built-in DNS. A service reaches another <b>by its service name</b>, not an IP — <code>web</code> connects to <code>db:5432</code>. (No IPs to hardcode.)</p>',
            scene: framesScene('Reach a service by name', 'right', [{ t: 'web', s: 'connects to…', c: 'k0' }, { t: 'db:5432', s: 'resolved by DNS', c: 'k1' }, { t: 'db container', s: '', c: 'k2' }]) },
          { say: '<p><b>Ports</b> map the outside world to a container: <code>"8000:8000"</code> means host-port 8000 → container-port 8000. Only published ports are reachable from your machine; internal service-to-service traffic needs no publishing.</p>',
            code: { lang: 'yaml', lines: ['ports:', '  - "8000:8000"   # host : container'], hi: [1] },
            scene: boxesScene('host:container port mapping', [{ label: 'your laptop', items: [['localhost:8000', '→', 'k0']] }, { label: 'web container', items: [[':8000', 'app', 'k1']] }]) },
          { say: '<p>⚠️ A container’s filesystem is <b>temporary</b> — replace it and its data is gone. A <b>volume</b> stores data (like the database’s files) <i>outside</i> the container so it survives restarts and upgrades.</p>',
            code: { lang: 'yaml', lines: ['db:', '  image: postgres:16', '  volumes:', '    - db-data:/var/lib/postgresql/data   # persist'], hi: [3] },
            scene: boxesScene('Volumes keep data safe.', [{ label: 'db container', items: [['replaceable', '↻', 'hl']] }, { label: 'db-data volume', items: [['persists', '✓', 'ok']] }]) },
          { say: '<p>Compose also sets <b>environment variables</b> (config/secrets) and can express start order with <code>depends_on</code>. One command, <code>docker compose up</code>, brings the whole stack to life.</p>',
            scene: framesScene('Compose brings up the stack', 'right', [{ t: 'services', s: 'containers', c: 'k0' }, { t: 'network', s: 'talk by name', c: 'k1' }, { t: 'volumes + env', s: 'data & config', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> Compose runs multi-container apps · services talk by <b>name</b> over a private network · <code>ports</code> expose to the host (host:container) · <b>volumes</b> persist data · env vars for config. Try the Compose project.</p>',
            scene: framesScene('The Compose model', 'right', [{ t: 'services', s: '', c: 'k0' }, { t: 'network', s: '', c: 'k1' }, { t: 'volumes', s: '', c: 'k2' }]) },
        ],
      },
      /* ====================================================== terraform flow */
      {
        id: 'tf-flow', track: 'devops', title: 'Terraform: providers, plan & apply', concept: 'desired state · state file · graph', tryId: 11,
        intro: 'How Terraform turns declared resources into real cloud, and why the state file is central.',
        steps: [
          { say: '<p>A <b>provider</b> is the plugin that talks to a platform (AWS, Azure, GCP, …). A <b>resource</b> block declares one thing you want to exist — you describe the <i>what</i>, not the API calls.</p>',
            code: { lang: 'sql', lines: ['provider "aws" { region = "us-east-1" }', '', 'resource "aws_s3_bucket" "data" {', '  bucket = "my-app-data"', '}'], hi: [0, 2] },
            scene: framesScene('Declare resources via a provider', 'right', [{ t: 'provider', s: 'AWS / Azure / GCP', c: 'k0' }, { t: 'resource', s: 'what you want', c: 'k1' }]) },
          { say: '<p><code>terraform init</code> downloads the providers. <code>terraform plan</code> is a <b>dry run</b>: it compares your config to the recorded state and shows exactly what it will <b>add / change / destroy</b> — nothing happens yet.</p>',
            scene: boxesScene('Plan previews the diff.', [{ label: 'plan', items: [['+ create', 'S3 bucket', 'ok'], ['~ change', '0', 'dim'], ['- destroy', '0', 'dim']] }]) },
          { say: '<p><code>terraform apply</code> makes it real and records the result in the <b>state file</b> — Terraform’s memory of what it manages and the real IDs.</p>',
            code: { lang: 'sql', lines: ['terraform init    # get providers', 'terraform plan    # preview', 'terraform apply   # create/update, then record state'], hi: [2] },
            scene: framesScene('Apply reconciles reality', 'right', [{ t: 'apply', s: 'make real', c: 'k0' }, { t: 'cloud', s: 'bucket exists', c: 'k1' }, { t: 'state file', s: 'remembers it', c: 'k2' }]) },
          { say: '<p>Because of state, Terraform is <b>declarative and idempotent</b>: run it again and it changes only the <i>difference</i>. If something changed outside Terraform, that’s <b>drift</b> — the next plan shows it so you can reconcile.</p>',
            scene: boxesScene('Only the diff is applied.', [{ label: 'run again, no changes', items: [['plan', 'no-op', 'ok']] }, { label: 'edited in console', items: [['plan', 'shows drift', 'hl']] }]) },
          { say: '<p>Terraform builds a <b>dependency graph</b> from your references (a server needs its subnet first), so it creates/destroys things in the right order and in parallel where safe. <code>terraform destroy</code> tears it all down cleanly.</p>',
            scene: framesScene('Order from references', 'right', [{ t: 'VPC', s: 'first', c: 'k0' }, { t: 'subnet', s: 'needs VPC', c: 'k1' }, { t: 'server', s: 'needs subnet', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> providers talk to clouds · resources declare desired state · <code>init → plan → apply</code> (plan previews, apply does it) · the <b>state file</b> is the source of truth and enables idempotency & drift detection · a dependency graph orders everything. Try the S3 project.</p>',
            scene: framesScene('The Terraform loop', 'right', [{ t: 'write', s: '.tf', c: 'k0' }, { t: 'plan', s: 'preview', c: 'k1' }, { t: 'apply', s: 'reconcile', c: 'k2' }]) },
        ],
      },
      /* ====================================================== terraform patterns */
      {
        id: 'tf-patterns', track: 'devops', title: 'Terraform in production', concept: 'variables · modules · remote state', tryId: 16,
        intro: 'What turns a toy config into a maintainable, team-safe setup.',
        steps: [
          { say: '<p><b>Variables</b> parameterise a config (region, size), <b>locals</b> name reused expressions, and <b>outputs</b> expose values (like a created URL). Don’t hardcode — pass inputs so one config serves dev, staging and prod.</p>',
            code: { lang: 'sql', lines: ['variable "region" { default = "us-east-1" }', 'locals { name = "myapp-${var.region}" }', 'output "bucket_url" { value = aws_s3_bucket.data.website_endpoint }'], hi: [0, 1, 2] },
            scene: boxesScene('Parameterise & expose.', [{ label: 'variable', items: [['region', 'us-east-1', 'k0']] }, { label: 'output', items: [['bucket_url', '…', 'k2']] }]) },
          { say: '<p>A <b>module</b> bundles a set of resources you reuse — like a function for infrastructure. Call it with different inputs to stamp out consistent copies (a standard VPC, a standard service).</p>',
            code: { lang: 'sql', lines: ['module "network" {', '  source = "./modules/vpc"', '  cidr   = "10.0.0.0/16"', '}'], hi: [0] },
            scene: framesScene('Reuse a bundle of resources', 'right', [{ t: 'module "vpc"', s: 'reusable unit', c: 'k0' }, { t: 'call w/ inputs', s: 'dev / prod', c: 'k1' }, { t: 'consistent infra', s: '', c: 'k2' }]) },
          { say: '<p>⚠️ <b>Remote state + locking.</b> State on your laptop is risky and un-shareable. Store it in a shared <b>backend</b> (e.g. S3) with a <b>lock</b> so two teammates can’t apply at once and corrupt it.</p>',
            code: { lang: 'sql', lines: ['terraform {', '  backend "s3" {', '    bucket = "tf-state"', '    key    = "prod/terraform.tfstate"', '    use_lockfile = true   # prevent concurrent applies', '  }', '}'], hi: [1, 4] },
            scene: boxesScene('Shared, locked state = safe teamwork.', [{ label: 'local state', items: [['on a laptop', 'risky', 'no']] }, { label: 'remote + lock', items: [['S3 + lock', 'safe', 'ok']] }]) },
          { say: '<p><b>Security basics</b> that come up constantly: give the apply role <b>least privilege</b> (only what it needs), never commit secrets (mark them <code>sensitive</code>, inject at runtime), and use <b>data sources</b> to read existing resources instead of hardcoding IDs.</p>',
            scene: framesScene('Production hygiene', 'right', [{ t: 'least privilege', s: 'minimal IAM', c: 'k0' }, { t: 'no secrets in code', s: 'sensitive', c: 'k1' }, { t: 'data sources', s: 'read, not hardcode', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> variables/locals/outputs for reuse · <b>modules</b> package resources · <b>remote state + locking</b> for teams · least-privilege roles and no secrets in code. Try the remote-state project.</p>',
            scene: framesScene('Production Terraform', 'right', [{ t: 'variables', s: 'reuse', c: 'k0' }, { t: 'modules', s: 'package', c: 'k1' }, { t: 'remote state', s: 'collaborate', c: 'k2' }]) },
        ],
      },
    ],
    security: [
      /* ====================================================== TLS */
      {
        id: 'sec-tls', track: 'security', title: 'TLS & HTTPS', concept: 'encrypt in transit · the handshake', tryId: 1,
        intro: 'How HTTPS protects data on the wire, what the handshake actually does, and the guarantees you get.',
        steps: [
          { say: '<p>Plain <b>HTTP</b> sends everything as readable text. Anyone on the path — a café router, your ISP, an attacker — can read passwords and data, or quietly change them.</p>',
            scene: framesScene('HTTP: readable by anyone between', 'right', [{ t: 'client', s: 'login…', c: 'k0' }, { t: '👀 the path', s: 'reads & edits', c: 'k3' }, { t: 'server', s: '', c: 'k1' }]) },
          { say: '<p>Encryption uses <b>keys</b>. <b>Symmetric</b> crypto uses one shared secret key (fast). <b>Asymmetric</b> crypto uses a public/private key <i>pair</i> — anyone can encrypt with the public key, only the private key decrypts. TLS cleverly uses both.</p>',
            scene: boxesScene('Two kinds of keys', [{ label: 'symmetric', items: [['one shared key', 'fast', 'k0']] }, { label: 'asymmetric', items: [['public + private', 'secure exchange', 'k1']] }]) },
          { say: '<p>The <b>TLS handshake</b>: the client says hello, the server presents its <b>certificate</b> (containing its public key), they use asymmetric crypto to safely agree on a fresh <b>session key</b>, then switch to fast symmetric encryption for the rest.</p>',
            scene: framesScene('The handshake, simplified', 'down', [
              { t: '1 · ClientHello', s: 'I want to talk securely', c: 'k0' }, { t: '2 · Certificate', s: 'server proves identity + public key', c: 'k1' }, { t: '3 · Key exchange', s: 'agree a session key', c: 'k2' }, { t: '4 · Encrypted data', s: 'fast symmetric from here', c: 'k3' },
            ]) },
          { say: '<p>Once up, TLS gives you <b>three guarantees</b> at once — a very common question:</p>',
            scene: framesScene('What TLS protects', 'right', [{ t: 'Confidentiality', s: 'encrypted', c: 'k0' }, { t: 'Integrity', s: 'tamper-evident', c: 'k1' }, { t: 'Authentication', s: 'right server', c: 'k2' }]) },
          { say: '<p>⚠️ Scope: TLS protects data <b>in transit only</b> — not data <b>at rest</b> on disk (that needs separate storage encryption). HTTPS is HTTP over TLS on port <b>443</b>; always use modern <b>TLS 1.2/1.3</b> (older SSL/TLS are broken).</p>',
            scene: boxesScene('In transit vs at rest', [{ label: 'TLS protects', items: [['the wire', 'in transit', 'ok']] }, { label: 'TLS does NOT', items: [['stored data', 'at rest', 'no']] }]) },
          { say: '<p><b>Recap.</b> HTTP is readable; <b>TLS</b> encrypts via a handshake that agrees a session key, then uses fast symmetric crypto · guarantees confidentiality, integrity, authentication · in transit only · HTTPS = TLS on 443, use 1.2/1.3. Try the TLS question.</p>',
            scene: framesScene('HTTPS in one line', 'right', [{ t: 'handshake', s: 'agree keys', c: 'k0' }, { t: 'encrypt', s: 'symmetric', c: 'k1' }, { t: 'trust', s: 'cert-verified', c: 'k2' }]) },
        ],
      },
      /* ====================================================== certificates */
      {
        id: 'sec-certs', track: 'security', title: 'Certificates & the chain of trust', concept: 'keys · CA · verification', tryId: 5,
        intro: 'How your client knows a server really is who it claims — certificates signed by a CA you already trust.',
        steps: [
          { say: '<p>Every server has a <b>key pair</b>: a <b>private key</b> it keeps secret, and a <b>public key</b> it shares. A <b>certificate</b> is a document that binds that public key to a domain name — plus who issued it and when it expires.</p>',
            scene: boxesScene('A certificate is a signed ID card.', [{ label: 'certificate', items: [['subject', 'bank.com', 'k0'], ['public key', '…', 'k1'], ['issuer (CA)', 'DigiCert', 'k2'], ['valid until', '2026', 'k3']] }]) },
          { say: '<p>Anyone could <i>claim</i> to be bank.com — so a <b>Certificate Authority (CA)</b> that your device already trusts <b>signs</b> the certificate with <i>its</i> private key. The CA vouches: “this public key really belongs to bank.com”.</p>',
            scene: framesScene('A trusted CA signs the cert', 'right', [{ t: 'CA (trusted)', s: 'signs with its key', c: 'k0' }, { t: 'server cert', s: 'for bank.com', c: 'k1' }]) },
          { say: '<p>Trust is a <b>chain</b>: your device ships with a few <b>root CAs</b>. Roots sign <b>intermediate</b> CAs, which sign server certs. Your client follows the chain up until it reaches a root it trusts.</p>',
            scene: framesScene('Chain of trust', 'down', [{ t: 'Root CA', s: 'pre-trusted on your device', c: 'k0' }, { t: 'Intermediate CA', s: 'signed by root', c: 'k1' }, { t: 'Server cert', s: 'signed by intermediate', c: 'k2' }]) },
          { say: '<p>On connect, the client <b>verifies</b> three things — any failure triggers the scary warning:</p>',
            scene: framesScene('The client checks…', 'right', [{ t: 'chain → root', s: 'trusted signer?', c: 'k0' }, { t: 'name match', s: 'cert = this site?', c: 'k1' }, { t: 'not expired', s: 'still valid?', c: 'k2' }]) },
          { say: '<p>⚠️ A <b>self-signed</b> cert (no CA) is fine for local testing but browsers reject it. Certs <b>expire</b> (auto-renew them!), and can be <b>revoked</b> early if a key leaks — checked via CRL/OCSP.</p>',
            scene: boxesScene('CA-signed vs self-signed', [{ label: 'CA-signed', items: [['browser', 'trusts', 'ok']] }, { label: 'self-signed', items: [['browser', 'warns', 'no']] }]) },
          { say: '<p><b>Recap.</b> server has a private/public key pair · a <b>cert</b> binds the public key to a domain · a trusted <b>CA</b> signs it, forming a <b>chain</b> to a root · client verifies chain + name + expiry · renew before expiry, revoke on compromise. Try the CA question.</p>',
            scene: framesScene('Trust, verified', 'right', [{ t: 'CA signs', s: '', c: 'k0' }, { t: 'chain to root', s: '', c: 'k1' }, { t: 'client verifies', s: '', c: 'k2' }]) },
        ],
      },
      /* ====================================================== mTLS */
      {
        id: 'sec-mtls', track: 'security', title: 'mTLS — both sides prove it', concept: 'mutual auth · service identity', tryId: 3,
        intro: 'Normal TLS authenticates the server; mTLS authenticates the client too — ideal for service-to-service.',
        steps: [
          { say: '<p>In normal TLS, only the <b>server</b> proves who it is; the client stays anonymous. That’s right for a public website — users don’t have certificates.</p>',
            scene: framesScene('TLS: one-way identity', 'right', [{ t: 'client', s: 'anonymous', c: 'dim' }, { t: '→', s: '', c: '' }, { t: 'server', s: 'shows cert', c: 'k1' }]) },
          { say: '<p><b>mTLS</b> (mutual TLS) adds the reverse: the <b>client also</b> presents a certificate. During the handshake, <b>both</b> sides verify each other before any data flows.</p>',
            scene: framesScene('mTLS: both sides show a cert', 'right', [{ t: 'service A', s: 'client cert', c: 'k0' }, { t: '↔ verify ↔', s: '', c: '' }, { t: 'service B', s: 'server cert', c: 'k1' }]) },
          { say: '<p>This gives every workload a cryptographic <b>identity</b>. A request arriving without a valid client cert is simply <b>rejected</b> — there’s no shared password or API key to steal or leak.</p>',
            scene: boxesScene('Identity per service.', [{ label: 'valid client cert', items: [['allowed', '✓', 'ok']] }, { label: 'no / bad cert', items: [['rejected', '✗', 'no']] }]) },
          { say: '<p>It’s the backbone of <b>service-to-service</b> security and <b>service meshes</b>. Standards like <b>SPIFFE</b> give each workload a verifiable identity document (SVID) and rotate the short-lived certs automatically.</p>',
            scene: framesScene('Where mTLS shines', 'right', [{ t: 'service mesh', s: 'east-west traffic', c: 'k0' }, { t: 'zero trust', s: 'verify every hop', c: 'k1' }, { t: 'SPIFFE', s: 'workload identity', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> TLS authenticates the server; <b>mTLS authenticates both</b> · each service holds its own cert = its identity · no valid cert → rejected · ideal for internal, zero-trust traffic. Try the mTLS question.</p>',
            scene: framesScene('One-way vs mutual', 'right', [{ t: 'TLS', s: 'server only', c: 'k1' }, { t: 'mTLS', s: 'both sides', c: 'k0' }]) },
        ],
      },
      /* ====================================================== tokens */
      {
        id: 'sec-tokens', track: 'security', title: 'Tokens: JWT & OAuth', concept: 'authN vs authZ · bearer · claims', tryId: 11,
        intro: 'How a caller proves identity on every request without resending a password — and how services get tokens.',
        steps: [
          { say: '<p>Two words people confuse. <b>Authentication (authN)</b> = <i>who are you?</i> <b>Authorization (authZ)</b> = <i>what are you allowed to do?</i> A token usually carries both.</p>',
            scene: boxesScene('authN vs authZ', [{ label: 'authentication', items: [['who are you?', 'identity', 'k0']] }, { label: 'authorization', items: [['allowed to?', 'permissions', 'k1']] }]) },
          { say: '<p>After authenticating once, the caller gets a <b>token</b> and sends it on <b>every</b> request in a header: <code>Authorization: Bearer &lt;token&gt;</code>. “Bearer” means whoever holds it can use it — so treat it like a password.</p>',
            scene: framesScene('Carry a token, not a password', 'right', [{ t: 'auth once', s: 'get token', c: 'k0' }, { t: 'each request', s: 'Bearer token', c: 'k1' }, { t: 'API', s: 'checks it', c: 'k2' }]) },
          { say: '<p>A <b>JWT</b> is a <i>self-contained, signed</i> token with three dot-separated parts: <code>header.payload.signature</code>. The payload holds <b>claims</b> — who (<code>sub</code>), issued by (<code>iss</code>), for whom (<code>aud</code>), expires (<code>exp</code>), and scopes.</p>',
            code: { lang: 'sql', lines: ['eyJhbGciOi...   .   eyJzdWIiOi...   .   SflKxwRJ...', '   header       .      payload       .    signature'], hi: [1] },
            scene: boxesScene('A JWT carries verifiable claims.', [{ label: 'payload (claims)', items: [['sub', 'service-a', 'k0'], ['aud', 'orders-api', 'k1'], ['scope', 'read', 'k2'], ['exp', '10:45', 'k3']] }]) },
          { say: '<p>The <b>signature</b> is what makes it trustworthy. The server recomputes it with the issuer’s key — if it matches, the claims are genuine and untampered. The payload is only <i>encoded</i> (readable), not encrypted, so never put secrets in it.</p>',
            scene: framesScene('Verify the signature', 'right', [{ t: 'recompute sig', s: 'with issuer key', c: 'k0' }, { t: 'matches?', s: 'trust claims', c: 'k1' }, { t: 'no match', s: 'reject', c: 'k3' }]) },
          { say: '<p>Where do service tokens come from? <b>OAuth 2.0 client-credentials</b>: a service presents its id+secret to an <b>auth server</b>, gets a short-lived token, then calls the API with it — no human, no shared password spread everywhere.</p>',
            scene: framesScene('Machine-to-machine OAuth', 'right', [{ t: 'service', s: 'id + secret', c: 'k0' }, { t: 'auth server', s: 'issues token', c: 'k1' }, { t: 'API', s: 'accepts token', c: 'k2' }]) },
          { say: '<p>⚠️ Always <b>verify before trusting</b>: check the <b>signature</b>, the <b>expiry</b> (short-lived + refresh), and the <b>audience</b> (is this token meant for <i>me</i>?). A valid-looking token isn’t valid until you’ve checked it.</p>',
            scene: framesScene('Never trust an unchecked token', 'right', [{ t: 'signature', s: 'genuine?', c: 'k0' }, { t: 'expiry', s: 'still valid?', c: 'k1' }, { t: 'audience', s: 'for me?', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> authN (who) vs authZ (what) · a <b>bearer token</b> rides every request · a <b>JWT</b> = header.payload.signature with claims; verify the signature, expiry and audience · services get tokens via <b>OAuth client-credentials</b>. Try the OAuth question.</p>',
            scene: framesScene('Token lifecycle', 'right', [{ t: 'obtain', s: 'OAuth', c: 'k0' }, { t: 'present', s: 'Bearer', c: 'k1' }, { t: 'verify', s: 'sig/exp/aud', c: 'k2' }]) },
        ],
      },
      /* ====================================================== zero trust */
      {
        id: 'sec-zero', track: 'security', title: 'Zero trust & least privilege', concept: 'verify every call · minimal access', tryId: 4,
        intro: 'The modern mindset: trust nothing by default, verify every request, and grant the minimum.',
        steps: [
          { say: '<p>The old <b>perimeter</b> model trusted anything <i>inside</i> the network (“castle and moat”). The flaw: breach the wall once, and the attacker can reach <b>everything</b> inside freely.</p>',
            scene: boxesScene('Flat internal trust = one breach spreads.', [{ label: 'inside = trusted', items: [['one breach', 'reaches all', 'no']] }]) },
          { say: '<p><b>Zero trust</b> flips the default to “never trust, always verify”. Three principles: <b>verify explicitly</b> (every call), <b>least privilege</b> (minimal access), <b>assume breach</b> (limit the blast radius).</p>',
            scene: framesScene('Zero-trust principles', 'right', [{ t: 'verify explicitly', s: 'authN + authZ', c: 'k0' }, { t: 'least privilege', s: 'minimal access', c: 'k1' }, { t: 'assume breach', s: 'contain it', c: 'k2' }]) },
          { say: '<p>So <b>every</b> request — inside the network or out — must authenticate and be authorized, based on <b>identity</b> (mTLS, tokens), not on where it came from.</p>',
            scene: framesScene('Verify every single call', 'right', [{ t: 'request', s: 'who are you?', c: 'k0' }, { t: 'authN + authZ', s: 'prove + allow', c: 'k1' }, { t: 'then serve', s: '', c: 'k2' }]) },
          { say: '<p><b>Least privilege</b> in practice: each service/role gets <i>only</i> the permissions it needs — read this bucket, not delete all users. Prefer <b>short-lived</b> credentials over static keys, and keep secrets in a manager, not in code.</p>',
            scene: boxesScene('Grant the minimum.', [{ label: 'service A', items: [['read orders', '✓', 'ok'], ['delete users', '✗', 'no']] }]) },
          { say: '<p><b>Recap.</b> perimeter trust fails → <b>zero trust</b>: verify explicitly, least privilege, assume breach · authorize every call by identity · short-lived creds + a secrets manager. Try the API-keys question.</p>',
            scene: framesScene('Modern security posture', 'right', [{ t: 'zero trust', s: 'verify all', c: 'k0' }, { t: 'least privilege', s: 'minimal', c: 'k1' }, { t: 'assume breach', s: 'contain', c: 'k2' }]) },
        ],
      },
    ],
    ai: [
      /* ====================================================== what is ML */
      {
        id: 'ai-ml', track: 'ai', title: 'What is machine learning?', concept: 'learn from data · train vs predict', tryId: 1,
        intro: 'How a model learns a pattern from examples instead of being hand-programmed with rules.',
        steps: [
          { say: '<p>Traditional code is hand-written <b>rules</b>: if this, do that. <b>Machine learning</b> flips it — you provide <b>examples</b> and the algorithm learns the rule itself. Great when the rules are too fuzzy to write (spam, images, language).</p>',
            scene: boxesScene('Rules vs learning', [{ label: 'traditional', items: [['you write', 'the rules', 'k0']] }, { label: 'ML', items: [['data teaches', 'the rules', 'k1']] }]) },
          { say: '<p>Three families. <b>Supervised</b>: labelled examples (input → known answer). <b>Unsupervised</b>: no labels, find structure (clusters). <b>Reinforcement</b>: learn by trial, reward and error.</p>',
            scene: framesScene('Kinds of learning', 'right', [{ t: 'supervised', s: 'labelled', c: 'k0' }, { t: 'unsupervised', s: 'find structure', c: 'k1' }, { t: 'reinforcement', s: 'reward', c: 'k2' }]) },
          { say: '<p>In supervised learning you turn each example into <b>features</b> (the inputs the model sees) and a <b>label</b> (the answer). The model’s job is to map features → label.</p>',
            scene: boxesScene('Features in, label out.', [{ label: 'training data', items: [['🐶 pixels', '"dog"', 'k0'], ['🐱 pixels', '"cat"', 'k1']] }]) },
          { say: '<p><b>Training</b> = tuning the model’s internal <b>parameters</b> to reduce a <b>loss</b> (how wrong it is). <b>Gradient descent</b> nudges the parameters a little, again and again, downhill toward fewer mistakes.</p>',
            scene: framesScene('Training loop', 'right', [{ t: 'predict', s: 'guess', c: 'k0' }, { t: 'measure loss', s: 'how wrong', c: 'k1' }, { t: 'adjust params', s: 'downhill', c: 'k2' }]) },
          { say: '<p>The trained model is just those learned parameters. <b>Inference</b> = using it on new, unseen inputs. A good model <b>generalises</b> — it works beyond the exact examples it trained on.</p>',
            scene: framesScene('Predict on new input', 'right', [{ t: 'new photo', s: 'unseen', c: 'k0' }, { t: 'model', s: 'learned params', c: 'k1' }, { t: '"dog" 92%', s: 'prediction', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> ML learns rules from data · supervised (labels) / unsupervised (structure) / reinforcement (reward) · features → label · training minimises a loss via gradient descent · inference = predict on new data; the goal is to <b>generalise</b>. Try the ML question.</p>',
            scene: framesScene('The ML pipeline', 'right', [{ t: 'data', s: '', c: 'k0' }, { t: 'train', s: '', c: 'k1' }, { t: 'predict', s: '', c: 'k2' }]) },
        ],
      },
      /* ====================================================== overfitting */
      {
        id: 'ai-overfit', track: 'ai', title: 'Overfitting, splits & metrics', concept: 'generalise · validate · measure honestly', tryId: 2,
        intro: 'Why a model can look perfect yet be useless, and how to measure it honestly.',
        steps: [
          { say: '<p><b>Overfitting</b>: the model <i>memorises</i> the training data instead of learning the pattern. Near-perfect on what it saw, then it flops on anything new. The opposite, <b>underfitting</b>, is too simple to capture the pattern at all.</p>',
            scene: boxesScene('Great on seen data, bad on new = overfit.', [{ label: 'training', items: [['accuracy', '99%', 'ok']] }, { label: 'new data', items: [['accuracy', '60%', 'no']] }]) },
          { say: '<p>To catch it, <b>split</b> the data into three. <b>Train</b> to learn, <b>validation</b> to tune choices, and a <b>test</b> set judged <i>once</i> on data the model has never seen — your honest estimate.</p>',
            scene: framesScene('Three splits, three jobs', 'right', [{ t: 'train', s: 'learn', c: 'k0' }, { t: 'validation', s: 'tune', c: 'k1' }, { t: 'test', s: 'final judge', c: 'k2' }]) },
          { say: '<p>Two tools against overfitting: <b>cross-validation</b> (rotate which slice is held out, average the scores) and <b>regularization</b> (penalise over-complex models so they stay simpler and generalise).</p>',
            scene: boxesScene('Keep it honest & simple', [{ label: 'cross-validation', items: [['rotate folds', 'robust score', 'k0']] }, { label: 'regularization', items: [['penalise complexity', 'simpler model', 'k1']] }]) },
          { say: '<p>⚠️ <b>Accuracy can lie.</b> If 99% of emails are “not spam”, a model that always says “not spam” is 99% accurate yet catches zero spam. On imbalanced data you need better metrics.</p>',
            scene: boxesScene('The accuracy trap', [{ label: 'always "not spam"', items: [['accuracy', '99%', 'hl'], ['spam caught', '0', 'no']] }]) },
          { say: '<p>Use <b>precision</b> (of the ones I flagged, how many were right?), <b>recall</b> (of the real ones, how many did I catch?), and <b>F1</b> (their balance). A <b>confusion matrix</b> lays out true/false positives and negatives.</p>',
            scene: framesScene('Honest metrics', 'right', [{ t: 'precision', s: 'flagged → right', c: 'k0' }, { t: 'recall', s: 'real → caught', c: 'k1' }, { t: 'F1', s: 'balance', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> overfit = memorise (bad on new); underfit = too simple · train/validation/test + cross-validation; regularize for simplicity · judge on unseen data · use precision/recall/F1 on imbalanced data, not raw accuracy. Try the overfitting question.</p>',
            scene: framesScene('Evaluate honestly', 'right', [{ t: 'split', s: 'hold out', c: 'k0' }, { t: 'test unseen', s: 'estimate', c: 'k1' }, { t: 'right metric', s: 'not accuracy', c: 'k2' }]) },
        ],
      },
      /* ====================================================== LLMs */
      {
        id: 'ai-llm', track: 'ai', title: 'Inside an LLM', concept: 'tokens · next-token · context · sampling', tryId: 12,
        intro: 'What a large language model reads, how it generates, and the dials that shape its output.',
        steps: [
          { say: '<p>An <b>LLM</b> doesn’t read letters or whole words — it reads <b>tokens</b>, which are common word-pieces. “unbelievable” might split into <code>un · believ · able</code>. (A rough rule: ~¾ of a word per token in English.)</p>',
            scene: boxesScene('Text is chopped into tokens.', [{ label: '"unbelievable"', items: [['1', 'un', 'k0'], ['2', 'believ', 'k1'], ['3', 'able', 'k2']] }]) },
          { say: '<p>Each token becomes a <b>vector</b> (an embedding), and the model’s <b>attention</b> mechanism lets every token “look at” the others to understand context — that’s the Transformer’s core trick.</p>',
            scene: framesScene('How it reads', 'right', [{ t: 'tokens', s: 'word pieces', c: 'k0' }, { t: 'embeddings', s: 'as vectors', c: 'k1' }, { t: 'attention', s: 'relate them', c: 'k2' }]) },
          { say: '<p>Generation is simply <b>predicting the next token</b>, over and over, each time feeding its own output back in. All “writing” is a loop of next-token predictions.</p>',
            scene: framesScene('Predict the next token, repeat', 'right', [{ t: '“The cat”', s: 'so far', c: 'k0' }, { t: 'predict', s: '→ “sat”', c: 'k1' }, { t: 'feed back', s: 'repeat', c: 'k2' }]) },
          { say: '<p>The model outputs a <b>probability</b> for every possible next token. <b>Sampling dials</b> shape the choice: <b>temperature</b> (0 = focused/deterministic, high = creative/random) and <b>top-p</b> (only sample from the most likely options).</p>',
            scene: boxesScene('Same model, different dials.', [{ label: 'temperature 0', items: [['output', 'focused', 'ok']] }, { label: 'temperature 1+', items: [['output', 'creative', 'hl']] }]) },
          { say: '<p>The <b>context window</b> is how many tokens it can “see” at once — your <b>prompt</b> (often a system message + user message) <i>plus</i> its answer. Overflow and the oldest text falls out of view.</p>',
            scene: boxesScene('A fixed token budget.', [{ label: 'context window', items: [['prompt + reply', 'must fit', 'ok'], ['overflow', 'oldest dropped', 'no']] }]) },
          { say: '<p>⚠️ Because it predicts <i>plausible</i> text, an LLM can <b>hallucinate</b> — state wrong things confidently. It has no built-in access to facts or your data; that’s what RAG and tools are for.</p>',
            scene: framesScene('Key LLM facts', 'right', [{ t: 'tokens', s: 'the units', c: 'k0' }, { t: 'context', s: 'what it sees', c: 'k1' }, { t: 'can hallucinate', s: 'verify', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> LLMs read <b>tokens</b>, embed them, use <b>attention</b> for context · generate by predicting the next token in a loop · <b>temperature/top-p</b> shape randomness · the <b>context window</b> is a token budget · they can hallucinate. Try the context-window question.</p>',
            scene: framesScene('The LLM loop', 'right', [{ t: 'tokenise', s: '', c: 'k0' }, { t: 'predict next', s: '', c: 'k1' }, { t: 'sample', s: '', c: 'k2' }]) },
        ],
      },
      /* ====================================================== embeddings */
      {
        id: 'ai-embed', track: 'ai', title: 'Embeddings & vector search', concept: 'meaning as vectors · similarity', tryId: 5,
        intro: 'Turn text into numbers that capture meaning, so you can search by meaning, not keywords.',
        steps: [
          { say: '<p>An <b>embedding</b> turns a piece of text into a <b>vector</b> — a long list of numbers that captures its <i>meaning</i>, produced by a model trained for exactly that.</p>',
            scene: boxesScene('Text → a vector of numbers.', [{ label: '"happy dog"', items: [['vector', '[0.8, -0.2, 0.5, …]', 'k0']] }]) },
          { say: '<p>The magic: similar <b>meanings</b> land <b>close together</b> in that number space, even with no shared words. “happy dog” sits near “joyful puppy”, far from “tax return”.</p>',
            scene: framesScene('Distance = (dis)similarity', 'right', [{ t: '“happy dog”', s: '', c: 'k0' }, { t: '↔ near ↔', s: '', c: '' }, { t: '“joyful puppy”', s: '', c: 'k1' }]) },
          { say: '<p>You measure closeness with a distance like <b>cosine similarity</b> (the angle between vectors). So “search” becomes “find the <b>nearest vectors</b>” — semantic search, not keyword match.</p>',
            scene: boxesScene('Closeness score', [{ label: 'query vs doc A', items: [['cosine', '0.91', 'ok']] }, { label: 'query vs doc B', items: [['cosine', '0.12', 'no']] }]) },
          { say: '<p>A <b>vector database</b> stores millions of embeddings and finds the closest ones fast using an <b>ANN index</b> (approximate nearest-neighbour) — you don’t compare against every vector one by one.</p>',
            scene: framesScene('Semantic search at scale', 'right', [{ t: 'query → vector', s: 'embed', c: 'k0' }, { t: 'vector DB', s: 'ANN index', c: 'k1' }, { t: 'top matches', s: 'by meaning', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> embeddings = meaning as a vector · similar meaning → nearby vectors · measure with cosine similarity · a <b>vector DB + ANN index</b> makes semantic search fast. This is the retrieval engine behind RAG. Try the embeddings question.</p>',
            scene: framesScene('Meaning-based retrieval', 'right', [{ t: 'embed', s: 'to vectors', c: 'k0' }, { t: 'compare', s: 'cosine', c: 'k1' }, { t: 'retrieve', s: 'nearest', c: 'k2' }]) },
        ],
      },
      /* ====================================================== RAG */
      {
        id: 'ai-rag', track: 'ai', title: 'RAG: give the model an open book', concept: 'ingest · retrieve · augment · generate', tryId: 9,
        intro: 'Feed the model your own fresh documents so it answers grounded in facts — the end-to-end pipeline.',
        steps: [
          { say: '<p>An LLM only knows what it was trained on — not your private docs, not today’s news — and it can <b>hallucinate</b>. <b>RAG</b> (Retrieval-Augmented Generation) fixes this by giving it the right documents at answer time.</p>',
            scene: boxesScene('The gap RAG fills.', [{ label: 'LLM alone', items: [['your data?', 'no', 'no'], ['fresh facts?', 'no', 'no']] }]) },
          { say: '<p><b>Build the knowledge base (offline).</b> Take your documents, split them into <b>chunks</b>, turn each chunk into an <b>embedding</b>, and store them in a <b>vector database</b>.</p>',
            scene: framesScene('Ingestion pipeline', 'right', [{ t: 'documents', s: 'PDFs, wiki…', c: 'k0' }, { t: 'chunk', s: 'split up', c: 'k1' }, { t: 'embed → store', s: 'vector DB', c: 'k2' }]) },
          { say: '<p><b>R — Retrieve (at query time).</b> Embed the user’s question and pull the most relevant chunks from the vector DB (often re-ranked for quality).</p>',
            scene: framesScene('Retrieve the right context', 'right', [{ t: 'question', s: 'embed it', c: 'k0' }, { t: 'vector search', s: 'nearest chunks', c: 'k1' }, { t: 'rerank', s: 'best on top', c: 'k2' }]) },
          { say: '<p><b>A — Augment, G — Generate.</b> Paste those chunks into the prompt as <b>context</b>, then the LLM answers <i>grounded</i> in them — and can <b>cite</b> which chunk each fact came from.</p>',
            scene: framesScene('Augment → Generate', 'right', [{ t: 'chunks', s: 'as context', c: 'k0' }, { t: 'prompt + context', s: 'augment', c: 'k1' }, { t: 'grounded answer', s: '+ citations', c: 'k2' }]) },
          { say: '<p>Why it wins: <b>fewer hallucinations</b> (answers tied to real text), <b>fresh & private</b> knowledge without retraining, and <b>traceability</b> via citations. Quality is measured by <b>faithfulness</b> (did the answer stick to the sources?).</p>',
            scene: boxesScene('RAG vs plain LLM', [{ label: 'plain LLM', items: [['may invent', 'answers', 'no']] }, { label: 'RAG', items: [['grounded + cited', 'answers', 'ok']] }]) },
          { say: '<p><b>Recap.</b> RAG = ingest (chunk → embed → store) then at query time <b>Retrieve</b> relevant chunks → <b>Augment</b> the prompt → <b>Generate</b> a grounded, cited answer · cuts hallucination, adds fresh/private knowledge · judged by faithfulness. Try the RAG question.</p>',
            scene: framesScene('The RAG pipeline', 'right', [{ t: 'ingest', s: 'chunk+embed', c: 'k0' }, { t: 'retrieve', s: 'search', c: 'k1' }, { t: 'generate', s: 'grounded', c: 'k2' }]) },
        ],
      },
    ],
  };

  /* ================================================================= state */
  const KEY = 'dojo.learn.v1';
  let store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })();
  store.done = store.done || {};
  if (typeof store.voice !== 'boolean') store.voice = true;         // narrate aloud by default
  store.speed = Math.min(1.8, Math.max(0.6, Number(store.speed) || 1));   // tutorial speed (0.6–1.8×)
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) { /* ignore */ } };
  const markDone = (id) => { if (!store.done[id]) { store.done[id] = true; save(); } };

  let lesson = null, step = 0, autoTimer = null, lastTrack = 'sql', autoplay = false, navToken = 0;

  /* ---- narration (Web Speech, prefers a female voice) + pacing ---- */
  const synth = (typeof window !== 'undefined' && window.speechSynthesis) ? window.speechSynthesis : null;
  let voices = [], voice = null;
  function loadVoices() {
    if (!synth) return;
    voices = synth.getVoices() || [];
    const en = voices.filter((v) => /^en[-_]?/i.test(v.lang || ''));
    const list = en.length ? en : voices;
    const femName = /(female|woman|samantha|victoria|zira|susan|karen|moira|tessa|fiona|serena|allison|\bava\b|joanna|salli|kendra|kimberly|\bamy\b|\bemma\b|nicky|aria|jenny|sonia|libby|\bzoe\b|\bnora\b|\beva\b|google uk english female|google us english|siri)/i;
    const maleName = /(\bmale\b|\bman\b|david|mark|george|james|daniel|\bfred\b|\balex\b|\bguy\b|\bryan\b|\bbrian\b|\btom\b|google uk english male|arthur|oliver)/i;
    const natural = /(natural|neural|online|premium|enhanced|siri|google)/i;  // network/neural voices sound far less robotic
    const robotic = /(espeak|pico|compact|\bmbrola\b|festival)/i;
    const score = (v) => {
      let s = 0; const n = v.name || '';
      if (femName.test(n)) s += 6; if (maleName.test(n)) s -= 10;
      if (natural.test(n)) s += 6;           // "(Natural)" / Online / Google / Siri
      if (v.localService === false) s += 5;  // network = smoother, less robotic
      if (robotic.test(n)) s -= 6;
      if (/^en[-_]?us/i.test(v.lang || '')) s += 1; else if (/^en[-_]?gb/i.test(v.lang || '')) s += 1;
      return s;
    };
    const prev = voice;
    voice = list.slice().sort((a, b) => score(b) - score(a))[0] || null;
    // if a lesson is open and we just upgraded to a better voice, re-read the step
    if (voice && prev !== voice && lesson && store.voice && typeof document !== 'undefined' && !$('#learnRoot').classList.contains('hidden')) narrate(navToken);
  }
  if (synth) { loadVoices(); try { synth.onvoiceschanged = loadVoices; } catch (_) { /* ignore */ } }
  // Turn narration HTML into clean, speech-friendly text (no tags, symbols or emoji said aloud).
  const plain = (html) => String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;|&gt;/g, ' ').replace(/&amp;/g, ' and ')
    .replace(/[·•]/g, ', ').replace(/×/g, ' times ')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}\u{2022}\u{25A0}-\u{25FF}\u{2190}-\u{21FF}]/gu, ' ')
    .replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
  function synthCancel() { if (synth) { try { synth.cancel(); } catch (_) { /* ignore */ } } }
  function speak(text, onEnd) {
    if (!synth || !store.voice || !text) return false;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) { u.voice = voice; u.lang = voice.lang || 'en-US'; } else u.lang = 'en-US';
      u.rate = Math.min(1.8, Math.max(0.6, (Number(store.speed) || 1) * 0.98)); // a touch slower reads more naturally
      u.pitch = 1.0;
      if (onEnd) u.onend = onEnd;
      synth.speak(u);
      return true;
    } catch (_) { return false; }
  }
  const clearTimers = () => { if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; } };
  function estMs(text, spoke) { const sp = Number(store.speed) || 1; return Math.round((spoke ? Math.max(3200, text.length * 62) : 3800) / sp); }
  function narrate(token) {
    const text = plain(lesson.steps[step].say);
    const spoke = speak(text, () => { if (token === navToken && autoplay) autoNext(token); });
    if (autoplay) { clearTimers(); autoTimer = setTimeout(() => { if (token === navToken) autoNext(token); }, estMs(text, spoke)); }
  }
  function autoNext(token) {
    if (token !== navToken || !autoplay) return;
    if (step >= lesson.steps.length - 1) { stopAuto(); return; }
    go(1);
  }
  function setPlayBtn() { const b = $('#lvPlay'); if (b) { b.textContent = autoplay ? '⏸ Pause' : '▶ Auto-play'; b.classList.toggle('on', autoplay); } }
  function toggleAuto() {
    autoplay = !autoplay; setPlayBtn(); clearTimers();
    if (autoplay) { const token = navToken; autoTimer = setTimeout(() => { if (token === navToken) autoNext(token); }, estMs(plain(lesson.steps[step].say), synth && synth.speaking)); }
  }
  function stopAuto() { autoplay = false; clearTimers(); setPlayBtn(); }

  /* ================================================================= shell */
  function open() { $('#learnRoot').classList.remove('hidden'); document.body.classList.add('learn-open'); renderHome(); }
  function close() { stopAuto(); synthCancel(); $('#learnRoot').classList.add('hidden'); document.body.classList.remove('learn-open'); lesson = null; }

  function renderHome() {
    stopAuto(); synthCancel(); lesson = null;
    const total = TRACKS.reduce((n, t) => n + LESSONS[t.key].length, 0);
    const done = Object.keys(store.done).length;
    $('#learnRoot').innerHTML = `
      <div class="lv-wrap lv-home">
        <button class="lv-x" id="lvClose" title="Close (Esc)">✕</button>
        <div class="lv-hero">
          <div class="lv-logo">🎓 Interactive Study</div>
          <div class="lv-tag">Your pocket professor. Watch each hard function happen step by step, then go pass the question.</div>
          <div class="lv-prog">${done} / ${total} lessons explored</div>
        </div>
        ${TRACKS.map((t) => `
          <div class="lv-sec">
            <div class="lv-sec-h"><span class="lv-ic">${t.icon}</span> ${esc(t.label)}</div>
            <div class="lv-cards">
              ${LESSONS[t.key].map((L) => `
                <button class="lv-card" data-track="${t.key}" data-id="${L.id}">
                  <span class="lv-ct">${esc(L.title)} ${store.done[L.id] ? '<span class="lv-chk">✓</span>' : ''}</span>
                  <span class="lv-cc">${esc(L.concept)}</span>
                  <span class="lv-cg">${esc(L.intro)}</span>
                </button>`).join('')}
            </div>
          </div>`).join('')}
        <div class="lv-foot">Tip: these lessons mirror the practice banks — each one ends with a question to try.</div>
      </div>`;
    $('#lvClose').onclick = close;
    $$('#learnRoot .lv-card').forEach((b) => b.onclick = () => startLesson(b.dataset.track, b.dataset.id));
  }

  function startLesson(track, id) {
    lastTrack = track;
    lesson = LESSONS[track].find((L) => L.id === id);
    if (!lesson) return renderHome();
    step = 0; renderStep();
  }

  /* ================================================================= player */
  function renderStep() {
    clearTimers(); synthCancel(); const token = ++navToken;
    const s = lesson.steps[step], n = lesson.steps.length;
    const last = step === n - 1;
    if (last) markDone(lesson.id);
    $('#learnRoot').innerHTML = `
      <div class="lv-wrap lv-play">
        <button class="lv-x" id="lvClose" title="Close (Esc)">✕</button>
        <button class="lv-back" id="lvBack">← Lessons</button>
        <div class="lv-top">
          <div class="lv-title">${esc(lesson.title)}</div>
          <div class="lv-dots">${lesson.steps.map((_, i) => `<span class="lv-dot ${i === step ? 'on' : ''} ${i < step ? 'past' : ''}" data-i="${i}"></span>`).join('')}</div>
        </div>
        <div class="lv-body">
          <div class="lv-teach">
            <div class="lv-say">${s.say}</div>
            ${s.code ? renderCode(s.code) : ''}
          </div>
          <div class="lv-stage" id="lvStage"></div>
        </div>
        <div class="lv-ctrl">
          <button class="lv-btn" id="lvPrev" ${step === 0 ? 'disabled' : ''}>← Back</button>
          <button class="lv-btn play" id="lvPlay">▶ Auto-play</button>
          <div class="lv-count">${step + 1} / ${n}</div>
          ${last
            ? `<button class="lv-btn primary" id="lvTry">✍️ Try a question →</button>`
            : `<button class="lv-btn primary" id="lvNext">Next →</button>`}
        </div>
        <div class="lv-opts">
          <button class="lv-opt ${store.voice ? 'on' : ''}" id="lvVoice" title="Narration (female voice)">${store.voice ? '🔊 Voice' : '🔇 Muted'}</button>
          <span class="lv-speed">
            <span class="lv-sl-ic">🐢</span>
            <input type="range" id="lvSpeed" min="0.6" max="1.8" step="0.1" value="${store.speed}" title="Narration & auto-play speed" aria-label="Tutorial speed">
            <span class="lv-sl-ic">🐇</span>
            <b id="lvSpeedVal">${store.speed.toFixed(1)}×</b>
          </span>
        </div>
      </div>`;
    $('#lvClose').onclick = close;
    $('#lvBack').onclick = renderHome;
    $('#lvPrev').onclick = () => go(-1);
    const nx = $('#lvNext'); if (nx) nx.onclick = () => go(1);
    $('#lvPlay').onclick = toggleAuto;
    const tr = $('#lvTry'); if (tr) tr.onclick = tryPractice;
    $$('#learnRoot .lv-dot').forEach((d) => d.onclick = () => { step = Number(d.dataset.i); renderStep(); });
    $('#lvVoice').onclick = () => { store.voice = !store.voice; save(); const b = $('#lvVoice'); b.textContent = store.voice ? '🔊 Voice' : '🔇 Muted'; b.classList.toggle('on', store.voice); if (store.voice) narrate(navToken); else synthCancel(); };
    const sp = $('#lvSpeed'), spVal = $('#lvSpeedVal');
    sp.oninput = () => { store.speed = Number(sp.value); spVal.textContent = store.speed.toFixed(1) + '×'; save(); };   // live label + pacing
    sp.onchange = () => { if (store.voice) narrate(navToken); };   // re-read at the new rate on release
    setPlayBtn();
    renderScene(s.scene);
    narrate(token);
  }

  function go(d) {
    const n = lesson.steps.length;
    const t = step + d;
    if (t < 0 || t >= n) { if (t >= n) stopAuto(); return; }
    step = t; renderStep();
  }
  function tryPractice() {
    const track = lesson.track, id = lesson.tryId;
    close();
    if (window.DojoPractice) window.DojoPractice(track, id);
  }

  /* ================================================================= code + scenes */
  function renderCode(code) {
    const lang = code.lang === 'py' ? 'python' : 'sql';
    const hi = new Set(code.hi || []);
    return `<pre class="lv-code lang-${lang}">${code.lines.map((ln, i) =>
      `<span class="lv-ln ${hi.has(i) ? 'hi' : ''}">${esc(ln) || ' '}</span>`).join('\n')}</pre>`;
  }

  function renderScene(scene) {
    const st = $('#lvStage'); if (!st) return;
    let html = '';
    if (scene.kind === 'tables') html = sceneTables(scene);
    else if (scene.kind === 'boxes') html = sceneBoxes(scene);
    else if (scene.kind === 'frames') html = sceneFrames(scene);
    st.innerHTML = html;
    // trigger enter animation
    requestAnimationFrame(() => st.classList.remove('in'));
    st.classList.add('in');
    requestAnimationFrame(() => st.classList.add('shown'));
  }

  const cell = (c) => Array.isArray(c) ? { v: c[0], c: c[1] || '' } : { v: c, c: '' };
  function sceneTables(scene) {
    const tbl = (t) => `
      <div class="lv-tbl ${t.build ? 'build' : ''}">
        <div class="lv-tt">${esc(t.title)}</div>
        <table><thead><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${t.rows.map((r, ri) => `<tr style="--i:${ri}">${r.map((cc) => { const x = cell(cc); return `<td class="${x.c}">${esc(x.v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>
        ${t.note ? `<div class="lv-note">${esc(t.note)}</div>` : ''}
      </div>`;
    return `${scene.cap ? `<div class="lv-cap">${esc(scene.cap)}</div>` : ''}<div class="lv-tables">${scene.tables.map(tbl).join('<span class="lv-join">→</span>')}</div>`;
  }
  function sceneBoxes(scene) {
    const grp = (g) => {
      if (g.mono) return `<div class="lv-grp"><div class="lv-gl">${esc(g.label)}</div><pre class="lv-console">${g.items.map(esc).join('\n')}</pre></div>`;
      const item = (it) => { const a = Array.isArray(it) ? it : [null, it, '']; const [k, v, c] = a; return `<div class="lv-vbox ${c || ''}">${k != null && k !== '' ? `<span class="lv-k">${esc(k)}</span>` : ''}<span class="lv-v">${esc(v)}</span></div>`; };
      return `<div class="lv-grp"><div class="lv-gl">${esc(g.label)}</div><div class="lv-items">${g.items.map(item).join('')}</div>${g.note ? `<div class="lv-note">${esc(g.note)}</div>` : ''}</div>`;
    };
    return `${scene.cap ? `<div class="lv-cap">${esc(scene.cap)}</div>` : ''}<div class="lv-boxes">${scene.groups.map(grp).join('')}</div>`;
  }
  function sceneFrames(scene) {
    const arrow = scene.dir === 'right' ? '→' : '↓';
    return `${scene.cap ? `<div class="lv-cap">${esc(scene.cap)}</div>` : ''}
      <div class="lv-frames ${scene.dir}">${scene.frames.map((f, i) => `
        <div class="lv-frame ${f.c || ''} ${f.active ? 'active' : ''}" style="--i:${i}"><div class="lv-ft">${esc(f.t)}</div>${f.s ? `<div class="lv-fs">${esc(f.s)}</div>` : ''}</div>
        ${i < scene.frames.length - 1 ? `<span class="lv-arrow">${arrow}</span>` : ''}`).join('')}</div>`;
  }

  /* ================================================================= boot */
  function init() {
    const btn = $('#btnLearn'); if (btn) btn.onclick = open;
    document.addEventListener('keydown', (e) => {
      if ($('#learnRoot').classList.contains('hidden')) return;
      if (e.key === 'Escape') { if (lesson) renderHome(); else close(); }
      else if (lesson) { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); }
    });
    window.addEventListener('hashchange', () => { if (location.hash === '#learn') open(); });
    if (location.hash === '#learn') open();
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    root.DOJO_LESSONS = LESSONS;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = LESSONS; // for the validator
})(this);
