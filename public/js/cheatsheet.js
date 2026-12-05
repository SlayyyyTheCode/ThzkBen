window.CHEATSHEET = `
<section>
<h3>1 · Anatomy of a query</h3>
<pre>SELECT   column, AGG(column) AS alias   -- 5. pick columns
FROM     table t                        -- 1. where data comes from
JOIN     other o ON o.t_id = t.id       -- 1. combine tables
WHERE    condition                      -- 2. filter ROWS
GROUP BY column                         -- 3. make groups
HAVING   AGG(column) &gt; 10               -- 4. filter GROUPS
ORDER BY alias DESC                     -- 6. sort
LIMIT    10 OFFSET 0;                   -- 7. slice</pre>
<p>The numbers show the order the database actually <i>evaluates</i> clauses. That's why you can't use a SELECT alias in WHERE, but you can in ORDER BY.</p>
</section>

<section>
<h3>2 · Filtering</h3>
<pre>WHERE price &gt; 100 AND stock &lt;&gt; 0
WHERE country IN ('UK', 'USA')
WHERE price BETWEEN 20 AND 100      -- inclusive
WHERE name LIKE 'A%'                -- % = any chars, _ = one char
WHERE email IS NULL                 -- never "= NULL"
WHERE NOT (a OR b)</pre>
</section>

<section>
<h3>3 · Aggregates</h3>
<pre>COUNT(*)            -- rows
COUNT(col)          -- non-NULL values
COUNT(DISTINCT col)
SUM(col)  AVG(col)  MIN(col)  MAX(col)
ROUND(x, 2)</pre>
<p>Every SELECT column must either be inside an aggregate or listed in GROUP BY.</p>
</section>

<section>
<h3>4 · Joins</h3>
<pre>A JOIN B ON ...        -- only matching rows (INNER)
A LEFT JOIN B ON ...   -- all of A; B cols NULL if no match
A CROSS JOIN B         -- every combination
employees e JOIN employees m ON e.manager_id = m.id  -- self join</pre>
<p><b>Anti-join</b> ("rows in A with no match in B"):</p>
<pre>SELECT a.* FROM A a LEFT JOIN B b ON b.a_id = a.id WHERE b.id IS NULL;
SELECT * FROM A a WHERE NOT EXISTS (SELECT 1 FROM B b WHERE b.a_id = a.id);</pre>
</section>

<section>
<h3>5 · Subqueries &amp; CTEs</h3>
<pre>WHERE salary &gt; (SELECT AVG(salary) FROM employees)   -- scalar
WHERE id IN (SELECT customer_id FROM orders)          -- list

WITH totals AS (
  SELECT customer_id, SUM(amount) AS total FROM payments GROUP BY customer_id
)
SELECT * FROM totals WHERE total &gt; 100;

WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x &lt; 10)
SELECT x FROM n;    -- 1..10</pre>
</section>

<section>
<h3>6 · CASE, NULLs, strings</h3>
<pre>CASE WHEN x &lt; 50 THEN 'low' WHEN x &lt; 300 THEN 'mid' ELSE 'high' END
COALESCE(email, 'n/a')      -- first non-NULL
NULLIF(a, 0)                -- NULL if a = 0 (avoid divide by zero)
UPPER(s) LOWER(s) LENGTH(s) TRIM(s) SUBSTR(s, start, len)
s1 || ' ' || s2             -- concatenate
instr(s, 'x')               -- position, 0 if absent</pre>
<p>Integer ÷ integer truncates: <code>5/2 = 2</code>. Use <code>5 * 1.0 / 2</code> or <code>100.0 * a / b</code>.</p>
</section>

<section>
<h3>7 · Dates (SQLite stores them as text)</h3>
<pre>date('2024-03-01', '+1 day')            -- '2024-03-02'
datetime(ts, '+1 hour')
date(ts)                                 -- strip the time
strftime('%Y', d)  strftime('%Y-%m', d)  -- year, year-month
julianday(b) - julianday(a)              -- days between (decimal)
(julianday(b) - julianday(a)) * 24       -- hours between</pre>
</section>

<section>
<h3>8 · Window functions</h3>
<pre>ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC)
RANK()       -- 1,2,2,4  (gaps)
DENSE_RANK() -- 1,2,2,3  (no gaps)
NTILE(4)     -- bucket into 4 groups
LAG(x) / LEAD(x) OVER (ORDER BY d)       -- previous / next row
SUM(x) OVER (ORDER BY d)                 -- running total
AVG(x) OVER (PARTITION BY g)             -- group avg on every row
AVG(x) OVER (ORDER BY d ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)</pre>
<p>Windows keep every row (unlike GROUP BY). You can't filter on them in WHERE — wrap in a CTE first.</p>
</section>

<section>
<h3>9 · Set operations</h3>
<pre>SELECT ... UNION     SELECT ...   -- combine, remove duplicates
SELECT ... UNION ALL SELECT ...   -- combine, keep duplicates
SELECT ... INTERSECT SELECT ...   -- in both
SELECT ... EXCEPT    SELECT ...   -- in first, not second</pre>
</section>

<section>
<h3>10 · Debugging habits</h3>
<ul>
<li>Start with <code>SELECT * FROM table LIMIT 5</code> to see the data.</li>
<li>Build joins one table at a time and check row counts.</li>
<li>Select some text in the editor and press Run to execute only that part.</li>
<li>Wrong row count after a JOIN? You probably duplicated rows (one-to-many).</li>
<li>Missing rows? An INNER JOIN or a WHERE on a LEFT-joined column dropped them.</li>
</ul>
</section>
`;
