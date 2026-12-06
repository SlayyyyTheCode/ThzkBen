/*
 * Mini-projects: longer, scenario-based work made of several graded tasks.
 * Each task runs against a FRESH copy of the dataset, so write-tasks (UPDATE, DELETE,
 * CREATE VIEW ...) must be followed by a SELECT in the same submission.
 */
(function (root) {
  const P = [];
  const add = (o) => P.push(Object.assign({ difficulty: 'Project', tags: [] }, o));
  const t = (title, prompt, columns, hint, solution, ordered = false) => ({ title, prompt, columns, hint, solution, ordered });

  add({ id: 101, title: 'HR Onboarding Report', level: 'Beginner', minutes: 45, schema: 'company', tags: ['JOIN', 'COALESCE', 'GROUP BY'],
    brief: 'You just joined the People team. Your manager needs a quick report on who works where before the quarterly review.',
    tasks: [
      t('Staff directory', 'List every employee with their department name. Employees without a department must show <code>\'Unassigned\'</code>.',
        ['employee', 'department'], 'LEFT JOIN departments, then COALESCE the department name.',
        "SELECT e.name AS employee, COALESCE(d.name, 'Unassigned') AS department\nFROM employees e LEFT JOIN departments d ON d.id = e.department_id;"),
      t('Department summary', 'For each department that has staff: headcount and average salary (rounded to 0 decimals). Sort by headcount descending, then department name ascending.',
        ['department', 'headcount', 'avg_salary'], 'JOIN, GROUP BY, two ORDER BY keys.',
        'SELECT d.name AS department, COUNT(*) AS headcount, ROUND(AVG(e.salary), 0) AS avg_salary\nFROM employees e JOIN departments d ON d.id = e.department_id\nGROUP BY d.id, d.name\nORDER BY headcount DESC, department ASC;', true),
      t('Missing contact details', 'Which employees have no email? Return their name and department (<code>\'Unassigned\'</code> if none).',
        ['name', 'department'], 'Same LEFT JOIN as task 1, plus <code>WHERE email IS NULL</code>.',
        "SELECT e.name, COALESCE(d.name, 'Unassigned') AS department\nFROM employees e LEFT JOIN departments d ON d.id = e.department_id\nWHERE e.email IS NULL;"),
      t('New joiners', 'List employees hired on or after <code>2022-06-01</code>: name, department (or <code>\'Unassigned\'</code>) and hire_date, oldest hire first.',
        ['name', 'department', 'hire_date'], 'Compare dates as text, then ORDER BY hire_date.',
        "SELECT e.name, COALESCE(d.name, 'Unassigned') AS department, e.hire_date\nFROM employees e LEFT JOIN departments d ON d.id = e.department_id\nWHERE e.hire_date >= '2022-06-01'\nORDER BY e.hire_date;", true),
    ] });

  add({ id: 102, title: 'Store Catalogue Audit', level: 'Beginner', minutes: 45, schema: 'shop', tags: ['WHERE', 'aggregates', 'arithmetic'],
    brief: 'The shop is preparing a restock order. Audit the catalogue and produce the numbers purchasing needs.',
    tasks: [
      t('Low stock', 'Products with fewer than 15 units in stock: name and stock, lowest stock first, then name.',
        ['name', 'stock'], '<code>WHERE stock &lt; 15 ORDER BY stock, name</code>',
        'SELECT name, stock FROM products WHERE stock < 15 ORDER BY stock, name;', true),
      t('Category price ranges', 'Per category: number of products, cheapest price, most expensive price and average price (2 decimals).',
        ['category', 'products', 'min_price', 'max_price', 'avg_price'], 'Four aggregates in one GROUP BY.',
        'SELECT category, COUNT(*) AS products, MIN(price) AS min_price, MAX(price) AS max_price, ROUND(AVG(price), 2) AS avg_price\nFROM products GROUP BY category;'),
      t('Reorder list', 'Every product with stock below 20 must be topped up to 50 units. Return name and reorder_qty (= 50 − stock), largest reorder first, then name.',
        ['name', 'reorder_qty'], 'Arithmetic in SELECT: <code>50 - stock</code>.',
        'SELECT name, 50 - stock AS reorder_qty FROM products WHERE stock < 20 ORDER BY reorder_qty DESC, name;', true),
      t('Stock value', 'Total inventory value (price × stock) per category, 2 decimals, highest first.',
        ['category', 'inventory_value'], 'SUM an expression.',
        'SELECT category, ROUND(SUM(price * stock), 2) AS inventory_value FROM products GROUP BY category ORDER BY inventory_value DESC;', true),
    ] });

  add({ id: 103, title: 'Flight Ops Daily Brief', level: 'Beginner', minutes: 50, schema: 'aviation', tags: ['dates', 'JOIN', 'CASE'],
    brief: 'Operations control wants a morning brief: what flew, what was late, and how punctual the network was.',
    tasks: [
      t('Today\'s board', 'All flights departing on <code>2024-03-02</code>: flight_no, origin, destination, departure, ordered by departure.',
        ['flight_no', 'origin', 'destination', 'departure'], "<code>date(departure) = '2024-03-02'</code>",
        "SELECT flight_no, origin, destination, departure FROM flights WHERE date(departure) = '2024-03-02' ORDER BY departure;", true),
      t('Status summary', 'Number of flights per status.', ['status', 'flights'], 'GROUP BY status.',
        'SELECT status, COUNT(*) AS flights FROM flights GROUP BY status;'),
      t('Late list', 'Flights delayed by more than 30 minutes: flight_no, aircraft registration, origin city and delay_minutes, worst delay first.',
        ['flight_no', 'registration', 'origin_city', 'delay_minutes'], 'Join flights to aircraft AND to airports (on origin).',
        'SELECT f.flight_no, a.registration, ap.city AS origin_city, f.delay_minutes\nFROM flights f JOIN aircraft a ON a.id = f.aircraft_id JOIN airports ap ON ap.code = f.origin\nWHERE f.delay_minutes > 30\nORDER BY f.delay_minutes DESC;', true),
      t('On-time performance', 'Among <b>landed</b> flights, what percentage had a delay of 15 minutes or less? One value, 1 decimal.',
        ['on_time_pct'], 'Conditional count ÷ total, times 100.0.',
        "SELECT ROUND(100.0 * SUM(CASE WHEN delay_minutes <= 15 THEN 1 ELSE 0 END) / COUNT(*), 1) AS on_time_pct\nFROM flights WHERE status = 'landed';"),
    ] });

  add({ id: 104, title: 'Customer Data Cleanup', level: 'Beginner', minutes: 50, schema: 'shop', tags: ['UPDATE', 'DELETE', 'data quality'],
    brief: 'Marketing complains about bounced emails and duplicate accounts. Find and fix the data problems. <b>Write tasks: run your UPDATE/DELETE, then a SELECT that shows the result, in the same submission.</b>',
    tasks: [
      t('Find duplicates', 'Emails used by more than one customer: email, number of accounts, and the earliest signup_date.',
        ['email', 'accounts', 'first_signup'], 'GROUP BY email HAVING COUNT(*) &gt; 1.',
        'SELECT email, COUNT(*) AS accounts, MIN(signup_date) AS first_signup FROM customers WHERE email IS NOT NULL GROUP BY email HAVING COUNT(*) > 1;'),
      t('Fill missing emails', "UPDATE customers so that a NULL email becomes the lowercase name with spaces replaced by dots plus <code>@mail.com</code> (e.g. <code>james.wilson@mail.com</code>). Then return id, name, email of all customers ordered by id.",
        ['id', 'name', 'email'], "<code>lower(replace(name, ' ', '.')) || '@mail.com'</code>",
        "UPDATE customers SET email = lower(replace(name, ' ', '.')) || '@mail.com' WHERE email IS NULL;\nSELECT id, name, email FROM customers ORDER BY id;", true),
      t('Remove duplicate accounts', 'DELETE duplicate customers, keeping only the <b>lowest id</b> per email (leave NULL emails alone). Then return id, name, email of the remaining customers ordered by id.',
        ['id', 'name', 'email'], '<code>DELETE FROM customers WHERE id NOT IN (SELECT MIN(id) FROM customers GROUP BY email)</code> — but think about NULLs.',
        'DELETE FROM customers\nWHERE email IS NOT NULL AND id NOT IN (SELECT MIN(id) FROM customers WHERE email IS NOT NULL GROUP BY email);\nSELECT id, name, email FROM customers ORDER BY id;', true),
      t('Real customers per country', 'Count unique (non-NULL) emails per country. Sort by that count descending, then country.',
        ['country', 'customers'], 'COUNT(DISTINCT email) ignores NULLs automatically.',
        'SELECT country, COUNT(DISTINCT email) AS customers FROM customers GROUP BY country ORDER BY customers DESC, country;', true),
    ] });

  add({ id: 105, title: 'Sales Dashboard', level: 'Beginner', minutes: 60, schema: 'shop', tags: ['CTE', 'KPIs', 'window functions'],
    brief: 'Build the four queries behind the sales dashboard tiles. Revenue always means quantity × unit_price on <b>non-cancelled</b> orders.',
    tasks: [
      t('KPI tiles', 'One row: number of non-cancelled orders, total revenue (2 dp) and average order value (2 dp).',
        ['orders', 'revenue', 'avg_order_value'], 'First total each order in a CTE, then aggregate the CTE.',
        "WITH ot AS (\n  SELECT o.id, SUM(oi.quantity * oi.unit_price) AS amt\n  FROM orders o JOIN order_items oi ON oi.order_id = o.id\n  WHERE o.status <> 'cancelled' GROUP BY o.id\n)\nSELECT COUNT(*) AS orders, ROUND(SUM(amt), 2) AS revenue, ROUND(AVG(amt), 2) AS avg_order_value FROM ot;"),
      t('Revenue by country', 'Revenue per customer country (2 dp), highest first.',
        ['country', 'revenue'], 'customers → orders → order_items.',
        "SELECT c.country, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id\nWHERE o.status <> 'cancelled'\nGROUP BY c.country ORDER BY revenue DESC;", true),
      t('Quarterly trend', "Revenue per quarter labelled like <code>2023-Q1</code> (2 dp), in time order.",
        ['quarter', 'revenue'], "Quarter number = (month + 2) / 3 with integer division. <code>CAST(strftime('%m', d) AS INTEGER)</code>.",
        "SELECT strftime('%Y', o.order_date) || '-Q' || ((CAST(strftime('%m', o.order_date) AS INTEGER) + 2) / 3) AS quarter,\n       ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM orders o JOIN order_items oi ON oi.order_id = o.id\nWHERE o.status <> 'cancelled'\nGROUP BY quarter ORDER BY quarter;", true),
      t('Category champions', 'The top-revenue product in each category: category, product name, revenue (2 dp).',
        ['category', 'name', 'revenue'], 'Revenue per product in a CTE, then RANK() OVER (PARTITION BY category ...).',
        "WITH r AS (\n  SELECT p.category, p.name, SUM(oi.quantity * oi.unit_price) AS rev,\n         RANK() OVER (PARTITION BY p.category ORDER BY SUM(oi.quantity * oi.unit_price) DESC) AS rk\n  FROM products p JOIN order_items oi ON oi.product_id = p.id JOIN orders o ON o.id = oi.order_id\n  WHERE o.status <> 'cancelled'\n  GROUP BY p.id, p.category, p.name\n)\nSELECT category, name, ROUND(rev, 2) AS revenue FROM r WHERE rk = 1;"),
    ] });

  add({ id: 106, title: 'Sensor Health Check', level: 'Intermediate', minutes: 60, schema: 'iot', tags: ['LEFT JOIN', 'correlated subquery', 'CASE'],
    brief: 'The facilities team wants to know which sensors need attention before the weekend.',
    tasks: [
      t('Reporting summary', 'For every device (including silent ones): name, number of readings and timestamp of the latest reading (NULL if none).',
        ['name', 'readings', 'last_ts'], 'LEFT JOIN + COUNT(r.id).',
        'SELECT d.name, COUNT(r.id) AS readings, MAX(r.ts) AS last_ts FROM devices d LEFT JOIN readings r ON r.device_id = d.id GROUP BY d.id, d.name;'),
      t('Failed reads', 'Devices with at least one NULL temperature reading: device name and number of failed reads.',
        ['name', 'failed_reads'], 'Filter <code>temperature IS NULL</code> before grouping.',
        'SELECT d.name, COUNT(*) AS failed_reads FROM readings r JOIN devices d ON d.id = r.device_id WHERE r.temperature IS NULL GROUP BY d.id, d.name;'),
      t('Battery drain', 'For readings on <code>2024-03-01</code> only: battery at the first reading minus battery at the last reading, per device. Sort by drain descending, then name.',
        ['name', 'drain'], 'Two correlated subqueries with <code>ORDER BY ts LIMIT 1</code> (and DESC), or FIRST_VALUE / LAST_VALUE windows.',
        "WITH day AS (SELECT * FROM readings WHERE date(ts) = '2024-03-01'),\nb AS (\n  SELECT d.device_id,\n    (SELECT battery FROM day x WHERE x.device_id = d.device_id ORDER BY ts LIMIT 1) AS first_b,\n    (SELECT battery FROM day x WHERE x.device_id = d.device_id ORDER BY ts DESC LIMIT 1) AS last_b\n  FROM (SELECT DISTINCT device_id FROM day) d\n)\nSELECT dv.name, first_b - last_b AS drain FROM b JOIN devices dv ON dv.id = b.device_id ORDER BY drain DESC, dv.name;", true),
      t('Health status', "Every device with a status: <code>'OFFLINE'</code> if it has no readings, <code>'LOW BATTERY'</code> if its latest battery is below 50, otherwise <code>'OK'</code>.",
        ['name', 'status'], 'LEFT JOIN only the latest reading (match ts to the MAX ts for that device).',
        "SELECT d.name,\n  CASE WHEN r.battery IS NULL THEN 'OFFLINE' WHEN r.battery < 50 THEN 'LOW BATTERY' ELSE 'OK' END AS status\nFROM devices d\nLEFT JOIN readings r ON r.device_id = d.id AND r.ts = (SELECT MAX(ts) FROM readings x WHERE x.device_id = d.id);"),
    ] });

  add({ id: 107, title: 'Delivery Network Review', level: 'Intermediate', minutes: 60, schema: 'logistics', tags: ['pivot', 'RANK', 'aggregates'],
    brief: 'Regional management is reviewing warehouse performance. Prepare the four tables for their slide deck.',
    tasks: [
      t('Status by warehouse', 'One row per warehouse with counts of delivered, in_transit and returned shipments as three columns.',
        ['warehouse', 'delivered', 'in_transit', 'returned'], 'Conditional aggregation with CASE.',
        "SELECT w.name AS warehouse,\n  SUM(CASE WHEN s.status = 'delivered' THEN 1 ELSE 0 END) AS delivered,\n  SUM(CASE WHEN s.status = 'in_transit' THEN 1 ELSE 0 END) AS in_transit,\n  SUM(CASE WHEN s.status = 'returned' THEN 1 ELSE 0 END) AS returned\nFROM warehouses w LEFT JOIN shipments s ON s.warehouse_id = w.id\nGROUP BY w.id, w.name;"),
      t('Cost efficiency', 'For delivered shipments: cost per kg per warehouse = total cost ÷ total weight (2 dp).',
        ['warehouse', 'cost_per_kg'], 'Divide the two SUMs, not the average of ratios.',
        "SELECT w.name AS warehouse, ROUND(SUM(s.cost) / SUM(s.weight_kg), 2) AS cost_per_kg\nFROM shipments s JOIN warehouses w ON w.id = s.warehouse_id\nWHERE s.status = 'delivered' GROUP BY w.id, w.name;"),
      t('Driver of the warehouse', 'The driver(s) with the most delivered shipments in each warehouse (ties included): warehouse, driver, deliveries.',
        ['warehouse', 'driver', 'deliveries'], 'Count per (warehouse, driver) in a CTE, RANK within warehouse, keep rank 1.',
        "WITH c AS (\n  SELECT s.warehouse_id, d.name AS driver, COUNT(*) AS deliveries\n  FROM shipments s JOIN drivers d ON d.id = s.driver_id\n  WHERE s.status = 'delivered' GROUP BY s.warehouse_id, d.id, d.name\n), r AS (\n  SELECT *, RANK() OVER (PARTITION BY warehouse_id ORDER BY deliveries DESC) AS rk FROM c\n)\nSELECT w.name AS warehouse, driver, deliveries FROM r JOIN warehouses w ON w.id = r.warehouse_id WHERE rk = 1;"),
      t('Top destinations', 'Top 3 destination cities by total weight shipped (all statuses), heaviest first.',
        ['city', 'total_weight'], 'GROUP BY destination_city, ORDER BY, LIMIT.',
        'SELECT destination_city AS city, SUM(weight_kg) AS total_weight FROM shipments GROUP BY destination_city ORDER BY total_weight DESC LIMIT 3;', true),
    ] });

  add({ id: 108, title: 'Project Staffing & Budget', level: 'Intermediate', minutes: 60, schema: 'company', tags: ['multi-join', 'LEFT JOIN', 'arithmetic'],
    brief: 'Finance wants to know whether projects are staffed sensibly and how much of each budget the team\'s time is consuming. Assume 2,080 working hours per year.',
    tasks: [
      t('Project roster', 'project name, employee name, role — sorted by project, then role, then employee.',
        ['project', 'employee', 'role'], 'Join the bridge table employee_projects to both sides.',
        'SELECT p.name AS project, e.name AS employee, ep.role\nFROM employee_projects ep JOIN projects p ON p.id = ep.project_id JOIN employees e ON e.id = ep.employee_id\nORDER BY p.name, ep.role, e.name;', true),
      t('Stretched thin', 'Employees on more than one project: name and number of projects.',
        ['name', 'projects'], 'GROUP BY employee HAVING COUNT(*) &gt; 1.',
        'SELECT e.name, COUNT(*) AS projects FROM employee_projects ep JOIN employees e ON e.id = ep.employee_id GROUP BY e.id, e.name HAVING COUNT(*) > 1;'),
      t('Labour cost', 'Labour cost per project = Σ hours × (salary ÷ 2080), rounded to 0 dp. Projects with no members show 0.',
        ['project', 'labour_cost'], 'Two LEFT JOINs from projects; divide by 2080.0 to avoid integer division.',
        'SELECT p.name AS project, ROUND(COALESCE(SUM(ep.hours * e.salary / 2080.0), 0), 0) AS labour_cost\nFROM projects p LEFT JOIN employee_projects ep ON ep.project_id = p.id LEFT JOIN employees e ON e.id = ep.employee_id\nGROUP BY p.id, p.name;'),
      t('Budget utilisation', 'project, budget, labour_cost (0 dp) and pct_used = labour cost ÷ budget × 100 (2 dp, computed from the unrounded cost). Highest pct_used first.',
        ['project', 'budget', 'labour_cost', 'pct_used'], 'Wrap task 3 in a CTE that keeps the raw cost.',
        'WITH c AS (\n  SELECT p.name AS project, p.budget, COALESCE(SUM(ep.hours * e.salary / 2080.0), 0) AS cost\n  FROM projects p LEFT JOIN employee_projects ep ON ep.project_id = p.id LEFT JOIN employees e ON e.id = ep.employee_id\n  GROUP BY p.id, p.name, p.budget\n)\nSELECT project, budget, ROUND(cost, 0) AS labour_cost, ROUND(100.0 * cost / budget, 2) AS pct_used FROM c ORDER BY pct_used DESC;', true),
    ] });

  add({ id: 109, title: 'Passenger Loyalty Program', level: 'Intermediate', minutes: 60, schema: 'aviation', tags: ['CASE', 'CTE', 'HAVING'],
    brief: 'The airline is launching a 3-tier loyalty programme. Segment passengers based on their bookings.',
    tasks: [
      t('Passenger value', 'passenger_name, trips and total_spent, highest spend first, then name.',
        ['passenger_name', 'trips', 'total_spent'], 'GROUP BY passenger_name.',
        'SELECT passenger_name, COUNT(*) AS trips, SUM(price) AS total_spent FROM bookings GROUP BY passenger_name ORDER BY total_spent DESC, passenger_name;', true),
      t('Assign tiers', "Tier by total spend: <code>'Gold'</code> ≥ 8000, <code>'Silver'</code> ≥ 3000, else <code>'Blue'</code>. Return passenger_name and tier.",
        ['passenger_name', 'tier'], 'CASE over SUM(price).',
        "SELECT passenger_name,\n  CASE WHEN SUM(price) >= 8000 THEN 'Gold' WHEN SUM(price) >= 3000 THEN 'Silver' ELSE 'Blue' END AS tier\nFROM bookings GROUP BY passenger_name;"),
      t('Tier sizes', 'Number of members per tier.', ['tier', 'members'], 'Put task 2 in a CTE and group by tier.',
        "WITH t AS (\n  SELECT passenger_name, CASE WHEN SUM(price) >= 8000 THEN 'Gold' WHEN SUM(price) >= 3000 THEN 'Silver' ELSE 'Blue' END AS tier\n  FROM bookings GROUP BY passenger_name\n)\nSELECT tier, COUNT(*) AS members FROM t GROUP BY tier;"),
      t('Business regulars', 'Passengers who flew Business class on at least 2 different flights.',
        ['passenger_name'], 'COUNT(DISTINCT flight_id) in HAVING.',
        "SELECT passenger_name FROM bookings WHERE seat_class = 'Business' GROUP BY passenger_name HAVING COUNT(DISTINCT flight_id) >= 2;"),
    ] });

  add({ id: 110, title: 'Subscription Revenue', level: 'Intermediate', minutes: 60, schema: 'app', tags: ['dates', 'running total', 'data quality'],
    brief: 'The founders want a simple revenue picture for the investor update.',
    tasks: [
      t('Monthly revenue', "Revenue per month (<code>'YYYY-MM'</code>, 2 dp), in order.",
        ['month', 'revenue'], "strftime('%Y-%m', paid_on).",
        "SELECT strftime('%Y-%m', paid_on) AS month, ROUND(SUM(amount), 2) AS revenue FROM payments GROUP BY month ORDER BY month;", true),
      t('Revenue per user', 'Every user: username, plan and total paid (0 if nothing, 2 dp). Highest first, then username.',
        ['username', 'plan', 'total_paid'], 'LEFT JOIN payments + COALESCE.',
        'SELECT u.username, u.plan, ROUND(COALESCE(SUM(p.amount), 0), 2) AS total_paid\nFROM users u LEFT JOIN payments p ON p.user_id = u.id\nGROUP BY u.id, u.username, u.plan\nORDER BY total_paid DESC, u.username;', true),
      t('Plan mismatch', "Data-quality check: users on the <code>'free'</code> plan who nevertheless have payments. Return username and number of payments.",
        ['username', 'payments'], 'Inner join + WHERE plan = \'free\'.',
        "SELECT u.username, COUNT(*) AS payments FROM users u JOIN payments p ON p.user_id = u.id WHERE u.plan = 'free' GROUP BY u.id, u.username;"),
      t('Cumulative revenue', 'month, revenue and cumulative revenue to date (2 dp), in order.',
        ['month', 'revenue', 'cumulative'], 'SUM(...) OVER (ORDER BY month) on top of task 1.',
        "WITH m AS (SELECT strftime('%Y-%m', paid_on) AS month, SUM(amount) AS revenue FROM payments GROUP BY month)\nSELECT month, ROUND(revenue, 2) AS revenue, ROUND(SUM(revenue) OVER (ORDER BY month), 2) AS cumulative FROM m ORDER BY month;", true),
    ] });

  add({ id: 111, title: 'Engagement Analytics', level: 'Intermediate', minutes: 75, schema: 'app', tags: ['COUNT DISTINCT', 'dates', 'churn'],
    brief: 'Product wants to understand how engaged users are in the first 10 days of January 2024. Treat <code>2024-01-10</code> as "today".',
    tasks: [
      t('User activity', 'For users who logged in at least once: username, distinct active days, first and last login date.',
        ['username', 'active_days', 'first_login', 'last_login'], 'Duplicate same-day logins must count once.',
        'SELECT u.username, COUNT(DISTINCT l.login_date) AS active_days, MIN(l.login_date) AS first_login, MAX(l.login_date) AS last_login\nFROM users u JOIN logins l ON l.user_id = u.id GROUP BY u.id, u.username;'),
      t('Weekly actives', "Distinct users per week using <code>strftime('%W', login_date)</code> as the week label, in order.",
        ['week', 'wau'], 'GROUP BY the week expression.',
        "SELECT strftime('%W', login_date) AS week, COUNT(DISTINCT user_id) AS wau FROM logins GROUP BY week ORDER BY week;", true),
      t('Engagement rate', 'Every user: username, active_days, days_since_signup (signup day through 2024-01-10, inclusive) and engagement_pct = active ÷ days × 100 (1 dp).',
        ['username', 'active_days', 'days_since_signup', 'engagement_pct'], "Days inclusive = julianday('2024-01-10') − julianday(signup_date) + 1.",
        "SELECT u.username, COUNT(DISTINCT l.login_date) AS active_days,\n  CAST(julianday('2024-01-10') - julianday(u.signup_date) + 1 AS INTEGER) AS days_since_signup,\n  ROUND(100.0 * COUNT(DISTINCT l.login_date) / (julianday('2024-01-10') - julianday(u.signup_date) + 1), 1) AS engagement_pct\nFROM users u LEFT JOIN logins l ON l.user_id = u.id GROUP BY u.id, u.username;"),
      t('Churn risk', 'Users who have never logged in, or whose last login was before <code>2024-01-09</code>: username and last_login (NULL if never).',
        ['username', 'last_login'], 'HAVING with an OR, careful with NULL.',
        "SELECT u.username, MAX(l.login_date) AS last_login\nFROM users u LEFT JOIN logins l ON l.user_id = u.id\nGROUP BY u.id, u.username\nHAVING MAX(l.login_date) IS NULL OR MAX(l.login_date) < '2024-01-09';"),
    ] });

  add({ id: 112, title: 'Referral Programme ROI', level: 'Intermediate', minutes: 75, schema: 'shop', tags: ['SELF JOIN', 'CTE', 'segmentation'],
    brief: 'Is the referral programme worth it? Compare referred customers against organic ones. Spend = non-cancelled order revenue.',
    tasks: [
      t('Top referrers', 'Each customer who referred someone: referrer name and number of direct referrals.',
        ['referrer', 'referrals'], 'Self join customers on referred_by.',
        'SELECT r.name AS referrer, COUNT(*) AS referrals FROM customers c JOIN customers r ON r.id = c.referred_by GROUP BY r.id, r.name;'),
      t('Referred vs organic', "Among customers with any spend: segment (<code>'referred'</code> / <code>'organic'</code>), number of customers and average spend (2 dp).",
        ['segment', 'customers', 'avg_spend'], 'Compute spend per customer in a CTE, then CASE on referred_by.',
        "WITH spend AS (\n  SELECT c.id, c.referred_by, SUM(oi.quantity * oi.unit_price) AS total\n  FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id\n  WHERE o.status <> 'cancelled' GROUP BY c.id, c.referred_by\n)\nSELECT CASE WHEN referred_by IS NULL THEN 'organic' ELSE 'referred' END AS segment, COUNT(*) AS customers, ROUND(AVG(total), 2) AS avg_spend\nFROM spend GROUP BY segment;"),
      t('Revenue brought in', 'For each referrer whose referrals spent money: total spend of the customers they directly referred (2 dp).',
        ['referrer', 'referred_revenue'], 'Reuse the spend CTE and join it to the referrer.',
        "WITH spend AS (\n  SELECT c.id, c.referred_by, SUM(oi.quantity * oi.unit_price) AS total\n  FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id\n  WHERE o.status <> 'cancelled' GROUP BY c.id, c.referred_by\n)\nSELECT r.name AS referrer, ROUND(SUM(s.total), 2) AS referred_revenue FROM spend s JOIN customers r ON r.id = s.referred_by GROUP BY r.id, r.name;"),
      t('Time to first order', 'Customers who ordered (any status): name and whole days from signup to their first order.',
        ['name', 'days_to_first_order'], 'julianday(MIN(order_date)) − julianday(signup_date).',
        'SELECT c.name, CAST(julianday(MIN(o.order_date)) - julianday(c.signup_date) AS INTEGER) AS days_to_first_order\nFROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name, c.signup_date;'),
    ] });

  add({ id: 113, title: 'Hangar Climate Report', level: 'Advanced', minutes: 75, schema: 'iot', tags: ['pivot', 'self join', 'RANK'],
    brief: 'Aircraft parts in the hangars are sensitive to heat and humidity. Engineering wants a climate report.',
    tasks: [
      t('Climate by location', 'Per location: min, max and average temperature (avg 2 dp).',
        ['location', 'min_temp', 'max_temp', 'avg_temp'], 'Join readings to devices and group by location.',
        'SELECT d.location, MIN(r.temperature) AS min_temp, MAX(r.temperature) AS max_temp, ROUND(AVG(r.temperature), 2) AS avg_temp\nFROM readings r JOIN devices d ON d.id = r.device_id GROUP BY d.location;'),
      t('Sensor agreement', 'Hangar A has two sensors. For each timestamp on 2024-03-01 where <b>both</b> HX-01 and HX-02 have a non-NULL temperature: ts, hx01, hx02 and diff = hx01 − hx02 (1 dp), in time order.',
        ['ts', 'hx01', 'hx02', 'diff'], 'Join readings to itself on ts, one side filtered to each device.',
        "SELECT a.ts, a.temperature AS hx01, b.temperature AS hx02, ROUND(a.temperature - b.temperature, 1) AS diff\nFROM readings a JOIN devices da ON da.id = a.device_id AND da.name = 'HX-01'\nJOIN readings b ON b.ts = a.ts JOIN devices db ON db.id = b.device_id AND db.name = 'HX-02'\nWHERE date(a.ts) = '2024-03-01' AND a.temperature IS NOT NULL AND b.temperature IS NOT NULL\nORDER BY a.ts;", true),
      t('Out of band', 'Hangar readings (any location starting with <code>Hangar</code>) with temperature above 25 or humidity above 55: device, ts, temperature, humidity.',
        ['device', 'ts', 'temperature', 'humidity'], "<code>location LIKE 'Hangar%'</code> and parentheses around the OR.",
        "SELECT d.name AS device, r.ts, r.temperature, r.humidity\nFROM readings r JOIN devices d ON d.id = r.device_id\nWHERE d.location LIKE 'Hangar%' AND (r.temperature > 25 OR r.humidity > 55);"),
      t('Peak readings', 'For each device, its hottest reading(s): device, ts, temperature (ties included).',
        ['device', 'ts', 'temperature'], 'RANK() OVER (PARTITION BY device_id ORDER BY temperature DESC).',
        'WITH x AS (\n  SELECT r.device_id, r.ts, r.temperature, RANK() OVER (PARTITION BY r.device_id ORDER BY r.temperature DESC) AS rk\n  FROM readings r WHERE r.temperature IS NOT NULL\n)\nSELECT d.name AS device, x.ts, x.temperature FROM x JOIN devices d ON d.id = x.device_id WHERE rk = 1;'),
    ] });

  add({ id: 114, title: 'Fleet Maintenance Planner', level: 'Advanced', minutes: 75, schema: 'aviation', tags: ['dates', 'CTE', 'NOT EXISTS'],
    brief: 'Maintenance planning needs to know which aircraft are old, heavily used, or idle. Use 2024 as the current year.',
    tasks: [
      t('Fleet age', 'registration, model and age (2024 − year_built), oldest first, then registration.',
        ['registration', 'model', 'age'], 'Simple arithmetic.',
        'SELECT registration, model, 2024 - year_built AS age FROM aircraft ORDER BY age DESC, registration;', true),
      t('Hours flown', 'Every aircraft: registration and total scheduled hours of its <b>landed</b> flights (2 dp, 0 if none).',
        ['registration', 'hours'], "Put <code>f.status = 'landed'</code> in the LEFT JOIN's ON clause, not in WHERE.",
        "SELECT a.registration, ROUND(COALESCE(SUM((julianday(f.arrival) - julianday(f.departure)) * 24), 0), 2) AS hours\nFROM aircraft a LEFT JOIN flights f ON f.aircraft_id = a.id AND f.status = 'landed'\nGROUP BY a.id, a.registration;"),
      t('Check due', "registration, age, hours (2 dp) and maintenance = <code>'CHECK DUE'</code> when age ≥ 10 and hours &gt; 20, else <code>'OK'</code>.",
        ['registration', 'age', 'hours', 'maintenance'], 'Combine tasks 1 and 2 in a CTE.',
        "WITH h AS (\n  SELECT a.registration, 2024 - a.year_built AS age, COALESCE(SUM((julianday(f.arrival) - julianday(f.departure)) * 24), 0) AS hours\n  FROM aircraft a LEFT JOIN flights f ON f.aircraft_id = a.id AND f.status = 'landed'\n  GROUP BY a.id, a.registration, a.year_built\n)\nSELECT registration, age, ROUND(hours, 2) AS hours, CASE WHEN age >= 10 AND hours > 20 THEN 'CHECK DUE' ELSE 'OK' END AS maintenance FROM h;"),
      t('Parked aircraft', 'Aircraft that do not appear in the flights table at all: registration and model.',
        ['registration', 'model'], 'NOT EXISTS.',
        'SELECT registration, model FROM aircraft a WHERE NOT EXISTS (SELECT 1 FROM flights f WHERE f.aircraft_id = a.id);'),
    ] });

  add({ id: 115, title: 'Payroll Restructure', level: 'Advanced', minutes: 90, schema: 'company', tags: ['UPDATE', 'CREATE VIEW', 'CREATE TABLE'],
    brief: 'HR is restructuring pay. You\'ll change data and build reusable objects. <b>Each task: write statements, then finish with a SELECT.</b>',
    tasks: [
      t('Engineering raise', 'Give everyone in the Engineering department a 5% raise, rounded to a whole number (UPDATE). Then return name and salary of Engineering staff, highest first.',
        ['name', 'salary'], "<code>UPDATE employees SET salary = ROUND(salary * 1.05) WHERE department_id = (SELECT id FROM departments WHERE name = 'Engineering');</code>",
        "UPDATE employees SET salary = ROUND(salary * 1.05) WHERE department_id = (SELECT id FROM departments WHERE name = 'Engineering');\nSELECT name, salary FROM employees WHERE department_id = (SELECT id FROM departments WHERE name = 'Engineering') ORDER BY salary DESC;", true),
      t('Payroll view', 'Create a view <code>dept_payroll(department, headcount, total_salary)</code> covering departments with staff, then <code>SELECT * FROM dept_payroll</code> ordered by total_salary descending.',
        ['department', 'headcount', 'total_salary'], '<code>CREATE VIEW name AS SELECT ...;</code>',
        'CREATE VIEW dept_payroll AS\n  SELECT d.name AS department, COUNT(e.id) AS headcount, SUM(e.salary) AS total_salary\n  FROM departments d JOIN employees e ON e.department_id = d.id GROUP BY d.id, d.name;\nSELECT * FROM dept_payroll ORDER BY total_salary DESC;', true),
      t('Salary bands', "Create a table <code>bands(band, min_sal, max_sal)</code> with rows ('A', 0, 79999), ('B', 80000, 119999), ('C', 120000, 9999999). Then return each band and how many employees fall in it, ordered by band.",
        ['band', 'employees'], 'Join on a range: <code>e.salary BETWEEN b.min_sal AND b.max_sal</code>.',
        "CREATE TABLE bands (band TEXT, min_sal INTEGER, max_sal INTEGER);\nINSERT INTO bands VALUES ('A', 0, 79999), ('B', 80000, 119999), ('C', 120000, 9999999);\nSELECT b.band, COUNT(e.id) AS employees FROM bands b LEFT JOIN employees e ON e.salary BETWEEN b.min_sal AND b.max_sal GROUP BY b.band ORDER BY b.band;", true),
      t('Pay spread', 'For departments with more than one employee: ratio of highest to lowest salary (2 dp), largest spread first.',
        ['department', 'pay_ratio'], 'MAX(salary) * 1.0 / MIN(salary).',
        'SELECT d.name AS department, ROUND(MAX(e.salary) * 1.0 / MIN(e.salary), 2) AS pay_ratio\nFROM employees e JOIN departments d ON d.id = e.department_id\nGROUP BY d.id, d.name HAVING COUNT(*) > 1 ORDER BY pay_ratio DESC;', true),
    ] });

  add({ id: 116, title: 'Order Fulfilment SLA', level: 'Advanced', minutes: 90, schema: 'shop', tags: ['dates', 'scalar subqueries', 'operations'],
    brief: 'Customer service is drowning in "where is my order?" tickets. Treat <code>2024-06-01</code> as today. Open = status pending or shipped.',
    tasks: [
      t('Ageing open orders', 'Open orders: order_id, customer name, status and age_days (whole days since order_date), oldest first.',
        ['order_id', 'name', 'status', 'age_days'], "CAST(julianday('2024-06-01') − julianday(order_date) AS INTEGER).",
        "SELECT o.id AS order_id, c.name, o.status, CAST(julianday('2024-06-01') - julianday(o.order_date) AS INTEGER) AS age_days\nFROM orders o JOIN customers c ON c.id = o.customer_id\nWHERE o.status IN ('pending', 'shipped') ORDER BY age_days DESC;", true),
      t('Money in flight', 'One row: number of open orders and their total value (2 dp).',
        ['open_orders', 'open_value'], 'COUNT(DISTINCT o.id) because the join to items multiplies rows.',
        "SELECT COUNT(DISTINCT o.id) AS open_orders, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS open_value\nFROM orders o JOIN order_items oi ON oi.order_id = o.id WHERE o.status IN ('pending', 'shipped');"),
      t('Lost revenue', "Value of cancelled orders per month (<code>'YYYY-MM'</code>, 2 dp), in order.",
        ['month', 'lost_revenue'], 'Same as revenue, but status = cancelled.',
        "SELECT strftime('%Y-%m', o.order_date) AS month, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS lost_revenue\nFROM orders o JOIN order_items oi ON oi.order_id = o.id WHERE o.status = 'cancelled' GROUP BY month ORDER BY month;", true),
      t('Who to call first', 'Customers with at least one open order: name, number of open orders and their lifetime <b>delivered</b> spend (2 dp, 0 if none).',
        ['name', 'open_orders', 'delivered_spend'], 'Scalar subqueries in SELECT keep the two measures from multiplying each other.',
        "SELECT c.name,\n  (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id AND o.status IN ('pending', 'shipped')) AS open_orders,\n  ROUND(COALESCE((SELECT SUM(oi.quantity * oi.unit_price) FROM orders o JOIN order_items oi ON oi.order_id = o.id\n                  WHERE o.customer_id = c.id AND o.status = 'delivered'), 0), 2) AS delivered_spend\nFROM customers c\nWHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.status IN ('pending', 'shipped'));"),
    ] });

  add({ id: 117, title: 'Route Network Analysis', level: 'Advanced', minutes: 90, schema: 'aviation', tags: ['graph', 'UNION', 'aggregates'],
    brief: 'Network planning is deciding where to add frequencies. Analyse the route network.',
    tasks: [
      t('City pairs', 'Treat A→B and B→A as the same city pair. For each pair: airport_a (alphabetically first code), airport_b and total flights.',
        ['airport_a', 'airport_b', 'flights'], 'SQLite\'s scalar <code>MIN(x, y)</code> / <code>MAX(x, y)</code> take two arguments.',
        'SELECT MIN(origin, destination) AS airport_a, MAX(origin, destination) AS airport_b, COUNT(*) AS flights FROM flights GROUP BY airport_a, airport_b;'),
      t('Hub connectivity', 'For every airport: number of distinct other airports it is directly connected to (either direction). Sort by connections descending, then code.',
        ['code', 'connections'], 'Build a symmetric link list with UNION, then LEFT JOIN airports to it.',
        'WITH links AS (SELECT origin AS a, destination AS b FROM flights UNION SELECT destination, origin FROM flights)\nSELECT ap.code, COUNT(l.b) AS connections FROM airports ap LEFT JOIN links l ON l.a = ap.code GROUP BY ap.code ORDER BY connections DESC, ap.code;', true),
      t('Route revenue', 'Booking revenue per directional route: origin, destination, revenue. Highest first, then origin, then destination.',
        ['origin', 'destination', 'revenue'], 'Join bookings to flights.',
        'SELECT f.origin, f.destination, SUM(b.price) AS revenue FROM flights f JOIN bookings b ON b.flight_id = f.id GROUP BY f.origin, f.destination ORDER BY revenue DESC, f.origin, f.destination;', true),
      t('Chronic delays', 'Routes with at least 2 flights that have a known delay: origin, destination, average delay (1 dp).',
        ['origin', 'destination', 'avg_delay'], 'HAVING COUNT(delay_minutes) &gt;= 2.',
        'SELECT origin, destination, ROUND(AVG(delay_minutes), 1) AS avg_delay FROM flights WHERE delay_minutes IS NOT NULL GROUP BY origin, destination HAVING COUNT(delay_minutes) >= 2;'),
    ] });

  add({ id: 118, title: 'Cold-Chain Compliance Audit', level: 'Expert', minutes: 100, schema: 'iot', tags: ['LEAD', 'gaps and islands', 'compliance'],
    brief: 'A pharma client audits the cold room. Temperatures must stay between 2 and 8 °C. Prove (or disprove) compliance.',
    tasks: [
      t('Reading log', "All Cold Room readings: device, ts, temperature and status (<code>'BREACH'</code> if above 8, else <code>'OK'</code>), ordered by device then ts.",
        ['device', 'ts', 'temperature', 'status'], 'Filter devices by location.',
        "SELECT d.name AS device, r.ts, r.temperature, CASE WHEN r.temperature > 8 THEN 'BREACH' ELSE 'OK' END AS status\nFROM readings r JOIN devices d ON d.id = r.device_id WHERE d.location = 'Cold Room' ORDER BY d.name, r.ts;", true),
      t('Exposure time', 'For each breach reading: device, ts and minutes until that device\'s next reading (NULL if it is the last one).',
        ['device', 'ts', 'minutes_to_next'], 'LEAD(ts) OVER (PARTITION BY device_id ORDER BY ts), computed BEFORE filtering to breaches.',
        "WITH x AS (\n  SELECT r.device_id, r.ts, r.temperature, LEAD(r.ts) OVER (PARTITION BY r.device_id ORDER BY r.ts) AS next_ts\n  FROM readings r JOIN devices d ON d.id = r.device_id WHERE d.location = 'Cold Room'\n)\nSELECT d.name AS device, x.ts, CAST(ROUND((julianday(x.next_ts) - julianday(x.ts)) * 1440) AS INTEGER) AS minutes_to_next\nFROM x JOIN devices d ON d.id = x.device_id WHERE x.temperature > 8;"),
      t('Breach episodes', 'Group consecutive breach readings (per device, consecutive in time) into episodes: device, episode_start, episode_end, readings. Single-reading episodes count.',
        ['device', 'episode_start', 'episode_end', 'readings'], 'Row number over all readings minus row number over breach readings is constant within an episode.',
        "WITH r AS (\n  SELECT r.device_id, r.ts, r.temperature, ROW_NUMBER() OVER (PARTITION BY r.device_id ORDER BY r.ts) AS rn1\n  FROM readings r JOIN devices d ON d.id = r.device_id WHERE d.location = 'Cold Room'\n), hot AS (\n  SELECT *, rn1 - ROW_NUMBER() OVER (PARTITION BY device_id ORDER BY ts) AS grp FROM r WHERE temperature > 8\n)\nSELECT d.name AS device, MIN(ts) AS episode_start, MAX(ts) AS episode_end, COUNT(*) AS readings\nFROM hot JOIN devices d ON d.id = hot.device_id GROUP BY hot.device_id, grp;"),
      t('Compliance score', 'Per Cold Room device: percentage of readings between 2 and 8 °C inclusive (1 dp).',
        ['device', 'compliance_pct'], 'BETWEEN is inclusive.',
        "SELECT d.name AS device, ROUND(100.0 * SUM(CASE WHEN r.temperature BETWEEN 2 AND 8 THEN 1 ELSE 0 END) / COUNT(*), 1) AS compliance_pct\nFROM readings r JOIN devices d ON d.id = r.device_id WHERE d.location = 'Cold Room' GROUP BY d.id, d.name;"),
    ] });

  add({ id: 119, title: 'Customer Lifetime Value', level: 'Expert', minutes: 120, schema: 'shop', tags: ['CTE', 'cohorts', 'DENSE_RANK'],
    brief: 'The CFO wants to know what a customer is worth. Revenue = non-cancelled orders only.',
    tasks: [
      t('Customer ledger', 'Per customer with revenue: name, first order date, last order date, number of orders and revenue (2 dp).',
        ['name', 'first_order', 'last_order', 'orders', 'revenue'], 'COUNT(DISTINCT o.id) — the items join duplicates orders.',
        "SELECT c.name, MIN(o.order_date) AS first_order, MAX(o.order_date) AS last_order, COUNT(DISTINCT o.id) AS orders,\n       ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id\nWHERE o.status <> 'cancelled' GROUP BY c.id, c.name;"),
      t('Lifespan & AOV', 'Per customer with revenue: name, lifespan_days (last − first order, whole days) and average order value (2 dp).',
        ['name', 'lifespan_days', 'aov'], 'Total each order in a CTE first so AVG is per order, not per item.',
        "WITH ot AS (\n  SELECT o.id, o.customer_id, o.order_date, SUM(oi.quantity * oi.unit_price) AS amt\n  FROM orders o JOIN order_items oi ON oi.order_id = o.id WHERE o.status <> 'cancelled' GROUP BY o.id\n)\nSELECT c.name, CAST(julianday(MAX(ot.order_date)) - julianday(MIN(ot.order_date)) AS INTEGER) AS lifespan_days, ROUND(AVG(ot.amt), 2) AS aov\nFROM customers c JOIN ot ON ot.customer_id = c.id GROUP BY c.id, c.name;"),
      t('Signup cohorts', 'Per signup year: customers signed up, how many became buyers (any revenue) and total revenue (2 dp, 0 if none). In year order.',
        ['signup_year', 'customers', 'buyers', 'total_revenue'], 'LEFT JOIN customers to a per-customer spend CTE.',
        "WITH spend AS (\n  SELECT o.customer_id AS id, SUM(oi.quantity * oi.unit_price) AS total\n  FROM orders o JOIN order_items oi ON oi.order_id = o.id WHERE o.status <> 'cancelled' GROUP BY o.customer_id\n)\nSELECT strftime('%Y', c.signup_date) AS signup_year, COUNT(*) AS customers, COUNT(s.id) AS buyers, ROUND(COALESCE(SUM(s.total), 0), 2) AS total_revenue\nFROM customers c LEFT JOIN spend s ON s.id = c.id GROUP BY signup_year ORDER BY signup_year;", true),
      t('Country leaderboard', 'Rank customers with revenue inside their country (highest = 1, DENSE_RANK): country, name, revenue (2 dp), rank_in_country.',
        ['country', 'name', 'revenue', 'rank_in_country'], 'DENSE_RANK() OVER (PARTITION BY country ORDER BY revenue DESC).',
        "WITH spend AS (\n  SELECT c.country, c.name, SUM(oi.quantity * oi.unit_price) AS total\n  FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id\n  WHERE o.status <> 'cancelled' GROUP BY c.id, c.country, c.name\n)\nSELECT country, name, ROUND(total, 2) AS revenue, DENSE_RANK() OVER (PARTITION BY country ORDER BY total DESC) AS rank_in_country FROM spend;"),
    ] });

  add({ id: 120, title: 'Capstone: Logistics Scorecard', level: 'Expert', minutes: 120, schema: 'logistics', tags: ['LAG', 'window functions', 'scorecard'],
    brief: 'Final capstone. The COO wants one executive scorecard covering volume, cost trends, drivers and capacity.',
    tasks: [
      t('Monthly volume', "Per shipping month (<code>'YYYY-MM'</code>): number of shipments and total cost, in order.",
        ['month', 'shipments', 'total_cost'], "strftime('%Y-%m', shipped_date).",
        "SELECT strftime('%Y-%m', shipped_date) AS month, COUNT(*) AS shipments, SUM(cost) AS total_cost FROM shipments GROUP BY month ORDER BY month;", true),
      t('Cost trend', 'month, total_cost and change_pct vs the previous month (1 dp; NULL for the first month), in order.',
        ['month', 'total_cost', 'change_pct'], 'LAG over the monthly CTE.',
        "WITH m AS (SELECT strftime('%Y-%m', shipped_date) AS month, SUM(cost) AS total_cost FROM shipments GROUP BY month)\nSELECT month, total_cost, ROUND(100.0 * (total_cost - LAG(total_cost) OVER (ORDER BY month)) / LAG(total_cost) OVER (ORDER BY month), 1) AS change_pct\nFROM m ORDER BY month;", true),
      t('Driver scorecard', 'For drivers with delivered shipments: driver, deliveries, avg_days (2 dp), on_time_pct (delivered within 2 days, 1 dp) and rating. Sort by on_time_pct desc, avg_days asc, driver.',
        ['driver', 'deliveries', 'avg_days', 'on_time_pct', 'rating'], 'All from one GROUP BY with CASE inside SUM.',
        "SELECT d.name AS driver, COUNT(*) AS deliveries,\n  ROUND(AVG(julianday(s.delivered_date) - julianday(s.shipped_date)), 2) AS avg_days,\n  ROUND(100.0 * SUM(CASE WHEN julianday(s.delivered_date) - julianday(s.shipped_date) <= 2 THEN 1 ELSE 0 END) / COUNT(*), 1) AS on_time_pct,\n  d.rating\nFROM shipments s JOIN drivers d ON d.id = s.driver_id\nWHERE s.status = 'delivered'\nGROUP BY d.id, d.name, d.rating\nORDER BY on_time_pct DESC, avg_days ASC, driver;", true),
      t('Capacity utilisation', 'Per warehouse: total weight shipped (all statuses), capacity, util_pct = weight ÷ capacity × 100 (2 dp) and util_rank (RANK, highest utilisation = 1).',
        ['warehouse', 'weight', 'capacity', 'util_pct', 'util_rank'], 'Aggregate per warehouse, then RANK over the aggregated value.',
        'SELECT w.name AS warehouse, SUM(s.weight_kg) AS weight, w.capacity,\n  ROUND(100.0 * SUM(s.weight_kg) / w.capacity, 2) AS util_pct,\n  RANK() OVER (ORDER BY SUM(s.weight_kg) * 1.0 / w.capacity DESC) AS util_rank\nFROM warehouses w JOIN shipments s ON s.warehouse_id = w.id\nGROUP BY w.id, w.name, w.capacity;'),
    ] });

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PROJECTS = P;
})(this);
