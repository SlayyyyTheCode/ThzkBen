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
  };

  /* ================================================================= state */
  const KEY = 'dojo.learn.v1';
  let store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || { done: {} }; } catch (_) { return { done: {} }; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) { /* ignore */ } };
  const markDone = (id) => { if (!store.done[id]) { store.done[id] = true; save(); } };

  let lesson = null, step = 0, autoTimer = null, lastTrack = 'sql';

  /* ================================================================= shell */
  function open() { $('#learnRoot').classList.remove('hidden'); document.body.classList.add('learn-open'); renderHome(); }
  function close() { stopAuto(); $('#learnRoot').classList.add('hidden'); document.body.classList.remove('learn-open'); lesson = null; }

  function renderHome() {
    stopAuto(); lesson = null;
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
    stopAuto();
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
      </div>`;
    $('#lvClose').onclick = close;
    $('#lvBack').onclick = renderHome;
    $('#lvPrev').onclick = () => go(-1);
    const nx = $('#lvNext'); if (nx) nx.onclick = () => go(1);
    $('#lvPlay').onclick = toggleAuto;
    const tr = $('#lvTry'); if (tr) tr.onclick = tryPractice;
    $$('#learnRoot .lv-dot').forEach((d) => d.onclick = () => { step = Number(d.dataset.i); renderStep(); });
    renderScene(s.scene);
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

  function toggleAuto() { if (autoTimer) stopAuto(); else startAuto(); }
  function startAuto() {
    stopAuto();
    const btn = $('#lvPlay'); if (btn) { btn.textContent = '⏸ Pause'; btn.classList.add('on'); }
    autoTimer = setInterval(() => { if (step >= lesson.steps.length - 1) { stopAuto(); return; } go(1); }, 4200);
  }
  function stopAuto() { if (autoTimer) { clearInterval(autoTimer); autoTimer = null; } const btn = $('#lvPlay'); if (btn) { btn.textContent = '▶ Auto-play'; btn.classList.remove('on'); } }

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
