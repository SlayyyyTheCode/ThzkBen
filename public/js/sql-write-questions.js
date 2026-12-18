/*
 * SQL Writes & Modeling — a module that goes beyond SELECT: INSERT/UPDATE/DELETE,
 * UPSERT, transactions, constraints & DDL, schema design/normalization, and indexing.
 *
 * These change the DATABASE STATE, so they can't be graded by comparing a SELECT.
 * Each question carries a `check` query. Grading runs, on a fresh copy of the data:
 *     <schema> ; <your statements> ; <check>     vs     <schema> ; <solution> ; <check>
 * and compares the two check results. `checkLabel` is a plain-English description shown
 * to the learner. Datasets reused from SCHEMAS (company, shop, app, iot).
 */
(function (root) {
  const Q = [
    /* ---------------------------------- EASY: core DML ---------------------------------- */
    {
      id: 1, difficulty: 'Easy', schema: 'shop', tags: ['INSERT'],
      title: 'Add a Product',
      prompt: `<p>The catalogue has a new item. <b>INSERT</b> one row into <code>products</code>:</p>
<ul><li>name <code>USB-C Cable</code>, category <code>Electronics</code>, price <code>12.50</code>, stock <code>100</code>.</li></ul>
<p>Let the <code>id</code> fill itself in (it's an auto <code>INTEGER PRIMARY KEY</code>), so list the other columns.</p>`,
      hint: 'INSERT INTO products (name, category, price, stock) VALUES (…);  — naming the columns lets the id auto-fill.',
      solution: `INSERT INTO products (name, category, price, stock)
VALUES ('USB-C Cable', 'Electronics', 12.50, 100);`,
      check: `SELECT name, category, price, stock FROM products WHERE name = 'USB-C Cable';`,
      checkLabel: 'the new product row (name, category, price, stock).',
    },
    {
      id: 2, difficulty: 'Easy', schema: 'shop', tags: ['INSERT', 'multi-row'],
      title: 'Two New Customers',
      prompt: `<p>Add <b>two</b> customers in a single multi-row INSERT into <code>customers</code> (columns: name, email, city, country, signup_date, referred_by):</p>
<ul><li><code>Grace Hopper</code>, <code>grace@mail.com</code>, Boston, USA, 2024-02-01, no referrer</li>
<li><code>Alan Kay</code>, <code>alan@mail.com</code>, Palo Alto, USA, 2024-02-02, no referrer</li></ul>`,
      hint: 'One INSERT, two value tuples: VALUES (…), (…);  Use NULL for "no referrer".',
      solution: `INSERT INTO customers (name, email, city, country, signup_date, referred_by) VALUES
 ('Grace Hopper', 'grace@mail.com', 'Boston', 'USA', '2024-02-01', NULL),
 ('Alan Kay', 'alan@mail.com', 'Palo Alto', 'USA', '2024-02-02', NULL);`,
      check: `SELECT name, city, country FROM customers WHERE email IN ('grace@mail.com','alan@mail.com') ORDER BY name;`,
      checkLabel: 'the two new customers (name, city, country).',
    },
    {
      id: 3, difficulty: 'Easy', schema: 'shop', tags: ['UPDATE', 'WHERE'],
      title: 'Reprice an Item',
      prompt: `<p>Marketing dropped the price of the <code>Wireless Mouse</code>. <b>UPDATE</b> its <code>price</code> to <code>34.99</code>.</p>
<p class="muted">Remember the WHERE clause — an UPDATE with no WHERE changes <i>every</i> row.</p>`,
      hint: 'UPDATE products SET price = 34.99 WHERE name = \'Wireless Mouse\';',
      solution: `UPDATE products SET price = 34.99 WHERE name = 'Wireless Mouse';`,
      check: `SELECT name, price FROM products WHERE name = 'Wireless Mouse';`,
      checkLabel: 'the mouse\u2019s name and new price.',
    },
    {
      id: 4, difficulty: 'Easy', schema: 'shop', tags: ['DELETE', 'WHERE'],
      title: 'Remove a Customer',
      prompt: `<p>A customer asked to be deleted. <b>DELETE</b> the customer named <code>James Wilson</code> from <code>customers</code>.</p>`,
      hint: 'DELETE FROM customers WHERE name = \'James Wilson\';',
      solution: `DELETE FROM customers WHERE name = 'James Wilson';`,
      check: `SELECT COUNT(*) AS remaining FROM customers WHERE name = 'James Wilson';`,
      checkLabel: 'how many "James Wilson" rows remain (should be 0).',
    },
    {
      id: 5, difficulty: 'Easy', schema: 'shop', tags: ['INSERT SELECT', 'CREATE TABLE'],
      title: 'Copy Into a New Table',
      prompt: `<p>Build a <code>featured</code> table and fill it from a query. First <b>CREATE TABLE</b> <code>featured(product_id, name, price)</code>, then <b>INSERT … SELECT</b> every <code>Electronics</code> product into it.</p>`,
      hint: 'CREATE TABLE featured (…);  then  INSERT INTO featured (…) SELECT id, name, price FROM products WHERE category = \'Electronics\';',
      solution: `CREATE TABLE featured (product_id INTEGER, name TEXT, price REAL);
INSERT INTO featured (product_id, name, price)
SELECT id, name, price FROM products WHERE category = 'Electronics';`,
      check: `SELECT name, price FROM featured ORDER BY name;`,
      checkLabel: 'the rows copied into the new featured table.',
    },
    {
      id: 6, difficulty: 'Easy', schema: 'shop', tags: ['ALTER TABLE', 'DEFAULT'],
      title: 'Add a Column',
      prompt: `<p>Add a <code>discount</code> column to <code>products</code> with a default of <code>0</code>, using <b>ALTER TABLE … ADD COLUMN</b>. Existing rows should pick up the default automatically.</p>`,
      hint: 'ALTER TABLE products ADD COLUMN discount REAL DEFAULT 0;',
      solution: `ALTER TABLE products ADD COLUMN discount REAL DEFAULT 0;`,
      check: `SELECT COUNT(*) AS rows, SUM(CASE WHEN discount = 0 THEN 1 ELSE 0 END) AS zero_discount FROM products;`,
      checkLabel: 'total products vs how many have discount 0 (they should match).',
    },

    /* ------------------------------ MEDIUM: expressions, upsert, transactions ------------------------------ */
    {
      id: 7, difficulty: 'Medium', schema: 'company', tags: ['UPDATE', 'arithmetic'],
      title: 'Give a Raise',
      prompt: `<p>Everyone in <b>department 1</b> gets a <b>10% raise</b>. <b>UPDATE</b> their <code>salary</code> to <code>salary × 1.10</code>, <b>rounded to the nearest whole number</b> with <code>ROUND(…)</code>.</p>`,
      hint: 'UPDATE employees SET salary = ROUND(salary * 1.10) WHERE department_id = 1;',
      solution: `UPDATE employees SET salary = ROUND(salary * 1.10) WHERE department_id = 1;`,
      check: `SELECT name, salary FROM employees WHERE department_id = 1 ORDER BY name;`,
      checkLabel: 'the department-1 employees and their new salaries.',
    },
    {
      id: 8, difficulty: 'Medium', schema: 'shop', tags: ['UPDATE', 'subquery', 'NOT EXISTS'],
      title: 'Discontinue Dead Stock',
      prompt: `<p>Set <code>stock = 0</code> for every product that has <b>never</b> appeared in any <code>order_items</code> row. Use a subquery so the UPDATE targets only the never-ordered products.</p>`,
      hint: 'UPDATE products SET stock = 0 WHERE NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = products.id);',
      solution: `UPDATE products SET stock = 0
WHERE NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = products.id);`,
      check: `SELECT id, name, stock FROM products WHERE stock = 0 ORDER BY id;`,
      checkLabel: 'the products now set to zero stock.',
    },
    {
      id: 9, difficulty: 'Medium', schema: 'shop', tags: ['UPSERT', 'ON CONFLICT'],
      title: 'Accumulating Inventory (UPSERT)',
      prompt: `<p>Create <code>inventory(product_id PRIMARY KEY, qty INTEGER DEFAULT 0)</code>, then apply this delivery where the <b>same product can appear twice and must add up</b>: <code>(1, +10)</code>, <code>(2, +5)</code>, <code>(1, +3)</code>.</p>
<p>Use <b>INSERT … ON CONFLICT(product_id) DO UPDATE SET qty = qty + excluded.qty</b> so a repeat accumulates instead of failing.</p>`,
      hint: 'excluded.qty is "the value that tried to be inserted". DO UPDATE SET qty = qty + excluded.qty adds it on.',
      solution: `CREATE TABLE inventory (product_id INTEGER PRIMARY KEY, qty INTEGER DEFAULT 0);
INSERT INTO inventory (product_id, qty) VALUES (1, 10)
  ON CONFLICT(product_id) DO UPDATE SET qty = qty + excluded.qty;
INSERT INTO inventory (product_id, qty) VALUES (2, 5)
  ON CONFLICT(product_id) DO UPDATE SET qty = qty + excluded.qty;
INSERT INTO inventory (product_id, qty) VALUES (1, 3)
  ON CONFLICT(product_id) DO UPDATE SET qty = qty + excluded.qty;`,
      check: `SELECT product_id, qty FROM inventory ORDER BY product_id;`,
      checkLabel: 'the accumulated inventory — product 1 should total 13, product 2 should be 5.',
    },
    {
      id: 10, difficulty: 'Medium', schema: 'shop', tags: ['DELETE', 'dedupe', 'GROUP BY'],
      title: 'De-duplicate Customers',
      prompt: `<p>Some customers were entered twice under the same email. <b>DELETE</b> the duplicates, keeping only the row with the <b>smallest id</b> per email. Leave customers whose email is <code>NULL</code> untouched.</p>`,
      hint: 'Keep the survivors: WHERE email IS NOT NULL AND id NOT IN (SELECT MIN(id) FROM customers WHERE email IS NOT NULL GROUP BY email).',
      solution: `DELETE FROM customers
WHERE email IS NOT NULL
  AND id NOT IN (SELECT MIN(id) FROM customers WHERE email IS NOT NULL GROUP BY email);`,
      check: `SELECT COUNT(*) AS total, COUNT(DISTINCT email) AS distinct_emails FROM customers WHERE email IS NOT NULL;`,
      checkLabel: 'non-null rows vs distinct emails — after de-duping they should be equal.',
    },
    {
      id: 11, difficulty: 'Medium', schema: 'shop', tags: ['transaction', 'last_insert_rowid'],
      title: 'Atomic Order (COMMIT)',
      prompt: `<p>Record an order and its line item <b>together</b> inside a transaction. Between <code>BEGIN</code> and <code>COMMIT</code>:</p>
<ol><li>INSERT an order: customer_id <code>1</code>, order_date <code>2024-03-01</code>, status <code>paid</code>.</li>
<li>INSERT its item: use <code>last_insert_rowid()</code> as the order_id, product_id <code>2</code>, quantity <code>1</code>, unit_price <code>29.99</code>.</li></ol>`,
      hint: 'last_insert_rowid() returns the id SQLite just generated for the order, so the item links to the right order.',
      solution: `BEGIN;
INSERT INTO orders (customer_id, order_date, status) VALUES (1, '2024-03-01', 'paid');
INSERT INTO order_items (order_id, product_id, quantity, unit_price)
VALUES (last_insert_rowid(), 2, 1, 29.99);
COMMIT;`,
      check: `SELECT o.customer_id, oi.product_id, oi.quantity
FROM orders o JOIN order_items oi ON oi.order_id = o.id
WHERE o.order_date = '2024-03-01';`,
      checkLabel: 'the new order joined to its line item (proves they linked correctly).',
    },
    {
      id: 12, difficulty: 'Medium', schema: 'app', tags: ['transaction', 'ROLLBACK'],
      title: 'Undo With ROLLBACK',
      prompt: `<p>Start a transaction, insert a payment (<code>user_id 2</code>, <code>paid_on 2024-04-01</code>, <code>amount 99.00</code>), then realise it was a mistake and <b>ROLLBACK</b> so nothing is saved.</p>`,
      hint: 'BEGIN; INSERT …; ROLLBACK;  — ROLLBACK throws away everything since BEGIN.',
      solution: `BEGIN;
INSERT INTO payments (user_id, paid_on, amount) VALUES (2, '2024-04-01', 99.00);
ROLLBACK;`,
      check: `SELECT COUNT(*) AS saved FROM payments WHERE paid_on = '2024-04-01';`,
      checkLabel: 'how many such payments were saved (should be 0 — the rollback undid it).',
    },
    {
      id: 13, difficulty: 'Medium', schema: 'shop', tags: ['CREATE TABLE', 'constraints', 'CHECK', 'UNIQUE'],
      title: 'A Well-Constrained Table',
      prompt: `<p>Create a table <code>accounts</code> that defends its own data:</p>
<ul><li><code>id</code> — integer primary key</li>
<li><code>email</code> — text, <b>required</b> (NOT NULL) and <b>unique</b></li>
<li><code>balance</code> — real, <b>defaults to 0</b> and may <b>never be negative</b> (a CHECK)</li></ul>
<p class="muted">The check inserts test rows — a valid one, a negative balance, and a duplicate email — and expects your constraints to reject the bad two.</p>`,
      hint: 'CREATE TABLE accounts (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, balance REAL NOT NULL DEFAULT 0 CHECK (balance >= 0));',
      solution: `CREATE TABLE accounts (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  balance REAL NOT NULL DEFAULT 0 CHECK (balance >= 0)
);`,
      check: `INSERT OR IGNORE INTO accounts (email) VALUES ('a@x');
INSERT OR IGNORE INTO accounts (email, balance) VALUES ('b@x', -5);
INSERT OR IGNORE INTO accounts (email, balance) VALUES ('a@x', 10);
SELECT email, balance FROM accounts ORDER BY email;`,
      checkLabel: 'the rows that survived — only ("a@x", 0) should remain; the negative balance and the duplicate email must be rejected.',
    },
    {
      id: 14, difficulty: 'Medium', schema: 'shop', tags: ['UPDATE', 'CASE', 'ALTER TABLE'],
      title: 'Tier by Price (CASE)',
      prompt: `<p>Add a text column <code>price_tier</code> to <code>products</code>, then set it in a <b>single UPDATE</b> using <code>CASE</code>:</p>
<ul><li>price ≥ 500 → <code>premium</code></li><li>price ≥ 100 → <code>mid</code></li><li>otherwise → <code>budget</code></li></ul>`,
      hint: 'CASE checks top-to-bottom, so order the branches high → low. ALTER TABLE products ADD COLUMN price_tier TEXT; then one UPDATE.',
      solution: `ALTER TABLE products ADD COLUMN price_tier TEXT;
UPDATE products SET price_tier = CASE
  WHEN price >= 500 THEN 'premium'
  WHEN price >= 100 THEN 'mid'
  ELSE 'budget'
END;`,
      check: `SELECT price_tier, COUNT(*) AS n FROM products GROUP BY price_tier ORDER BY price_tier;`,
      checkLabel: 'how many products landed in each tier.',
    },

    /* ------------------------------ HARD: modeling, keys & indexing ------------------------------ */
    {
      id: 15, difficulty: 'Hard', schema: 'shop', tags: ['FOREIGN KEY', 'UNIQUE', 'CHECK', 'modeling'],
      title: 'Reviews With a Foreign Key',
      prompt: `<p>Create a <code>reviews</code> table wired to the catalogue:</p>
<ul><li><code>id</code> — integer primary key</li>
<li><code>product_id</code> — <b>references</b> <code>products(id)</code></li>
<li><code>rating</code> — integer, must be <b>between 1 and 5</b> (CHECK)</li>
<li>at most <b>one review per product</b> (UNIQUE on product_id)</li></ul>`,
      hint: 'Column FK shorthand: product_id INTEGER REFERENCES products(id). Add CHECK (rating BETWEEN 1 AND 5) and UNIQUE(product_id).',
      solution: `CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  product_id INTEGER REFERENCES products(id),
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  UNIQUE (product_id)
);`,
      check: `INSERT OR IGNORE INTO reviews (id, product_id, rating) VALUES (1, 1, 5);
INSERT OR IGNORE INTO reviews (id, product_id, rating) VALUES (2, 1, 4);
INSERT OR IGNORE INTO reviews (id, product_id, rating) VALUES (3, 2, 9);
SELECT (SELECT COUNT(*) FROM reviews) AS rows,
       (SELECT COUNT(*) FROM pragma_foreign_key_list('reviews') WHERE "table" = 'products' AND "to" = 'id') AS fk_to_products;`,
      checkLabel: 'rows kept (should be 1 — duplicate product and out-of-range rating rejected) and whether the foreign key points at products(id) (should be 1).',
    },
    {
      id: 16, difficulty: 'Hard', schema: 'shop', tags: ['normalization', 'INSERT SELECT', 'migration'],
      title: 'Extract an Addresses Table',
      prompt: `<p>Normalize the data: pull addresses out of <code>customers</code> into their own table.</p>
<ol><li>CREATE <code>addresses(id PRIMARY KEY, customer_id REFERENCES customers(id), city, country)</code>.</li>
<li>Migrate: one address row per customer, copying their <code>city</code> and <code>country</code>.</li></ol>
<p class="muted">The check joins the two tables back together — it should reproduce every customer\u2019s city and country.</p>`,
      hint: 'INSERT INTO addresses (customer_id, city, country) SELECT id, city, country FROM customers;',
      solution: `CREATE TABLE addresses (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(id),
  city TEXT,
  country TEXT
);
INSERT INTO addresses (customer_id, city, country)
SELECT id, city, country FROM customers;`,
      check: `SELECT c.name, a.city, a.country
FROM customers c JOIN addresses a ON a.customer_id = c.id
ORDER BY c.id;`,
      checkLabel: 'each customer joined to their migrated address (city, country).',
    },
    {
      id: 17, difficulty: 'Hard', schema: 'shop', tags: ['many-to-many', 'junction table', 'modeling'],
      title: 'A Many-to-Many Junction',
      prompt: `<p>Products can have many tags, and a tag applies to many products — that needs a <b>junction table</b>. Create <code>product_tags(product_id, tag)</code> with a composite primary key, then tag: product <code>1</code> as <code>sale</code> and <code>new</code>, and product <code>2</code> as <code>sale</code>.</p>`,
      hint: 'PRIMARY KEY (product_id, tag) makes the pair unique. Then one INSERT with three rows.',
      solution: `CREATE TABLE product_tags (
  product_id INTEGER,
  tag TEXT,
  PRIMARY KEY (product_id, tag)
);
INSERT INTO product_tags (product_id, tag) VALUES (1, 'sale'), (1, 'new'), (2, 'sale');`,
      check: `SELECT product_id, tag FROM product_tags ORDER BY product_id, tag;`,
      checkLabel: 'the product↔tag links you created.',
    },
    {
      id: 18, difficulty: 'Hard', schema: 'shop', tags: ['UNIQUE INDEX', 'integrity'],
      title: 'Forbid Duplicate Names',
      prompt: `<p>Two products must never share a name. Add a <b>UNIQUE index</b> on <code>products(name)</code>.</p>
<p class="muted">The check reads back which columns carry a unique index (the index name doesn\u2019t matter).</p>`,
      hint: 'CREATE UNIQUE INDEX idx_products_name ON products(name);',
      solution: `CREATE UNIQUE INDEX idx_products_name ON products(name);`,
      check: `SELECT ii.name AS unique_column
FROM pragma_index_list('products') il
JOIN pragma_index_info(il.name) ii
WHERE il."unique" = 1
ORDER BY ii.name;`,
      checkLabel: 'the column(s) now protected by a unique index (should be "name").',
    },
    {
      id: 19, difficulty: 'Hard', schema: 'shop', tags: ['CREATE INDEX', 'performance', 'EXPLAIN'],
      title: 'Index the Hot Filter',
      prompt: `<p>Reports constantly filter <code>orders</code> by <code>customer_id</code>, and it\u2019s doing a full scan. Add an <b>index</b> so those lookups become a fast search.</p>
<p class="muted">Try <code>EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 1;</code> in the 🧪 Test Lab before and after — "SCAN" should become "SEARCH … USING INDEX".</p>`,
      hint: 'CREATE INDEX idx_orders_customer ON orders(customer_id);',
      solution: `CREATE INDEX idx_orders_customer ON orders(customer_id);`,
      check: `SELECT ii.name AS indexed_column
FROM pragma_index_list('orders') il
JOIN pragma_index_info(il.name) ii
ORDER BY ii.name;`,
      checkLabel: 'the column(s) you indexed on orders (should include "customer_id").',
    },
    {
      id: 20, difficulty: 'Hard', schema: 'iot', tags: ['composite index', 'performance'],
      title: 'A Composite Index',
      prompt: `<p>Dashboards query <code>readings</code> by <code>device_id</code> and sort the matches by <code>ts</code>. Create <b>one composite index</b> that supports both — the column order matters (filter column first, then the sort column).</p>`,
      hint: 'CREATE INDEX idx_readings_dev_ts ON readings(device_id, ts);  — leading column = the equality filter.',
      solution: `CREATE INDEX idx_readings_dev_ts ON readings(device_id, ts);`,
      check: `SELECT ii.seqno, ii.name
FROM pragma_index_list('readings') il
JOIN pragma_index_info(il.name) ii
ORDER BY ii.seqno;`,
      checkLabel: 'the index columns in order (should be device_id at position 0, then ts at position 1).',
    },

    /* ------------------------------ EXTREME: full migrations & self-reference ------------------------------ */
    {
      id: 21, difficulty: 'Extreme', schema: 'shop', tags: ['normalization', 'dimension', 'migration'],
      title: 'Normalize Categories',
      prompt: `<p>Turn the repeated <code>category</code> text on <code>products</code> into a proper dimension + mapping.</p>
<ol><li>CREATE <code>categories(id PRIMARY KEY, name UNIQUE)</code> and fill it with each <b>distinct</b> category.</li>
<li>CREATE <code>product_category(product_id, category_id)</code> and map every product to its category\u2019s new id.</li></ol>
<p class="muted">The check joins products → product_category → categories; it must reproduce each product\u2019s original category.</p>`,
      hint: 'Fill the dimension with SELECT DISTINCT category. Build the map by joining products to categories ON name = category.',
      solution: `CREATE TABLE categories (id INTEGER PRIMARY KEY, name TEXT UNIQUE);
INSERT INTO categories (name) SELECT DISTINCT category FROM products ORDER BY category;
CREATE TABLE product_category (product_id INTEGER, category_id INTEGER);
INSERT INTO product_category (product_id, category_id)
SELECT p.id, c.id FROM products p JOIN categories c ON c.name = p.category;`,
      check: `SELECT p.name, c.name AS category
FROM products p
JOIN product_category pc ON pc.product_id = p.id
JOIN categories c ON c.id = pc.category_id
ORDER BY p.id;`,
      checkLabel: 'each product with the category reached through your two new tables.',
    },
    {
      id: 22, difficulty: 'Extreme', schema: 'app', tags: ['self-reference', 'FOREIGN KEY', 'recursive CTE'],
      title: 'A Self-Referencing Org Chart',
      prompt: `<p>Model a hierarchy that points at itself. Create <code>org(id PRIMARY KEY, name, manager_id REFERENCES org(id))</code>, then insert this chain:</p>
<ul><li>1 <code>CEO</code> — no manager</li><li>2 <code>VP</code> → 1</li><li>3 <code>Lead</code> → 2</li><li>4 <code>Eng</code> → 3</li></ul>
<p class="muted">The check walks the tree with a recursive CTE and reports each person\u2019s depth — proving your links form a real chain.</p>`,
      hint: 'A self-referencing FK: manager_id REFERENCES org(id). The CEO\u2019s manager_id is NULL.',
      solution: `CREATE TABLE org (
  id INTEGER PRIMARY KEY,
  name TEXT,
  manager_id INTEGER REFERENCES org(id)
);
INSERT INTO org (id, name, manager_id) VALUES
 (1, 'CEO', NULL), (2, 'VP', 1), (3, 'Lead', 2), (4, 'Eng', 3);`,
      check: `WITH RECURSIVE tree(id, name, depth) AS (
  SELECT id, name, 0 FROM org WHERE manager_id IS NULL
  UNION ALL
  SELECT o.id, o.name, tree.depth + 1 FROM org o JOIN tree ON o.manager_id = tree.id
)
SELECT name, depth FROM tree ORDER BY depth, name;`,
      checkLabel: 'each person and their depth in the chain (CEO 0, VP 1, Lead 2, Eng 3).',
    },
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = Q;
  else root.SQL_WRITE = Q;
})(this);
