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
      /* ---------------------------------------------------------- SELECT / WHERE */
      {
        id: 'sql-select', track: 'sql', title: 'SELECT & WHERE', concept: 'pick columns · filter rows', tryId: 1,
        intro: 'The two things every query does: choose which columns you see, and which rows.',
        steps: [
          {
            say: '<p>Think of a table as a spreadsheet — one <b>row</b> per record, one <b>column</b> per field. Here is <code>employees</code>.</p>',
            code: { lang: 'sql', lines: ['SELECT * FROM employees;'], hi: [0] },
            scene: tablesScene('“*” means every column, and no filter means every row.', [
              T('employees', ['id', 'name', 'dept', 'salary'], [
                ['1', 'Alice', '1', '120'], ['2', 'Bob', '1', '100'], ['3', 'Cara', '2', '90'],
              ]),
            ]),
          },
          {
            say: '<p><b>SELECT</b> chooses the <i>columns</i>. Ask for just <code>name</code> and <code>salary</code> and the rest fall away.</p>',
            code: { lang: 'sql', lines: ['SELECT name, salary', 'FROM employees;'], hi: [0] },
            scene: tablesScene('Only the two named columns come back.', [
              T('employees', ['name', 'salary'], [
                [['Alice', 'hl'], ['120', 'hl']], [['Bob', 'hl'], ['100', 'hl']], [['Cara', 'hl'], ['90', 'hl']],
              ], { build: true }),
            ]),
          },
          {
            say: '<p><b>WHERE</b> chooses the <i>rows</i> — it keeps only the ones where the condition is true.</p>',
            code: { lang: 'sql', lines: ['SELECT name, salary', 'FROM employees', 'WHERE salary >= 100;'], hi: [2] },
            scene: tablesScene('Cara (90) fails the test and is dropped.', [
              T('employees', ['name', 'salary'], [
                [['Alice', 'ok'], ['120', 'ok']], [['Bob', 'ok'], ['100', 'ok']], [['Cara', 'no'], ['90', 'no']],
              ]),
            ]),
          },
          {
            say: '<p><b>ORDER BY</b> sorts the survivors; <b>LIMIT</b> keeps the first few. Put together: columns → filter → sort → slice.</p>',
            code: { lang: 'sql', lines: ['SELECT name, salary', 'FROM employees', 'WHERE salary >= 100', 'ORDER BY salary DESC', 'LIMIT 1;'], hi: [3, 4] },
            scene: tablesScene('Highest salary first, keep 1 → Alice.', [
              T('result', ['name', 'salary'], [[['Alice', 'new'], ['120', 'new']]], { build: true }),
            ]),
          },
          {
            say: '<p><b>Recap.</b> SELECT = which columns · WHERE = which rows · ORDER BY = sort · LIMIT = how many. You now have the skeleton every query is built on.</p>',
            scene: framesScene('The shape of a simple query', 'down', [
              { t: 'SELECT columns', s: 'what to show', c: 'k0' },
              { t: 'FROM table', s: 'where to read', c: 'k1' },
              { t: 'WHERE condition', s: 'which rows', c: 'k2' },
              { t: 'ORDER BY / LIMIT', s: 'sort & slice', c: 'k3' },
            ]),
          },
        ],
      },
      /* ---------------------------------------------------------- JOIN */
      {
        id: 'sql-join', track: 'sql', title: 'JOIN — combining tables', concept: 'INNER vs LEFT · matching keys', tryId: 38,
        intro: 'Data lives in separate tables. A JOIN stitches them back together on a shared key.',
        steps: [
          {
            say: '<p>Employees store a <code>dept</code> <b>id</b>, not the department name. The names live in a second table. We need to connect them.</p>',
            code: { lang: 'sql', lines: ['-- two separate tables', 'employees.dept  →  departments.id'], hi: [1] },
            scene: tablesScene('The shared key: employees.dept matches departments.id (same colours).', [
              T('employees', ['name', 'dept'], [['Alice', ['1', 'k0']], ['Bob', ['1', 'k0']], ['Cara', ['2', 'k1']], ['Dan', ['3', 'k2']]]),
              T('departments', ['id', 'name'], [[['1', 'k0'], 'Sales'], [['2', 'k1'], 'Eng']]),
            ]),
          },
          {
            say: '<p>An <b>INNER JOIN</b> matches rows where the keys are equal. Alice→1 finds <i>Sales</i>. Bob→1 also <i>Sales</i>.</p>',
            code: { lang: 'sql', lines: ['SELECT e.name, d.name AS dept', 'FROM employees e', 'JOIN departments d', '  ON e.dept = d.id;'], hi: [2, 3] },
            scene: tablesScene('Rows with matching colours pair up.', [
              T('employees', ['name', 'dept'], [[['Alice', 'ok'], ['1', 'k0']], [['Bob', 'ok'], ['1', 'k0']], ['Cara', ['2', 'k1']], [['Dan', 'no'], ['3', 'k2']]]),
              T('departments', ['id', 'name'], [[['1', 'k0'], ['Sales', 'ok']], [['2', 'k1'], 'Eng']]),
            ]),
          },
          {
            say: '<p>Each match becomes one result row, carrying columns from <b>both</b> tables. Cara→2 finds <i>Eng</i>.</p>',
            code: { lang: 'sql', lines: ['SELECT e.name, d.name AS dept', 'FROM employees e', 'JOIN departments d ON e.dept = d.id;'], hi: [0] },
            scene: tablesScene('The joined result, built row by row.', [
              T('result (INNER JOIN)', ['name', 'dept'], [
                [['Alice', 'new'], ['Sales', 'new']], [['Bob', 'new'], ['Sales', 'new']], [['Cara', 'new'], ['Eng', 'new']],
              ], { build: true, note: 'Dan → 3 had no matching department, so he is dropped.' }),
            ]),
          },
          {
            say: '<p>What if you must keep <i>everyone</i>, even without a match? Use <b>LEFT JOIN</b>: every left row stays, and missing right-side values become <code>NULL</code>.</p>',
            code: { lang: 'sql', lines: ['SELECT e.name, d.name AS dept', 'FROM employees e', 'LEFT JOIN departments d ON e.dept = d.id;'], hi: [2] },
            scene: tablesScene('Dan is kept; his department is NULL.', [
              T('result (LEFT JOIN)', ['name', 'dept'], [
                ['Alice', 'Sales'], ['Bob', 'Sales'], ['Cara', 'Eng'], [['Dan', 'new'], ['NULL', 'no']],
              ], { build: true }),
            ]),
          },
          {
            say: '<p><b>Recap & trap.</b> INNER = matches only. LEFT = keep all of the left, NULLs where no match. ⚠️ A one-to-many join <i>duplicates</i> rows — so a later <code>SUM()</code> can double-count; aggregate the “many” side first or use <code>COUNT(DISTINCT …)</code>.</p>',
            scene: framesScene('Choose your join', 'right', [
              { t: 'INNER JOIN', s: 'only matching rows', c: 'k0' },
              { t: 'LEFT JOIN', s: 'all left + NULLs', c: 'k1' },
            ]),
          },
        ],
      },
      /* ---------------------------------------------------------- GROUP BY */
      {
        id: 'sql-group', track: 'sql', title: 'GROUP BY & aggregates', concept: 'fold rows into summaries', tryId: 41,
        intro: 'When you want “per category” answers — count, sum, average — you group rows and summarise each group.',
        steps: [
          {
            say: '<p>Here are orders. We want <b>total revenue per customer</b> — many rows must fold into one row per customer.</p>',
            code: { lang: 'sql', lines: ['SELECT customer, amount FROM orders;'], hi: [0] },
            scene: tablesScene('Three customers, several orders each.', [
              T('orders', ['customer', 'amount'], [
                [['Amy', 'k0'], '30'], [['Amy', 'k0'], '20'], [['Ben', 'k1'], '50'], [['Amy', 'k0'], '10'], [['Ben', 'k1'], '40'],
              ]),
            ]),
          },
          {
            say: '<p><b>GROUP BY customer</b> bundles rows that share a value into one group. Same colour = same group.</p>',
            code: { lang: 'sql', lines: ['SELECT customer, ...', 'FROM orders', 'GROUP BY customer;'], hi: [2] },
            scene: tablesScene('Rows gather into groups by customer.', [
              T('orders (grouped)', ['customer', 'amount'], [
                [['Amy', 'k0'], ['30', 'k0']], [['Amy', 'k0'], ['20', 'k0']], [['Amy', 'k0'], ['10', 'k0']], [['Ben', 'k1'], ['50', 'k1']], [['Ben', 'k1'], ['40', 'k1']],
              ]),
            ]),
          },
          {
            say: '<p>Now an <b>aggregate</b> squashes each group to one value. <code>SUM(amount)</code> adds the group up; the result has one row per group.</p>',
            code: { lang: 'sql', lines: ['SELECT customer, SUM(amount) AS total', 'FROM orders', 'GROUP BY customer;'], hi: [0] },
            scene: tablesScene('Amy 30+20+10 = 60; Ben 50+40 = 90.', [
              T('result', ['customer', 'total'], [[['Amy', 'new'], ['60', 'new']], [['Ben', 'new'], ['90', 'new']]], { build: true }),
            ]),
          },
          {
            say: '<p>To filter <i>groups</i> (not rows) use <b>HAVING</b> — it runs after grouping. WHERE filters rows before; HAVING filters groups after.</p>',
            code: { lang: 'sql', lines: ['SELECT customer, SUM(amount) AS total', 'FROM orders', 'GROUP BY customer', 'HAVING SUM(amount) > 70;'], hi: [3] },
            scene: tablesScene('Only groups whose total passes stay.', [
              T('result', ['customer', 'total'], [[['Amy', 'no'], ['60', 'no']], [['Ben', 'ok'], ['90', 'ok']]], { note: 'Amy (60) is filtered out; Ben (90) remains.' }),
            ]),
          },
          {
            say: '<p><b>Recap.</b> GROUP BY = one row per group · COUNT/SUM/AVG summarise each group · HAVING filters groups (WHERE filters rows). Common aggregates: <code>COUNT(*)</code>, <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code>.</p>',
            scene: framesScene('Row filter vs group filter', 'down', [
              { t: 'WHERE', s: 'keeps/drops rows — runs first', c: 'k2' },
              { t: 'GROUP BY', s: 'folds rows into groups', c: 'k0' },
              { t: 'HAVING', s: 'keeps/drops groups — runs last', c: 'k1' },
            ]),
          },
        ],
      },
      /* ---------------------------------------------------------- Subqueries */
      {
        id: 'sql-subquery', track: 'sql', title: 'Subqueries', concept: 'a query inside a query', tryId: 45,
        intro: 'Sometimes you need an answer before you can ask the real question. A subquery computes that answer first.',
        steps: [
          {
            say: '<p>“Who earns above the <b>average</b>?” First we need the average — a value we don’t know yet. A subquery finds it.</p>',
            code: { lang: 'sql', lines: ['SELECT AVG(salary) FROM employees;'], hi: [0] },
            scene: tablesScene('The inner query runs first and returns one value.', [
              T('employees', ['name', 'salary'], [['Alice', '120'], ['Bob', '100'], ['Cara', '80']]),
              T('AVG(salary)', ['avg'], [[['100', 'hl']]], { build: true }),
            ]),
          },
          {
            say: '<p>That single value drops into the outer query’s <b>WHERE</b>. The outer query now reads <code>salary > 100</code>.</p>',
            code: { lang: 'sql', lines: ['SELECT name, salary', 'FROM employees', 'WHERE salary > (SELECT AVG(salary) FROM employees);'], hi: [2] },
            scene: tablesScene('The subquery (100) is substituted in.', [
              T('employees', ['name', 'salary'], [[['Alice', 'ok'], ['120', 'ok']], [['Bob', 'no'], ['100', 'no']], [['Cara', 'no'], ['80', 'no']]], { note: 'salary > 100 → only Alice.' }),
            ]),
          },
          {
            say: '<p>Subqueries live in three places: a single value in <b>WHERE/SELECT</b> (scalar), a list with <b>IN</b>, or a whole temporary table in <b>FROM</b> (a derived table).</p>',
            code: { lang: 'sql', lines: ["WHERE dept IN (SELECT id FROM departments WHERE region='EU')", '-- or a derived table:', 'FROM (SELECT dept, AVG(salary) a FROM employees GROUP BY dept) t'], hi: [0, 2] },
            scene: framesScene('Where a subquery can sit', 'right', [
              { t: 'in WHERE', s: 'a value / a list', c: 'k0' },
              { t: 'in SELECT', s: 'one value per row', c: 'k1' },
              { t: 'in FROM', s: 'a derived table', c: 'k2' },
            ]),
          },
          {
            say: '<p><b>Recap & trap.</b> The inner query runs first, then the outer uses its result. ⚠️ <code>NOT IN (…)</code> returns nothing if the list contains a <code>NULL</code> — prefer <code>NOT EXISTS</code> for “has no match”.</p>',
            scene: framesScene('Order of thinking', 'down', [
              { t: '1 · inner query', s: 'computes the answer', c: 'k0' },
              { t: '2 · outer query', s: 'uses it to filter / show', c: 'k1' },
            ]),
          },
        ],
      },
      /* ---------------------------------------------------------- CTE */
      {
        id: 'sql-cte', track: 'sql', title: 'CTEs — the WITH statement', concept: 'name your steps · readable pipelines', tryId: 77,
        intro: 'A CTE turns one scary nested query into a readable list of named steps.',
        steps: [
          {
            say: '<p>A <b>CTE</b> (common table expression) is a named helper query written with <code>WITH</code>. Think “let <i>per_dept</i> = …”, then use it like a table.</p>',
            code: { lang: 'sql', lines: ['WITH per_dept AS (', '  SELECT dept, AVG(salary) AS avg_pay', '  FROM employees GROUP BY dept', ')', 'SELECT * FROM per_dept;'], hi: [0, 4] },
            scene: framesScene('WITH names a result you can reuse', 'down', [
              { t: 'WITH per_dept AS ( … )', s: 'step 1: compute averages', c: 'k0', active: true },
              { t: 'SELECT * FROM per_dept', s: 'step 2: use it like a table', c: 'k1' },
            ]),
          },
          {
            say: '<p>Step 1 runs and produces a named mini-table, <code>per_dept</code>.</p>',
            code: { lang: 'sql', lines: ['WITH per_dept AS (', '  SELECT dept, AVG(salary) AS avg_pay', '  FROM employees GROUP BY dept)', '...'], hi: [1, 2] },
            scene: tablesScene('per_dept exists only for this query.', [
              T('per_dept', ['dept', 'avg_pay'], [[['1', 'k0'], ['110', 'k0']], [['2', 'k1'], ['90', 'k1']]], { build: true }),
            ]),
          },
          {
            say: '<p>Then the final query reads from it — you can filter, join, or chain into <i>more</i> CTEs. Steps read top-to-bottom like a recipe.</p>',
            code: { lang: 'sql', lines: ['...', 'SELECT dept, avg_pay', 'FROM per_dept', 'WHERE avg_pay > 100;'], hi: [3] },
            scene: tablesScene('Filter the named step like any table.', [
              T('result', ['dept', 'avg_pay'], [[['1', 'new'], ['110', 'new']], [['2', 'no'], ['90', 'no']]], { note: 'Only dept 1 clears 100.' }),
            ]),
          },
          {
            say: '<p>CTEs can even call <b>themselves</b> — a <i>recursive</i> CTE builds a sequence or walks a hierarchy: a <b>seed</b> row, then <code>UNION ALL</code> a step that uses the previous rows, until a stop condition.</p>',
            code: { lang: 'sql', lines: ['WITH RECURSIVE days(d) AS (', "  SELECT '2024-01-01'          -- seed", "  UNION ALL", "  SELECT date(d,'+1 day')      -- next from last", "  FROM days WHERE d < '2024-01-03')", 'SELECT d FROM days;'], hi: [1, 3, 4] },
            scene: tablesScene('seed → +1 day → +1 day → stop', [
              T('days', ['d'], [[['2024-01-01', 'new']], [['2024-01-02', 'new']], [['2024-01-03', 'new']]], { build: true }),
            ]),
          },
          {
            say: '<p><b>Recap.</b> <code>WITH name AS (…)</code> names a step; chain several for readability. Recursive = seed + <code>UNION ALL</code> + stop. CTEs are how you keep a hard analytics query sane.</p>',
            scene: framesScene('A readable pipeline', 'right', [
              { t: 'WITH a AS (…)', s: 'step 1', c: 'k0' },
              { t: 'WITH b AS (use a)', s: 'step 2', c: 'k1' },
              { t: 'final SELECT', s: 'use a & b', c: 'k2' },
            ]),
          },
        ],
      },
      /* ---------------------------------------------------------- Window functions */
      {
        id: 'sql-window', track: 'sql', title: 'Window functions', concept: 'rank & total without collapsing rows', tryId: 57,
        intro: 'The superpower of analytics SQL: compute across related rows while keeping every row.',
        steps: [
          {
            say: '<p>GROUP BY <i>collapses</i> rows — you lose the detail. A <b>window function</b> keeps every row and just adds a new column. The magic words are <code>OVER (…)</code>.</p>',
            code: { lang: 'sql', lines: ['func() OVER ( PARTITION BY group', '              ORDER BY sort )'], hi: [0, 1] },
            scene: tablesScene('GROUP BY collapses · a window keeps all rows and adds a column.', [
              T('GROUP BY', ['dept', 'avg'], [['1', '110'], ['2', '90']]),
              T('window', ['name', 'salary', '+rank'], [['Alice', '120', ['?', 'hl']], ['Bob', '100', ['?', 'hl']], ['Cara', '90', ['?', 'hl']]]),
            ]),
          },
          {
            say: '<p><b>PARTITION BY</b> = “do it separately for each group” (like GROUP BY, but rows stay). <b>ORDER BY</b> inside OVER sets the order the calculation walks.</p>',
            code: { lang: 'sql', lines: ['SELECT name, dept, salary,', '  ROW_NUMBER() OVER (', '    PARTITION BY dept ORDER BY salary DESC) AS rn', 'FROM employees;'], hi: [2] },
            scene: tablesScene('Numbering restarts within each department.', [
              T('employees', ['name', 'dept', 'salary', 'rn'], [
                [['Alice', 'k0'], ['1', 'k0'], ['120', 'k0'], [['1'], 'new']],
                [['Bob', 'k0'], ['1', 'k0'], ['100', 'k0'], [['2'], 'new']],
                [['Cara', 'k1'], ['2', 'k1'], ['95', 'k1'], [['1'], 'new']],
                [['Dan', 'k1'], ['2', 'k1'], ['80', 'k1'], [['2'], 'new']],
              ], { build: true }),
            ]),
          },
          {
            say: '<p>Three ranking functions differ only in how they treat <b>ties</b>. Watch salaries 120, 100, 100, 90:</p>',
            code: { lang: 'sql', lines: ['ROW_NUMBER() -- 1,2,3,4   always unique', 'RANK()       -- 1,2,2,4   ties, then a GAP', "DENSE_RANK() -- 1,2,2,3   ties, NO gap"], hi: [0, 1, 2] },
            scene: tablesScene('Same data, three behaviours.', [
              T('ranking', ['salary', 'ROW_NUMBER', 'RANK', 'DENSE_RANK'], [
                ['120', ['1', 'ok'], ['1', 'ok'], ['1', 'ok']],
                ['100', ['2', 'ok'], ['2', 'hl'], ['2', 'hl']],
                ['100', ['3', 'ok'], ['2', 'hl'], ['2', 'hl']],
                ['90', ['4', 'ok'], ['4', 'no'], ['3', 'ok']],
              ]),
            ]),
          },
          {
            say: '<p><b>Top-N per group</b> — the classic. You can’t filter a window result in WHERE (it’s computed too late), so rank in a <b>CTE</b> first, then filter.</p>',
            code: { lang: 'sql', lines: ['WITH ranked AS (', '  SELECT name, dept, ROW_NUMBER() OVER (', '    PARTITION BY dept ORDER BY salary DESC) rn', '  FROM employees)', 'SELECT * FROM ranked WHERE rn <= 2;'], hi: [4] },
            scene: tablesScene('Keep rn ≤ 2 to get the top 2 per department.', [
              T('result', ['name', 'dept', 'rn'], [
                [['Alice', 'new'], '1', '1'], [['Bob', 'new'], '1', '2'], [['Cara', 'new'], '2', '1'], [['Dan', 'new'], '2', '2'],
              ], { build: true }),
            ]),
          },
          {
            say: '<p><b>Recap.</b> <code>OVER()</code> keeps all rows · <code>PARTITION BY</code> groups without collapsing · <code>ORDER BY</code> sets ranking order · ROW_NUMBER unique, RANK gaps, DENSE_RANK no gaps · filter a rank in a CTE.</p>',
            scene: framesScene('The OVER() recipe', 'right', [
              { t: 'func()', s: 'ROW_NUMBER / RANK / SUM…', c: 'k0' },
              { t: 'PARTITION BY', s: 'per group', c: 'k1' },
              { t: 'ORDER BY', s: 'in what order', c: 'k2' },
            ]),
          },
        ],
      },
      /* ---------------------------------------------------------- LAG / running total */
      {
        id: 'sql-lag', track: 'sql', title: 'LAG, LEAD & running totals', concept: 'peek at neighbours · cumulative sums', tryId: 72,
        intro: 'With ORDER BY inside OVER, you can look at the previous/next row and build running totals.',
        steps: [
          {
            say: '<p><b>LAG(col)</b> gives the value <i>one row back</i> (LEAD looks ahead). Perfect for “change since last month”.</p>',
            code: { lang: 'sql', lines: ['SELECT month, revenue,', '  LAG(revenue) OVER (ORDER BY month) AS prev', 'FROM monthly;'], hi: [1] },
            scene: tablesScene('prev = the revenue from the row above.', [
              T('monthly', ['month', 'revenue', 'prev'], [
                ['Jan', '100', [['NULL'], 'no']], ['Feb', '150', [['100'], 'new']], ['Mar', '120', [['150'], 'new']],
              ], { build: true }),
            ]),
          },
          {
            say: '<p>Subtract to get month-over-month change: <code>revenue - LAG(revenue)</code>.</p>',
            code: { lang: 'sql', lines: ['SELECT month, revenue,', '  revenue - LAG(revenue) OVER (ORDER BY month) AS change', 'FROM monthly;'], hi: [1] },
            scene: tablesScene('Feb +50, Mar −30.', [
              T('result', ['month', 'revenue', 'change'], [
                ['Jan', '100', [['NULL'], 'dim']], ['Feb', '150', [['+50'], 'ok']], ['Mar', '120', [['-30'], 'no']],
              ]),
            ]),
          },
          {
            say: '<p>A <b>running total</b> is <code>SUM(col) OVER (ORDER BY …)</code> — it accumulates row by row down the order.</p>',
            code: { lang: 'sql', lines: ['SELECT month, revenue,', '  SUM(revenue) OVER (ORDER BY month) AS running', 'FROM monthly;'], hi: [1] },
            scene: tablesScene('100 → 100+150 → 250+120.', [
              T('result', ['month', 'revenue', 'running'], [
                ['Jan', '100', [['100'], 'new']], ['Feb', '150', [['250'], 'new']], ['Mar', '120', [['370'], 'new']],
              ], { build: true }),
            ]),
          },
          {
            say: '<p>A <b>moving window</b> averages just the last few rows with a frame: <code>ROWS BETWEEN 2 PRECEDING AND CURRENT ROW</code> → a 3-row moving average.</p>',
            code: { lang: 'sql', lines: ['AVG(revenue) OVER (', '  ORDER BY month', '  ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)'], hi: [2] },
            scene: tablesScene('The frame slides down, looking back 2 rows.', [
              T('monthly', ['month', 'revenue', 'in frame?'], [
                ['Jan', '100', [['◻'], 'dim']], ['Feb', '150', [['◼'], 'hl']], ['Mar', '120', [['◼ current'], 'ok']],
              ]),
            ]),
          },
          {
            say: '<p><b>Recap.</b> LAG/LEAD peek at neighbours · <code>SUM() OVER (ORDER BY …)</code> = running total · <code>ROWS BETWEEN …</code> = moving window. These power retention, growth and trend questions.</p>',
            scene: framesScene('Neighbour-aware windows', 'right', [
              { t: 'LAG / LEAD', s: 'previous / next row', c: 'k0' },
              { t: 'SUM() OVER', s: 'running total', c: 'k1' },
              { t: 'ROWS BETWEEN', s: 'moving window', c: 'k2' },
            ]),
          },
        ],
      },
    ],

    python: [
      /* ---------------------------------------------------------- variables / types */
      {
        id: 'py-vars', track: 'python', title: 'Variables & types', concept: 'boxes that hold values', tryId: 1,
        intro: 'A variable is a labelled box. Python figures out the type from what you put in.',
        steps: [
          {
            say: '<p>Assignment <code>=</code> puts a value in a named box. The name points at the value.</p>',
            code: { lang: 'py', lines: ['name = "Ben"', 'age = 30', 'tall = True'], hi: [0, 1, 2] },
            scene: boxesScene('Three variables, three types.', [
              { label: 'Variables', items: [['name', '"Ben"', 'k0'], ['age', '30', 'k1'], ['tall', 'True', 'k2']] },
            ]),
          },
          {
            say: '<p>The <b>type</b> matters. <code>"30"</code> (text) is not <code>30</code> (number). Text goes in quotes; numbers don’t.</p>',
            code: { lang: 'py', lines: ['x = 30        # int (number)', 'y = "30"      # str (text)', 'x + 1   # 31', 'y + 1   # ERROR: can\'t add text + number'], hi: [2, 3] },
            scene: boxesScene('Same look, different type.', [
              { label: 'int', items: [['x', '30', 'ok']] },
              { label: 'str', items: [['y', '"30"', 'no']] },
            ]),
          },
          {
            say: '<p>Convert with <code>int()</code>, <code>str()</code>, <code>float()</code>. And <b>f-strings</b> drop variables into text: <code>f"Hi {name}"</code>.</p>',
            code: { lang: 'py', lines: ['age = int("30")      # 30', 'msg = f"Hi {name}, age {age}"', 'print(msg)   # Hi Ben, age 30'], hi: [1] },
            scene: boxesScene('f-string fills in the boxes.', [
              { label: 'Output', mono: true, items: ['Hi Ben, age 30'] },
            ]),
          },
          {
            say: '<p><b>Recap.</b> <code>=</code> assigns · types are int / float / str / bool · convert with <code>int()/str()</code> · format with f-strings. Mixing text and numbers is the #1 beginner error.</p>',
            scene: framesScene('Everyday types', 'right', [
              { t: 'int / float', s: '30, 3.14', c: 'k0' }, { t: 'str', s: '"text"', c: 'k1' }, { t: 'bool', s: 'True / False', c: 'k2' },
            ]),
          },
        ],
      },
      /* ---------------------------------------------------------- if / else */
      {
        id: 'py-if', track: 'python', title: 'Making choices (if / else)', concept: 'branching on a condition', tryId: 2,
        intro: 'Code can take different paths depending on whether a condition is true.',
        steps: [
          {
            say: '<p>An <b>if</b> runs its block only when the condition is <code>True</code>. Indentation (the spaces) marks what’s “inside”.</p>',
            code: { lang: 'py', lines: ['score = 72', 'if score >= 50:', '    print("Pass")', 'else:', '    print("Fail")'], hi: [1] },
            scene: boxesScene('score = 72. Is 72 >= 50? → True.', [
              { label: 'Check', items: [['score >= 50', 'True', 'ok']] },
            ]),
          },
          {
            say: '<p>Because the test is <b>True</b>, Python runs the <code>if</code> block and <b>skips</b> the <code>else</code>.</p>',
            code: { lang: 'py', lines: ['if score >= 50:', '    print("Pass")   # ← runs', 'else:', '    print("Fail")   # ← skipped'], hi: [1] },
            scene: boxesScene('Only the true branch executes.', [
              { label: 'if branch', items: [['print', '"Pass"', 'ok']] },
              { label: 'else branch', items: [['print', '"Fail"', 'dim']] },
              { label: 'Output', mono: true, items: ['Pass'] },
            ]),
          },
          {
            say: '<p>Chain more tests with <b>elif</b> — Python checks them top-to-bottom and takes the <i>first</i> that’s true.</p>',
            code: { lang: 'py', lines: ['if score >= 80:', '    grade = "A"', 'elif score >= 50:   # 72 lands here', '    grade = "B"', 'else:', '    grade = "F"'], hi: [2, 3] },
            scene: boxesScene('80? no → 50? yes → stop. grade = "B".', [
              { label: 'score >= 80', items: [['', 'False', 'no']] },
              { label: 'score >= 50', items: [['', 'True → take it', 'ok']] },
              { label: 'grade', items: [['grade', '"B"', 'new']] },
            ]),
          },
          {
            say: '<p><b>Recap.</b> <code>if</code> runs when true · <code>elif</code> adds more tests · <code>else</code> is the fallback · only the first true branch runs · indentation defines the block. Combine tests with <code>and</code> / <code>or</code> / <code>not</code>.</p>',
            scene: framesScene('First true branch wins', 'down', [
              { t: 'if cond:', s: 'try first', c: 'k0' }, { t: 'elif cond:', s: 'then this', c: 'k1' }, { t: 'else:', s: 'otherwise', c: 'k2' },
            ]),
          },
        ],
      },
      /* ---------------------------------------------------------- loops */
      {
        id: 'py-loop', track: 'python', title: 'Loops — doing it for each', concept: 'repeat over a collection', tryId: 3,
        intro: 'A for-loop runs the same block once for each item in a collection.',
        steps: [
          {
            say: '<p>A <b>for</b> loop walks through a list, giving you one item at a time in the loop variable.</p>',
            code: { lang: 'py', lines: ['nums = [10, 20, 30]', 'for n in nums:', '    print(n)'], hi: [1] },
            scene: boxesScene('nums has three items we will visit in turn.', [
              { label: 'nums', items: [['0', '10', 'k0'], ['1', '20', 'k1'], ['2', '30', 'k2']] },
            ]),
          },
          {
            say: '<p>Iteration 1: <code>n = 10</code>. Run the body. Then iteration 2: <code>n = 20</code>. Then <code>n = 30</code>. Then stop.</p>',
            code: { lang: 'py', lines: ['for n in nums:', '    print(n)   # runs 3 times'], hi: [1] },
            scene: boxesScene('The loop variable takes each value in turn.', [
              { label: 'n (each pass)', items: [['pass 1', '10', 'ok'], ['pass 2', '20', 'ok'], ['pass 3', '30', 'ok']] },
              { label: 'Output', mono: true, items: ['10', '20', '30'] },
            ]),
          },
          {
            say: '<p>A common pattern: an <b>accumulator</b>. Start a total at 0 and add each item — that’s how <code>sum()</code> works under the hood.</p>',
            code: { lang: 'py', lines: ['total = 0', 'for n in nums:', '    total = total + n', 'print(total)   # 60'], hi: [2] },
            scene: boxesScene('total grows: 0 → 10 → 30 → 60.', [
              { label: 'total after each pass', items: [['start', '0', 'dim'], ['+10', '10', 'hl'], ['+20', '30', 'hl'], ['+30', '60', 'new']] },
            ]),
          },
          {
            say: '<p>A <b>list comprehension</b> is a compact loop that builds a new list: <code>[n*2 for n in nums]</code>.</p>',
            code: { lang: 'py', lines: ['doubled = [n * 2 for n in nums]', '# → [20, 40, 60]'], hi: [0] },
            scene: boxesScene('Each item is transformed into a new list.', [
              { label: 'doubled', items: [['0', '20', 'new'], ['1', '40', 'new'], ['2', '60', 'new']] },
            ]),
          },
          {
            say: '<p><b>Recap.</b> <code>for x in items:</code> repeats per item · accumulate with a running total · <code>[expr for x in items]</code> builds a list · <code>range(n)</code> loops n times. Loops + lists are most of day-to-day Python.</p>',
            scene: framesScene('Loop shapes', 'right', [
              { t: 'for x in items', s: 'visit each', c: 'k0' }, { t: 'total += x', s: 'accumulate', c: 'k1' }, { t: '[f(x) for x…]', s: 'build a list', c: 'k2' },
            ]),
          },
        ],
      },
      /* ---------------------------------------------------------- functions */
      {
        id: 'py-func', track: 'python', title: 'Functions', concept: 'inputs → work → return', tryId: 4,
        intro: 'A function is a reusable machine: it takes inputs, does work, and returns a result.',
        steps: [
          {
            say: '<p><b>def</b> defines a function with parameters. Nothing runs yet — you’ve just built the machine.</p>',
            code: { lang: 'py', lines: ['def area(w, h):', '    return w * h'], hi: [0] },
            scene: framesScene('A function you can call later', 'right', [
              { t: 'inputs: w, h', s: 'parameters', c: 'k0' }, { t: 'w * h', s: 'the work', c: 'k1' }, { t: 'return', s: 'hand back a value', c: 'k2' },
            ]),
          },
          {
            say: '<p><b>Calling</b> it runs the body with your values. <code>area(4, 3)</code> sets w=4, h=3.</p>',
            code: { lang: 'py', lines: ['result = area(4, 3)'], hi: [0] },
            scene: boxesScene('Arguments fill the parameters.', [
              { label: 'inside area()', items: [['w', '4', 'k0'], ['h', '3', 'k1']] },
            ]),
          },
          {
            say: '<p><b>return</b> sends a value back to where the function was called. <code>4 * 3 = 12</code> comes out and lands in <code>result</code>.</p>',
            code: { lang: 'py', lines: ['def area(w, h):', '    return w * h   # 12', '', 'result = area(4, 3)   # result = 12'], hi: [1, 3] },
            scene: boxesScene('The returned value flows into the caller.', [
              { label: 'returns', items: [['w * h', '12', 'ok']] },
              { label: 'result', items: [['result', '12', 'new']] },
            ]),
          },
          {
            say: '<p>⚠️ <code>return</code> is not <code>print</code>. <code>print</code> just shows text; <code>return</code> hands a value back so other code can use it. Practice questions grade the <b>returned</b> value.</p>',
            code: { lang: 'py', lines: ['def good(x): return x + 1   # usable: good(5) → 6', 'def bad(x):  print(x + 1)   # returns None!'], hi: [0, 1] },
            scene: boxesScene('return gives a value · print only displays.', [
              { label: 'good(5)', items: [['', '6', 'ok']] },
              { label: 'bad(5)', items: [['', 'None', 'no']] },
            ]),
          },
          {
            say: '<p><b>Recap.</b> <code>def name(params):</code> builds it · calling runs the body with arguments · <code>return</code> hands back a value (default parameters, e.g. <code>def f(x, n=1)</code>, give optional inputs). Return — don’t print — in the exercises.</p>',
            scene: framesScene('The function loop', 'down', [
              { t: 'def f(params)', s: 'define', c: 'k0' }, { t: 'f(args)', s: 'call with values', c: 'k1' }, { t: 'return value', s: 'use the result', c: 'k2' },
            ]),
          },
        ],
      },
      /* ---------------------------------------------------------- dict / data */
      {
        id: 'py-dict', track: 'python', title: 'Lists & dictionaries', concept: 'ordered items · key→value lookups', tryId: 5,
        intro: 'Two workhorses: a list holds ordered items; a dict maps keys to values.',
        steps: [
          {
            say: '<p>A <b>list</b> is an ordered row of items, reached by <b>position</b> (starting at 0).</p>',
            code: { lang: 'py', lines: ['nums = [10, 20, 30]', 'nums[0]   # 10  (first)', 'nums[-1]  # 30  (last)'], hi: [1, 2] },
            scene: boxesScene('Index = position, from 0.', [
              { label: 'nums', items: [['[0]', '10', 'hl'], ['[1]', '20', 'k1'], ['[2]', '30', 'k2']] },
            ]),
          },
          {
            say: '<p>A <b>dict</b> maps a <b>key</b> to a <b>value</b> — reach a value by its key, not a position. Great for lookups.</p>',
            code: { lang: 'py', lines: ['user = {"name": "Ben", "age": 30}', 'user["name"]   # "Ben"'], hi: [1] },
            scene: boxesScene('Look up by key, instantly.', [
              { label: 'user', items: [['"name"', '"Ben"', 'ok'], ['"age"', '30', 'k1']] },
            ]),
          },
          {
            say: '<p>Both grow and change. Lists: <code>append</code>. Dicts: assign a new key. You can loop over either.</p>',
            code: { lang: 'py', lines: ['nums.append(40)        # [10,20,30,40]', 'user["city"] = "SG"    # add a key', 'for k, v in user.items():', '    print(k, v)'], hi: [0, 1] },
            scene: boxesScene('Add to a list vs add a key to a dict.', [
              { label: 'nums', items: [['[3]', '40', 'new']] },
              { label: 'user', items: [['"city"', '"SG"', 'new']] },
            ]),
          },
          {
            say: '<p><b>Recap.</b> List = ordered, index from 0, <code>append</code> to add · dict = key→value, <code>d[key]</code> to look up, <code>d[key]=v</code> to set · loop with <code>for x in list</code> or <code>for k,v in d.items()</code>. These two cover most data handling.</p>',
            scene: framesScene('Pick your container', 'right', [
              { t: 'list []', s: 'ordered, by index', c: 'k0' }, { t: 'dict {}', s: 'by key', c: 'k1' },
            ]),
          },
        ],
      },
    ],
    devops: [
      {
        id: 'dk-intro', track: 'devops', title: 'Docker & Terraform — what & why', concept: 'containers · infrastructure as code', tryId: 1,
        intro: 'Two tools that do different jobs: Docker ships your app, Terraform builds the servers it runs on.',
        steps: [
          { say: '<p><b>Docker</b> packages your app together with everything it needs — runtime, libraries, config — into one <b>container</b> that runs the same on any machine.</p>',
            scene: framesScene('Package once, run anywhere', 'right', [
              { t: 'your code + deps', s: 'app + libraries', c: 'k0' }, { t: 'image', s: 'a frozen snapshot', c: 'k1' }, { t: 'container', s: 'runs anywhere', c: 'k2' },
            ]) },
          { say: '<p><b>Terraform</b> describes your <b>infrastructure as code</b> — "I want an S3 bucket and a server" — and then creates or updates the real cloud resources to match.</p>',
            scene: framesScene('Declare the infrastructure you want', 'right', [
              { t: '.tf files', s: 'desired state', c: 'k0' }, { t: 'Terraform', s: 'reconciles', c: 'k1' }, { t: 'cloud resources', s: 'made real', c: 'k2' },
            ]) },
          { say: '<p>So they pair up: one builds and ships the <b>app</b>, the other builds the <b>place</b> it runs. You’ll often Docker-ise an app, then Terraform the cloud to host it.</p>',
            scene: boxesScene('Different jobs, same pipeline', [
              { label: 'Docker', items: [['packages', 'the app', 'k0']] }, { label: 'Terraform', items: [['provisions', 'the servers', 'k1']] },
            ]) },
          { say: '<p><b>Recap.</b> Docker = containers (consistent app packaging). Terraform = infrastructure as code (repeatable cloud setup). Try a Docker project next.</p>',
            scene: framesScene('App vs infrastructure', 'right', [{ t: 'Docker 🐳', s: 'the box', c: 'k0' }, { t: 'Terraform 🏗️', s: 'the building', c: 'k1' }]) },
        ],
      },
      {
        id: 'dk-image', track: 'devops', title: 'Dockerfile & image layers', concept: 'build recipe · cache layers', tryId: 2,
        intro: 'A Dockerfile is a recipe; each line adds a cached layer, so the order matters.',
        steps: [
          { say: '<p>A <b>Dockerfile</b> is a recipe. Each instruction adds a <b>layer</b> on top of the last: start from a base, copy files, install, then say how to run.</p>',
            code: { lang: 'sql', lines: ['FROM python:3.12-slim   # base layer', 'COPY requirements.txt .', 'RUN pip install -r requirements.txt', 'COPY . .', 'CMD ["python", "app.py"]'], hi: [0] },
            scene: framesScene('Each instruction = one layer', 'down', [
              { t: 'FROM base', s: 'the starting image', c: 'k0' }, { t: 'COPY + RUN', s: 'add your deps/code', c: 'k1' }, { t: 'CMD', s: 'how to start', c: 'k2' },
            ]) },
          { say: '<p>Layers are <b>cached</b>. If a layer and everything above it hasn’t changed, Docker reuses it — rebuilds are fast.</p>',
            scene: boxesScene('Unchanged layers are reused.', [
              { label: 'cached (reused)', items: [['FROM', '✓', 'ok'], ['install deps', '✓', 'ok']] },
              { label: 'rebuilt', items: [['your code', '↻', 'hl']] },
            ]) },
          { say: '<p>So put slow, rarely-changing steps <b>first</b>. Copy <code>requirements.txt</code> and install <i>before</i> copying your code — then a code change doesn’t reinstall everything.</p>',
            code: { lang: 'sql', lines: ['COPY requirements.txt .   # changes rarely', 'RUN pip install ...       # cached!', 'COPY . .                  # changes often → last'], hi: [0, 1, 2] },
            scene: framesScene('Order for cache wins', 'down', [
              { t: 'deps first', s: 'cached across builds', c: 'k1' }, { t: 'code last', s: 'only this rebuilds', c: 'k2' },
            ]) },
          { say: '<p><b>Recap.</b> Dockerfile = layered recipe · each line is a cached layer · order dependencies before code · <code>CMD</code> (exec form) runs on start. Keep images small with a slim base and multi-stage builds.</p>',
            scene: framesScene('Fast, small images', 'right', [{ t: 'slim base', s: 'smaller', c: 'k0' }, { t: 'cache order', s: 'faster', c: 'k1' }, { t: 'CMD', s: 'start', c: 'k2' }]) },
        ],
      },
      {
        id: 'dk-compose', track: 'devops', title: 'Containers talking (Compose)', concept: 'multi-container apps · networks · volumes', tryId: 4,
        intro: 'Real apps are several containers; Compose starts them together and lets them talk by name.',
        steps: [
          { say: '<p>A real app is usually <b>several</b> containers — a web service, a database, maybe a cache. <b>Docker Compose</b> starts them all together from one file.</p>',
            scene: boxesScene('One app, several services.', [
              { label: 'services', items: [['web', 'your app', 'k0'], ['db', 'postgres', 'k1'], ['cache', 'redis', 'k2']] },
            ]) },
          { say: '<p>Compose puts them on one private <b>network</b>. A service reaches another by its <b>name</b>, not an IP — the web container connects to <code>db:5432</code>.</p>',
            scene: framesScene('Reach a service by its name', 'right', [
              { t: 'web', s: 'connects to…', c: 'k0' }, { t: '"db:5432"', s: 'resolved by name', c: 'k1' },
            ]) },
          { say: '<p>⚠️ Data inside a container is <b>temporary</b> — replace the container and it’s gone. A <b>volume</b> stores the database’s data outside the container so it survives.</p>',
            scene: boxesScene('Volumes keep data safe.', [
              { label: 'db container', items: [['replaceable', '↻', 'hl']] }, { label: 'db-data volume', items: [['persists', '✓', 'ok']] },
            ]) },
          { say: '<p><b>Recap.</b> Compose runs multi-container apps · services talk by <b>name</b> on a shared network · use a <b>volume</b> for anything that must persist. Try the Compose project.</p>',
            scene: framesScene('The Compose mental model', 'right', [{ t: 'services', s: 'containers', c: 'k0' }, { t: 'network', s: 'talk by name', c: 'k1' }, { t: 'volumes', s: 'keep data', c: 'k2' }]) },
        ],
      },
      {
        id: 'tf-flow', track: 'devops', title: 'Terraform: plan & apply', concept: 'desired state → plan → apply', tryId: 11,
        intro: 'You declare what you want; Terraform works out the difference and makes it real.',
        steps: [
          { say: '<p>You write the <b>desired state</b> in <code>.tf</code> files — "an S3 bucket named X". You describe the <i>what</i>, not the steps.</p>',
            code: { lang: 'sql', lines: ['resource "aws_s3_bucket" "data" {', '  bucket = "my-app-data"', '}'], hi: [0] },
            scene: framesScene('Declare what should exist', 'right', [{ t: '.tf config', s: 'desired state', c: 'k0' }]) },
          { say: '<p><code>terraform plan</code> is a <b>dry run</b>: it compares your config to the recorded state and shows exactly what it will <b>add</b>, <b>change</b> or <b>destroy</b>.</p>',
            scene: boxesScene('Plan previews the diff — nothing changes yet.', [
              { label: 'plan', items: [['+ create', 'S3 bucket', 'ok'], ['~ change', '0', 'dim'], ['- destroy', '0', 'dim']] },
            ]) },
          { say: '<p><code>terraform apply</code> makes it real, then records it in the <b>state file</b>. Next time, Terraform only changes the <i>difference</i> — safe and repeatable.</p>',
            scene: framesScene('Apply reconciles reality', 'right', [
              { t: 'apply', s: 'make it real', c: 'k1' }, { t: 'cloud', s: 'bucket exists', c: 'k2' }, { t: 'state file', s: 'remembers it', c: 'k0' },
            ]) },
          { say: '<p><b>Recap.</b> write → <code>plan</code> (preview) → <code>apply</code> (do it) · the <b>state file</b> is the source of truth · re-running only changes the diff. Try the S3 bucket project.</p>',
            scene: framesScene('The Terraform loop', 'right', [{ t: 'write', s: '.tf', c: 'k0' }, { t: 'plan', s: 'preview', c: 'k1' }, { t: 'apply', s: 'reconcile', c: 'k2' }]) },
        ],
      },
      {
        id: 'tf-patterns', track: 'devops', title: 'Terraform done right', concept: 'variables · modules · remote state', tryId: 16,
        intro: 'What turns a toy config into production: variables, modules, and shared remote state.',
        steps: [
          { say: '<p><b>Variables</b> make a config reusable — pass in the region or instance size instead of hardcoding, so one module serves dev, staging and prod.</p>',
            code: { lang: 'sql', lines: ['variable "region" { default = "us-east-1" }', 'provider "aws" { region = var.region }'], hi: [0, 1] },
            scene: boxesScene('Parameterise what changes.', [{ label: 'inputs', items: [['region', 'us-east-1', 'k0'], ['size', 't3.small', 'k1']] }]) },
          { say: '<p>A <b>module</b> bundles a set of resources you reuse — like a function for infrastructure. Call it with different inputs to stamp out copies.</p>',
            scene: framesScene('Reuse a bundle of resources', 'right', [{ t: 'module "vpc"', s: 'reusable', c: 'k0' }, { t: 'call with inputs', s: 'dev / prod', c: 'k1' }]) },
          { say: '<p>⚠️ Keep <b>state remote</b> (e.g. in S3) with <b>locking</b>. Local state on your laptop is risky; remote + a lock stops two teammates applying at once and corrupting it.</p>',
            scene: boxesScene('Shared, locked state = safe teamwork.', [
              { label: 'local state', items: [['on a laptop', 'risky', 'no']] }, { label: 'remote + lock', items: [['S3 + lock', 'safe', 'ok']] },
            ]) },
          { say: '<p><b>Recap.</b> variables = reuse · modules = package resources · <b>remote state + locking</b> = safe teams · least-privilege IAM for the apply role. Try the remote-state project.</p>',
            scene: framesScene('Production Terraform', 'right', [{ t: 'variables', s: 'reuse', c: 'k0' }, { t: 'modules', s: 'package', c: 'k1' }, { t: 'remote state', s: 'collaborate', c: 'k2' }]) },
        ],
      },
    ],
    security: [
      {
        id: 'sec-tls', track: 'security', title: 'TLS & HTTPS', concept: 'encrypt data in transit', tryId: 1,
        intro: 'The S in HTTPS: an encrypted channel so no one on the path can read or tamper with your data.',
        steps: [
          { say: '<p>Plain <b>HTTP</b> sends everything in the clear. Anyone on the network path — a café router, an ISP — can read passwords and data.</p>',
            scene: framesScene('HTTP: readable by anyone between', 'right', [{ t: 'client', s: 'login…', c: 'k0' }, { t: '👀 the path', s: 'reads it all', c: 'k3' }, { t: 'server', s: '', c: 'k1' }]) },
          { say: '<p><b>TLS</b> (the “S” in HTTPS) sets up an <b>encrypted channel</b> through a handshake. After that, the path sees only scrambled bytes.</p>',
            scene: framesScene('HTTPS: encrypted end to end', 'right', [{ t: 'client', s: '🔒', c: 'k0' }, { t: 'path', s: 'sees ciphertext', c: 'dim' }, { t: 'server', s: '🔒', c: 'k1' }]) },
          { say: '<p>TLS gives you <b>three</b> guarantees at once — remember them, they’re a common question:</p>',
            scene: framesScene('What TLS protects', 'right', [
              { t: 'Confidentiality', s: 'encryption', c: 'k0' }, { t: 'Integrity', s: 'tamper-proof', c: 'k1' }, { t: 'Authentication', s: 'right server', c: 'k2' },
            ]) },
          { say: '<p><b>Recap.</b> HTTPS = HTTP over TLS · encrypts <i>in transit</i> (not at rest) · default port <b>443</b> · gives confidentiality, integrity and server authentication. Try the TLS question.</p>',
            scene: boxesScene('In transit vs at rest', [{ label: 'TLS protects', items: [['the wire', 'in transit', 'ok']] }, { label: 'TLS does NOT', items: [['stored data', 'at rest', 'no']] }]) },
        ],
      },
      {
        id: 'sec-certs', track: 'security', title: 'Certificates & trust', concept: 'who signs · who verifies', tryId: 5,
        intro: 'How your client knows the server really is who it claims — certificates signed by a trusted CA.',
        steps: [
          { say: '<p>How do you know the server is really <code>bank.com</code> and not an impostor? It presents a <b>certificate</b> — an ID card binding a public key to that domain name.</p>',
            scene: boxesScene('A certificate is a signed ID card.', [{ label: 'certificate', items: [['domain', 'bank.com', 'k0'], ['public key', '…', 'k1'], ['expires', '2026', 'k2']] }]) },
          { say: '<p>A <b>Certificate Authority (CA)</b> that your device already trusts <b>signs</b> that certificate. The CA vouches: "yes, this key belongs to bank.com".</p>',
            scene: framesScene('A trusted CA signs the cert', 'right', [{ t: 'CA (trusted)', s: 'signs', c: 'k0' }, { t: 'server cert', s: 'for bank.com', c: 'k1' }]) },
          { say: '<p>Your client then <b>verifies</b>: the signature chains up to a trusted CA, the name matches the site, and it hasn’t expired. Any fail → warning.</p>',
            scene: framesScene('The client checks three things', 'right', [{ t: 'chain → CA', s: 'trusted?', c: 'k0' }, { t: 'name match', s: 'bank.com?', c: 'k1' }, { t: 'not expired', s: 'valid?', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> cert = signed identity · a trusted <b>CA</b> signs it · the client verifies chain + name + expiry · an expired or wrong-name cert is rejected. Try the CA question.</p>',
            scene: framesScene('Trust, verified', 'right', [{ t: 'CA signs', s: '', c: 'k0' }, { t: 'client verifies', s: '', c: 'k1' }]) },
        ],
      },
      {
        id: 'sec-mtls', track: 'security', title: 'mTLS — both sides prove it', concept: 'mutual authentication', tryId: 3,
        intro: 'Normal TLS authenticates the server. mTLS authenticates the client too — ideal service-to-service.',
        steps: [
          { say: '<p>In normal TLS, only the <b>server</b> proves who it is. The client stays anonymous — fine for a public website.</p>',
            scene: framesScene('TLS: server proves identity', 'right', [{ t: 'client', s: 'anonymous', c: 'dim' }, { t: '→', s: '', c: '' }, { t: 'server', s: 'shows cert', c: 'k1' }]) },
          { say: '<p><b>mTLS</b> (mutual TLS): the <b>client also</b> presents a certificate. Both sides verify each other before any data flows — perfect for service-to-service calls.</p>',
            scene: framesScene('mTLS: both sides show a cert', 'right', [{ t: 'service A', s: 'client cert', c: 'k0' }, { t: '↔ verify ↔', s: '', c: '' }, { t: 'service B', s: 'server cert', c: 'k1' }]) },
          { say: '<p>Each workload gets its <b>own identity</b> (its own cert). A call arriving without a valid client cert is simply <b>rejected</b> — no password to steal.</p>',
            scene: boxesScene('Identity per service.', [{ label: 'valid client cert', items: [['allowed', '✓', 'ok']] }, { label: 'no / bad cert', items: [['rejected', '✗', 'no']] }]) },
          { say: '<p><b>Recap.</b> TLS authenticates the server; <b>mTLS authenticates both</b> · each service holds its own cert · great for zero-trust internal traffic. Try the mTLS question.</p>',
            scene: framesScene('One-way vs mutual', 'right', [{ t: 'TLS', s: 'server only', c: 'k1' }, { t: 'mTLS', s: 'both sides', c: 'k0' }]) },
        ],
      },
      {
        id: 'sec-tokens', track: 'security', title: 'Tokens: JWT & OAuth', concept: 'prove identity on every request', tryId: 11,
        intro: 'After authenticating once, a caller carries a token on every request instead of a password.',
        steps: [
          { say: '<p>After authenticating once, the caller gets a <b>token</b> and sends it on <b>every</b> request in a header: <code>Authorization: Bearer &lt;token&gt;</code>.</p>',
            scene: framesScene('Carry a token, not a password', 'right', [{ t: 'auth once', s: 'get token', c: 'k0' }, { t: 'each request', s: 'Bearer token', c: 'k1' }, { t: 'API', s: 'checks it', c: 'k2' }]) },
          { say: '<p>A <b>JWT</b> is a <i>signed</i> token: <code>header.payload.signature</code>. The server verifies the signature and reads the <b>claims</b> — who you are, your scopes, and when it expires.</p>',
            scene: boxesScene('A JWT carries verifiable claims.', [{ label: 'payload (claims)', items: [['sub', 'service-a', 'k0'], ['scope', 'read', 'k1'], ['exp', '10:45', 'k2']] }]) },
          { say: '<p><b>OAuth client-credentials</b> is the service-to-service flow: a service asks an auth server for a token, then calls the API with it. No human, no shared password.</p>',
            scene: framesScene('Machine-to-machine OAuth', 'right', [{ t: 'service', s: 'client id/secret', c: 'k0' }, { t: 'auth server', s: 'issues token', c: 'k1' }, { t: 'API', s: 'accepts token', c: 'k2' }]) },
          { say: '<p>⚠️ Always <b>verify</b> a token before trusting it: check the <b>signature</b>, the <b>expiry</b>, and the <b>audience</b>. A valid-looking token isn’t valid until you’ve checked it. Try the OAuth question.</p>',
            scene: framesScene('Never trust an unchecked token', 'right', [{ t: 'signature', s: 'real?', c: 'k0' }, { t: 'expiry', s: 'still valid?', c: 'k1' }, { t: 'audience', s: 'for me?', c: 'k2' }]) },
        ],
      },
      {
        id: 'sec-zero', track: 'security', title: 'Zero trust & least privilege', concept: 'verify every call · minimal access', tryId: 4,
        intro: 'Stop trusting the network. Verify every request and grant each service only what it needs.',
        steps: [
          { say: '<p>The old model trusted anything <b>inside</b> the network. The problem: one breach and the attacker can reach <i>everything</i>.</p>',
            scene: boxesScene('Flat trust = one breach spreads.', [{ label: 'inside = trusted', items: [['one breach', 'reaches all', 'no']] }]) },
          { say: '<p><b>Zero trust</b> flips it: <b>authenticate and authorize every call</b>, inside or out. No request is trusted just because of where it came from.</p>',
            scene: framesScene('Verify every single call', 'right', [{ t: 'every request', s: 'who are you?', c: 'k0' }, { t: 'authN + authZ', s: 'prove + allow', c: 'k1' }, { t: 'then serve', s: '', c: 'k2' }]) },
          { say: '<p><b>Least privilege</b>: each service gets <b>only</b> the permissions it needs — nothing more. If it’s compromised, the blast radius is tiny.</p>',
            scene: boxesScene('Grant the minimum.', [{ label: 'service A', items: [['read orders', '✓', 'ok'], ['delete users', '✗', 'no']] }]) },
          { say: '<p><b>Recap.</b> zero trust = verify every call regardless of network · least privilege = minimum permissions per service · short-lived credentials over static keys. Try the API-keys question.</p>',
            scene: framesScene('Modern security posture', 'right', [{ t: 'zero trust', s: 'verify all', c: 'k0' }, { t: 'least privilege', s: 'minimal access', c: 'k1' }]) },
        ],
      },
    ],
    ai: [
      {
        id: 'ai-ml', track: 'ai', title: 'What is machine learning?', concept: 'learn patterns from examples', tryId: 1,
        intro: 'Instead of hand-writing rules, you show a model examples and it learns the pattern.',
        steps: [
          { say: '<p>Traditional code is hand-written rules. <b>Machine learning</b> flips it: you show a model many <b>examples</b> and it learns the pattern itself.</p>',
            scene: framesScene('Learn from data, not rules', 'right', [{ t: 'examples', s: 'lots of data', c: 'k0' }, { t: 'train', s: 'find the pattern', c: 'k1' }, { t: 'model', s: 'the result', c: 'k2' }]) },
          { say: '<p><b>Supervised</b> learning uses <b>labelled</b> examples — each input comes with its known answer. The model learns to map input → label.</p>',
            scene: boxesScene('Inputs paired with known answers.', [{ label: 'training data', items: [['🐶 photo', '"dog"', 'k0'], ['🐱 photo', '"cat"', 'k1']] }]) },
          { say: '<p>Then it <b>predicts</b> on new, unseen inputs. A good model <i>generalises</i> — it works on data it never saw in training.</p>',
            scene: framesScene('Predict on new input', 'right', [{ t: 'new photo', s: 'unseen', c: 'k0' }, { t: 'model', s: '', c: 'k1' }, { t: '"dog" 92%', s: 'prediction', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> ML learns patterns from data · <b>supervised</b> = labelled examples · the goal is to <b>generalise</b> to new inputs (unsupervised learning finds structure with no labels). Try the ML question.</p>',
            scene: framesScene('The ML loop', 'right', [{ t: 'data', s: '', c: 'k0' }, { t: 'train', s: '', c: 'k1' }, { t: 'predict', s: '', c: 'k2' }]) },
        ],
      },
      {
        id: 'ai-overfit', track: 'ai', title: 'Overfitting & data splits', concept: 'generalise, don’t memorise', tryId: 2,
        intro: 'A model that memorises the training data looks perfect but fails on new data.',
        steps: [
          { say: '<p><b>Overfitting</b>: the model <i>memorises</i> the training data instead of learning the pattern. It scores near-perfect on what it saw, then flops on anything new.</p>',
            scene: boxesScene('Great on seen data, bad on new.', [{ label: 'training', items: [['accuracy', '99%', 'ok']] }, { label: 'new data', items: [['accuracy', '60%', 'no']] }]) },
          { say: '<p>To catch it, <b>split</b> the data: train on one part, tune on a <b>validation</b> part, and judge once on a <b>test</b> part the model has never seen.</p>',
            scene: framesScene('Three splits, three jobs', 'right', [{ t: 'train', s: 'learn', c: 'k0' }, { t: 'validation', s: 'tune', c: 'k1' }, { t: 'test', s: 'final judge', c: 'k2' }]) },
          { say: '<p>⚠️ <b>Accuracy can lie.</b> If 99% of emails are “not spam”, a model that always says “not spam” is 99% accurate but useless. Use <b>precision</b> and <b>recall</b> instead.</p>',
            scene: boxesScene('On imbalanced data, accuracy misleads.', [{ label: 'always "not spam"', items: [['accuracy', '99%', 'hl'], ['spam caught', '0', 'no']] }]) },
          { say: '<p><b>Recap.</b> overfitting = memorising · fix with train/validation/test splits (judge on unseen data) · use precision/recall on imbalanced data. Try the overfitting question.</p>',
            scene: framesScene('Honest evaluation', 'right', [{ t: 'split the data', s: '', c: 'k0' }, { t: 'test unseen', s: '', c: 'k1' }, { t: 'right metric', s: '', c: 'k2' }]) },
        ],
      },
      {
        id: 'ai-llm', track: 'ai', title: 'LLMs: tokens & context', concept: 'how language models read & generate', tryId: 12,
        intro: 'An LLM reads text as tokens and predicts the next one, within a limited context window.',
        steps: [
          { say: '<p>An <b>LLM</b> doesn’t read letters or whole words — it reads <b>tokens</b>, which are word pieces. "unbelievable" might be three tokens.</p>',
            scene: boxesScene('Text is chopped into tokens.', [{ label: '"unbelievable"', items: [['1', 'un', 'k0'], ['2', 'believ', 'k1'], ['3', 'able', 'k2']] }]) },
          { say: '<p>It generates by predicting the <b>next token</b>, over and over, each time feeding its own output back in. That’s all “writing” is for an LLM.</p>',
            scene: framesScene('Predict the next token, repeat', 'right', [{ t: '“The cat”', s: 'so far', c: 'k0' }, { t: 'predict', s: '→ “sat”', c: 'k1' }, { t: 'repeat', s: '…', c: 'k2' }]) },
          { say: '<p>The <b>context window</b> is how many tokens it can “see” at once — your prompt plus its answer. Go over it and the <b>oldest</b> text falls out of view.</p>',
            scene: boxesScene('A fixed-size window of attention.', [{ label: 'context window', items: [['fits', 'recent tokens', 'ok'], ['overflow', 'oldest dropped', 'no']] }]) },
          { say: '<p><b>Recap.</b> LLMs read <b>tokens</b> (word pieces) · generate by predicting the next token · the <b>context window</b> is a hard token budget · <b>temperature</b> controls randomness (0 = focused, high = creative). Try the context-window question.</p>',
            scene: framesScene('Key LLM dials', 'right', [{ t: 'tokens', s: 'the units', c: 'k0' }, { t: 'context', s: 'how much it sees', c: 'k1' }, { t: 'temperature', s: 'randomness', c: 'k2' }]) },
        ],
      },
      {
        id: 'ai-embed', track: 'ai', title: 'Embeddings & vector search', concept: 'meaning as numbers', tryId: 5,
        intro: 'Turn text into vectors so you can search by meaning, not keywords.',
        steps: [
          { say: '<p>An <b>embedding</b> turns a piece of text into a <b>vector</b> — a list of numbers that captures its meaning.</p>',
            scene: boxesScene('Text → a vector of numbers.', [{ label: '"happy dog"', items: [['vector', '[0.8, -0.2, 0.5, …]', 'k0']] }]) },
          { say: '<p>Similar meanings land <b>close together</b> in that number space. "happy dog" and "joyful puppy" sit near each other, even with no shared words.</p>',
            scene: framesScene('Closeness = similar meaning', 'right', [{ t: '“happy dog”', s: '', c: 'k0' }, { t: '↔ near ↔', s: '', c: '' }, { t: '“joyful puppy”', s: '', c: 'k1' }]) },
          { say: '<p>So you search by <b>nearest vectors</b>, not keywords. A <b>vector database</b> stores millions of embeddings and finds the closest ones fast.</p>',
            scene: framesScene('Semantic search', 'right', [{ t: 'query → vector', s: '', c: 'k0' }, { t: 'vector DB', s: 'nearest neighbours', c: 'k1' }, { t: 'top matches', s: 'by meaning', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> embeddings = meaning as a vector · similar meaning → nearby vectors · a <b>vector database</b> powers fast semantic search. This is the engine behind RAG. Try the embeddings question.</p>',
            scene: framesScene('Meaning-based retrieval', 'right', [{ t: 'embed', s: 'to vectors', c: 'k0' }, { t: 'compare', s: 'distance', c: 'k1' }, { t: 'retrieve', s: 'nearest', c: 'k2' }]) },
        ],
      },
      {
        id: 'ai-rag', track: 'ai', title: 'RAG: give the model an open book', concept: 'retrieve → augment → generate', tryId: 9,
        intro: 'RAG feeds the model your own fresh documents so it answers grounded in facts, not guesses.',
        steps: [
          { say: '<p>An LLM only knows what it was trained on — not your private docs or today’s news — so it may <b>hallucinate</b> confidently wrong answers.</p>',
            scene: boxesScene('The gap RAG fills.', [{ label: 'LLM alone', items: [['your data?', 'no', 'no'], ['fresh facts?', 'no', 'no']] }]) },
          { say: '<p><b>R — Retrieve.</b> First, find the most relevant chunks from your documents using embeddings / vector search.</p>',
            scene: framesScene('Step 1: retrieve the right context', 'right', [{ t: 'question', s: '', c: 'k0' }, { t: 'vector search', s: 'your docs', c: 'k1' }, { t: 'top chunks', s: 'relevant', c: 'k2' }]) },
          { say: '<p><b>A — Augment, G — Generate.</b> Paste those chunks into the prompt as <b>context</b>, then the model answers <i>grounded</i> in them — and can cite its sources.</p>',
            scene: framesScene('Retrieve → Augment → Generate', 'right', [{ t: 'chunks', s: 'as context', c: 'k0' }, { t: 'prompt + context', s: 'augment', c: 'k1' }, { t: 'grounded answer', s: 'with citations', c: 'k2' }]) },
          { say: '<p><b>Recap.</b> RAG = <b>Retrieve</b> relevant chunks (vector search) → <b>Augment</b> the prompt with them → <b>Generate</b> a grounded answer. It cuts hallucination and adds fresh, private knowledge. Try the RAG question.</p>',
            scene: framesScene('Why RAG wins', 'right', [{ t: 'grounded', s: 'less hallucination', c: 'k0' }, { t: 'fresh', s: 'your data', c: 'k1' }, { t: 'cited', s: 'traceable', c: 'k2' }]) },
        ],
      },
    ],
  };

  /* ================================================================= state */
  const KEY = 'dojo.learn.v1';
  let store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })();
  store.done = store.done || {};
  if (typeof store.voice !== 'boolean') store.voice = true;         // narrate aloud by default
  if (![0.8, 1, 1.3, 1.6].includes(store.speed)) store.speed = 1;   // tutorial speed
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
      u.rate = Math.min(1.6, Math.max(0.6, (Number(store.speed) || 1) * 0.98)); // a touch slower reads more naturally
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
          <span class="lv-speed">Speed
            ${[[0.8, '0.8×'], [1, '1×'], [1.3, '1.3×'], [1.6, '1.6×']].map(([v, l]) => `<button class="lv-sp ${store.speed === v ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}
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
    $$('#learnRoot .lv-sp').forEach((b) => b.onclick = () => { store.speed = Number(b.dataset.v); save(); $$('#learnRoot .lv-sp').forEach((x) => x.classList.toggle('on', x === b)); if (store.voice) narrate(navToken); });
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
