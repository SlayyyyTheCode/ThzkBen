/*
 * Question bank. Fields:
 *  id, title, difficulty (Easy|Medium|Hard|Extreme), schema (key in SCHEMAS), tags,
 *  prompt (HTML), columns (expected output columns, names are not graded),
 *  hint, solution, ordered (true = row order is graded too).
 */
(function (root) {
  const Q = [];
  const add = (o) => Q.push(Object.assign({ ordered: false, tags: [] }, o));

  /* ============================ EASY (1-35) ============================ */
  add({ id: 1, title: 'Hello, SELECT', difficulty: 'Easy', schema: 'company', tags: ['SELECT'],
    prompt: 'Return <b>every column and every row</b> from the <code>departments</code> table.',
    columns: ['id', 'name', 'location'],
    hint: '<code>*</code> means "all columns".',
    solution: 'SELECT * FROM departments;' });

  add({ id: 2, title: 'Pick Your Columns', difficulty: 'Easy', schema: 'company', tags: ['SELECT'],
    prompt: 'List the <code>name</code> and <code>salary</code> of every employee.',
    columns: ['name', 'salary'],
    hint: 'Separate column names with commas after SELECT.',
    solution: 'SELECT name, salary FROM employees;' });

  add({ id: 3, title: 'Six-Figure Club', difficulty: 'Easy', schema: 'company', tags: ['WHERE'],
    prompt: 'Find employees whose salary is <b>greater than 100,000</b>. Return their name and salary.',
    columns: ['name', 'salary'],
    hint: 'Filter rows with <code>WHERE salary &gt; ...</code>',
    solution: 'SELECT name, salary FROM employees WHERE salary > 100000;' });

  add({ id: 4, title: 'Unique Cities', difficulty: 'Easy', schema: 'shop', tags: ['DISTINCT'],
    prompt: 'Return each city that appears in the <code>customers</code> table <b>once</b> (no duplicates).',
    columns: ['city'],
    hint: '<code>SELECT DISTINCT ...</code> removes duplicate rows.',
    solution: 'SELECT DISTINCT city FROM customers;' });

  add({ id: 5, title: 'Gadget Aisle', difficulty: 'Easy', schema: 'shop', tags: ['WHERE'],
    prompt: "List the name and price of every product in the <code>'Electronics'</code> category.",
    columns: ['name', 'price'],
    hint: "Text values go inside single quotes: <code>category = 'Electronics'</code>.",
    solution: "SELECT name, price FROM products WHERE category = 'Electronics';" });

  add({ id: 6, title: 'Sold Out', difficulty: 'Easy', schema: 'shop', tags: ['WHERE'],
    prompt: 'Which products are out of stock (stock is 0)? Return the product name.',
    columns: ['name'],
    hint: '<code>WHERE stock = 0</code>',
    solution: 'SELECT name FROM products WHERE stock = 0;' });

  add({ id: 7, title: 'Recent Hires', difficulty: 'Easy', schema: 'company', tags: ['WHERE', 'ORDER BY', 'dates'],
    prompt: 'List employees hired on or after <b>2020-01-01</b>. Return name and hire_date, sorted from the <b>earliest</b> hire date to the latest.',
    columns: ['name', 'hire_date'], ordered: true,
    hint: "Dates are stored as text in YYYY-MM-DD format, so you can compare them like strings: <code>hire_date &gt;= '2020-01-01'</code>. Sort with <code>ORDER BY</code>.",
    solution: "SELECT name, hire_date FROM employees WHERE hire_date >= '2020-01-01' ORDER BY hire_date;" });

  add({ id: 8, title: 'Top 5 Price Tags', difficulty: 'Easy', schema: 'shop', tags: ['ORDER BY', 'LIMIT'],
    prompt: 'Return the 5 most expensive products (name, price), most expensive first.',
    columns: ['name', 'price'], ordered: true,
    hint: '<code>ORDER BY price DESC</code> then <code>LIMIT 5</code>.',
    solution: 'SELECT name, price FROM products ORDER BY price DESC LIMIT 5;' });

  add({ id: 9, title: 'Missing Emails', difficulty: 'Easy', schema: 'shop', tags: ['NULL'],
    prompt: 'Find customers who have <b>no email</b> on file. Return their name.',
    columns: ['name'],
    hint: 'NULL is not a value, so <code>= NULL</code> never matches. Use <code>IS NULL</code>.',
    solution: 'SELECT name FROM customers WHERE email IS NULL;' });

  add({ id: 10, title: 'Headcount', difficulty: 'Easy', schema: 'company', tags: ['COUNT'],
    prompt: 'How many employees are there in total? Return one column named <code>total</code>.',
    columns: ['total'],
    hint: '<code>COUNT(*)</code> counts rows. Rename a column with <code>AS</code>.',
    solution: 'SELECT COUNT(*) AS total FROM employees;' });

  add({ id: 11, title: 'Average Price', difficulty: 'Easy', schema: 'shop', tags: ['AVG', 'ROUND'],
    prompt: 'What is the average product price? Round to <b>2 decimal places</b>.',
    columns: ['avg_price'],
    hint: '<code>ROUND(AVG(price), 2)</code>',
    solution: 'SELECT ROUND(AVG(price), 2) AS avg_price FROM products;' });

  add({ id: 12, title: 'Salary Range', difficulty: 'Easy', schema: 'company', tags: ['MIN', 'MAX'],
    prompt: 'Return the highest and the lowest salary in the company, in that order.',
    columns: ['max_salary', 'min_salary'],
    hint: '<code>MAX()</code> and <code>MIN()</code> are aggregate functions.',
    solution: 'SELECT MAX(salary) AS max_salary, MIN(salary) AS min_salary FROM employees;' });

  add({ id: 13, title: 'Desk Hunt', difficulty: 'Easy', schema: 'shop', tags: ['LIKE'],
    prompt: "Find products whose name contains the word <code>Desk</code> anywhere. Return name and price.",
    columns: ['name', 'price'],
    hint: "<code>LIKE '%Desk%'</code> — <code>%</code> matches any number of characters.",
    solution: "SELECT name, price FROM products WHERE name LIKE '%Desk%';" });

  add({ id: 14, title: 'Mid-Range Products', difficulty: 'Easy', schema: 'shop', tags: ['BETWEEN'],
    prompt: 'List products priced between 20 and 100 (inclusive). Return name and price.',
    columns: ['name', 'price'],
    hint: '<code>price BETWEEN 20 AND 100</code> includes both ends.',
    solution: 'SELECT name, price FROM products WHERE price BETWEEN 20 AND 100;' });

  add({ id: 15, title: 'Anglosphere Customers', difficulty: 'Easy', schema: 'shop', tags: ['IN'],
    prompt: "List customers from the <code>'UK'</code> or the <code>'USA'</code>. Return name and country.",
    columns: ['name', 'country'],
    hint: "<code>country IN ('UK', 'USA')</code> is shorter than chaining ORs.",
    solution: "SELECT name, country FROM customers WHERE country IN ('UK', 'USA');" });

  add({ id: 16, title: 'Cancelled Flights', difficulty: 'Easy', schema: 'aviation', tags: ['WHERE'],
    prompt: "Show the flight_no, origin and destination of every flight whose status is <code>'cancelled'</code>.",
    columns: ['flight_no', 'origin', 'destination'],
    hint: "<code>WHERE status = 'cancelled'</code>",
    solution: "SELECT flight_no, origin, destination FROM flights WHERE status = 'cancelled';" });

  add({ id: 17, title: 'Products per Category', difficulty: 'Easy', schema: 'shop', tags: ['GROUP BY', 'COUNT'],
    prompt: 'How many products are in each category? Return category and product_count.',
    columns: ['category', 'product_count'],
    hint: '<code>GROUP BY category</code> makes one group per category, then <code>COUNT(*)</code> counts each group.',
    solution: 'SELECT category, COUNT(*) AS product_count FROM products GROUP BY category;' });

  add({ id: 18, title: 'Payroll by Department', difficulty: 'Easy', schema: 'company', tags: ['GROUP BY', 'SUM', 'NULL'],
    prompt: 'For each department_id, return the total salary paid. <b>Exclude</b> employees who have no department.',
    columns: ['department_id', 'total_salary'],
    hint: 'Filter out NULL department_id with WHERE before grouping.',
    solution: 'SELECT department_id, SUM(salary) AS total_salary FROM employees WHERE department_id IS NOT NULL GROUP BY department_id;' });

  add({ id: 19, title: 'Order Status Breakdown', difficulty: 'Easy', schema: 'shop', tags: ['GROUP BY'],
    prompt: 'Count how many orders there are for each status.',
    columns: ['status', 'order_count'],
    hint: 'Group by the status column.',
    solution: 'SELECT status, COUNT(*) AS order_count FROM orders GROUP BY status;' });

  add({ id: 20, title: 'Inventory Value', difficulty: 'Easy', schema: 'shop', tags: ['arithmetic', 'aliases'],
    prompt: 'For every product, return its name and its <code>inventory_value</code> = price × stock.',
    columns: ['name', 'inventory_value'],
    hint: 'You can do math directly in SELECT: <code>price * stock AS inventory_value</code>.',
    solution: 'SELECT name, price * stock AS inventory_value FROM products;' });

  add({ id: 21, title: 'Premium Categories', difficulty: 'Easy', schema: 'shop', tags: ['GROUP BY', 'HAVING'],
    prompt: 'Find categories whose <b>average price is above 100</b>. Return category and avg_price rounded to 2 decimals.',
    columns: ['category', 'avg_price'],
    hint: 'WHERE filters rows <i>before</i> grouping; <code>HAVING</code> filters groups <i>after</i> grouping.',
    solution: 'SELECT category, ROUND(AVG(price), 2) AS avg_price FROM products GROUP BY category HAVING AVG(price) > 100;' });

  add({ id: 22, title: 'Your First JOIN', difficulty: 'Easy', schema: 'company', tags: ['INNER JOIN'],
    prompt: 'List each employee\'s name next to the <b>name of their department</b>. Employees with no department should not appear.',
    columns: ['employee', 'department'],
    hint: '<code>FROM employees e JOIN departments d ON e.department_id = d.id</code>',
    solution: 'SELECT e.name AS employee, d.name AS department FROM employees e JOIN departments d ON e.department_id = d.id;' });

  add({ id: 23, title: 'Where Are We Going?', difficulty: 'Easy', schema: 'aviation', tags: ['INNER JOIN'],
    prompt: 'For every flight, return the flight_no, its departure time and the <b>city</b> of its destination airport.',
    columns: ['flight_no', 'departure', 'destination_city'],
    hint: 'Join flights to airports on <code>flights.destination = airports.code</code>.',
    solution: 'SELECT f.flight_no, f.departure, a.city AS destination_city FROM flights f JOIN airports a ON f.destination = a.code;' });

  add({ id: 24, title: 'Multi-Key Sort', difficulty: 'Easy', schema: 'company', tags: ['ORDER BY'],
    prompt: 'List name, department_id and salary of all employees, sorted by department_id ascending and then by salary <b>descending</b> within each department.',
    columns: ['name', 'department_id', 'salary'], ordered: true,
    hint: '<code>ORDER BY department_id ASC, salary DESC</code>. (In SQLite, NULLs sort first when ascending.)',
    solution: 'SELECT name, department_id, salary FROM employees ORDER BY department_id ASC, salary DESC;' });

  add({ id: 25, title: 'Page Two', difficulty: 'Easy', schema: 'shop', tags: ['LIMIT', 'OFFSET'],
    prompt: 'A product listing shows 5 items per page, sorted by price from cheapest. Return page <b>2</b> (items 6–10): name and price.',
    columns: ['name', 'price'], ordered: true,
    hint: '<code>LIMIT 5 OFFSET 5</code> skips the first 5 rows.',
    solution: 'SELECT name, price FROM products ORDER BY price ASC LIMIT 5 OFFSET 5;' });

  add({ id: 26, title: 'Shouting Names', difficulty: 'Easy', schema: 'shop', tags: ['string functions'],
    prompt: 'For every customer, return their name in UPPERCASE and the number of characters in their name.',
    columns: ['upper_name', 'name_length'],
    hint: '<code>UPPER()</code> and <code>LENGTH()</code>.',
    solution: 'SELECT UPPER(name) AS upper_name, LENGTH(name) AS name_length FROM customers;' });

  add({ id: 27, title: 'Legacy Sensors', difficulty: 'Easy', schema: 'iot', tags: ['WHERE', 'dates'],
    prompt: 'Which devices were installed <b>before 2024</b>? Return name and location.',
    columns: ['name', 'location'],
    hint: "<code>installed_on &lt; '2024-01-01'</code>",
    solution: "SELECT name, location FROM devices WHERE installed_on < '2024-01-01';" });

  add({ id: 28, title: 'Fill the Blanks', difficulty: 'Easy', schema: 'shop', tags: ['COALESCE', 'NULL'],
    prompt: "Return every customer's name and email, but show <code>'no-email'</code> where the email is missing.",
    columns: ['name', 'email'],
    hint: '<code>COALESCE(a, b)</code> returns the first value that is not NULL.',
    solution: "SELECT name, COALESCE(email, 'no-email') AS email FROM customers;" });

  add({ id: 29, title: 'Price Bands', difficulty: 'Easy', schema: 'shop', tags: ['CASE'],
    prompt: "Label each product: <code>'Budget'</code> if price &lt; 50, <code>'Mid'</code> if price &lt; 300, otherwise <code>'Premium'</code>. Return name and price_band.",
    columns: ['name', 'price_band'],
    hint: "<code>CASE WHEN price &lt; 50 THEN 'Budget' WHEN ... ELSE ... END</code> — conditions are checked top to bottom.",
    solution: "SELECT name, CASE WHEN price < 50 THEN 'Budget' WHEN price < 300 THEN 'Mid' ELSE 'Premium' END AS price_band FROM products;" });

  add({ id: 30, title: 'Heavy Deliveries', difficulty: 'Easy', schema: 'logistics', tags: ['WHERE', 'AND'],
    prompt: "List shipments heavier than 200 kg that have status <code>'delivered'</code>. Return id, destination_city and weight_kg.",
    columns: ['id', 'destination_city', 'weight_kg'],
    hint: 'Combine conditions with <code>AND</code>.',
    solution: "SELECT id, destination_city, weight_kg FROM shipments WHERE weight_kg > 200 AND status = 'delivered';" });

  add({ id: 31, title: 'Active Buyers', difficulty: 'Easy', schema: 'shop', tags: ['COUNT DISTINCT'],
    prompt: 'How many <b>different</b> customers have placed at least one order (any status)?',
    columns: ['buyers'],
    hint: '<code>COUNT(DISTINCT customer_id)</code>',
    solution: 'SELECT COUNT(DISTINCT customer_id) AS buyers FROM orders;' });

  add({ id: 32, title: 'Hiring by Year', difficulty: 'Easy', schema: 'company', tags: ['dates', 'GROUP BY'],
    prompt: 'Count how many employees were hired each year. Return hire_year (e.g. <code>2019</code>) and hires, sorted by year.',
    columns: ['hire_year', 'hires'], ordered: true,
    hint: "<code>strftime('%Y', hire_date)</code> extracts the year as text.",
    solution: "SELECT strftime('%Y', hire_date) AS hire_year, COUNT(*) AS hires FROM employees GROUP BY hire_year ORDER BY hire_year;" });

  add({ id: 33, title: 'Revenue by Cabin', difficulty: 'Easy', schema: 'aviation', tags: ['GROUP BY', 'SUM'],
    prompt: 'Total booking revenue per seat_class.',
    columns: ['seat_class', 'revenue'],
    hint: '<code>SUM(price)</code> grouped by seat_class.',
    solution: 'SELECT seat_class, SUM(price) AS revenue FROM bookings GROUP BY seat_class;' });

  add({ id: 34, title: 'Unrated Drivers', difficulty: 'Easy', schema: 'logistics', tags: ['NULL'],
    prompt: 'Which drivers do not have a rating yet? Return their name and hire_date.',
    columns: ['name', 'hire_date'],
    hint: '<code>rating IS NULL</code>',
    solution: 'SELECT name, hire_date FROM drivers WHERE rating IS NULL;' });

  add({ id: 35, title: 'Last Order Date', difficulty: 'Easy', schema: 'shop', tags: ['GROUP BY', 'MAX'],
    prompt: 'For each customer_id in <code>orders</code>, return the date of their most recent order.',
    columns: ['customer_id', 'last_order_date'],
    hint: 'MAX works on text dates too.',
    solution: 'SELECT customer_id, MAX(order_date) AS last_order_date FROM orders GROUP BY customer_id;' });

  /* ============================ MEDIUM (36-70) ============================ */
  add({ id: 36, title: 'Empty Departments', difficulty: 'Medium', schema: 'company', tags: ['LEFT JOIN', 'NULL'],
    prompt: 'Find departments that have <b>no employees</b>. Return the department name.',
    columns: ['name'],
    hint: 'A LEFT JOIN keeps every department; where no employee matched, the employee columns are NULL.',
    solution: 'SELECT d.name FROM departments d LEFT JOIN employees e ON e.department_id = d.id WHERE e.id IS NULL;' });

  add({ id: 37, title: 'Window Shoppers', difficulty: 'Medium', schema: 'shop', tags: ['LEFT JOIN', 'NOT EXISTS'],
    prompt: 'Find customers who have <b>never placed an order</b>. Return their name.',
    columns: ['name'],
    hint: 'LEFT JOIN orders and keep rows where the order is NULL — or use <code>NOT EXISTS</code>.',
    solution: 'SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;' });

  add({ id: 38, title: 'Headcount Including Zero', difficulty: 'Medium', schema: 'company', tags: ['LEFT JOIN', 'COUNT'],
    prompt: 'Return every department name with its number of employees. Departments with no employees must show <b>0</b>.',
    columns: ['department', 'employee_count'],
    hint: '<code>COUNT(*)</code> counts the NULL row a LEFT JOIN produces; <code>COUNT(e.id)</code> skips NULLs.',
    solution: 'SELECT d.name AS department, COUNT(e.id) AS employee_count FROM departments d LEFT JOIN employees e ON e.department_id = d.id GROUP BY d.id, d.name;' });

  add({ id: 39, title: 'Who\'s the Boss?', difficulty: 'Medium', schema: 'company', tags: ['SELF JOIN', 'LEFT JOIN'],
    prompt: 'List every employee with the name of their manager. Employees without a manager should still appear, with NULL as the manager.',
    columns: ['employee', 'manager'],
    hint: 'Join the employees table to itself: <code>employees e LEFT JOIN employees m ON e.manager_id = m.id</code>.',
    solution: 'SELECT e.name AS employee, m.name AS manager FROM employees e LEFT JOIN employees m ON e.manager_id = m.id;' });

  add({ id: 40, title: 'Out-Earning the Boss', difficulty: 'Medium', schema: 'company', tags: ['SELF JOIN'],
    prompt: 'Find employees who earn <b>more than their own manager</b>. Return the employee name, their salary, and the manager\'s salary.',
    columns: ['name', 'salary', 'manager_salary'],
    hint: 'Self join, then compare <code>e.salary &gt; m.salary</code>.',
    solution: 'SELECT e.name, e.salary, m.salary AS manager_salary FROM employees e JOIN employees m ON e.manager_id = m.id WHERE e.salary > m.salary;' });

  add({ id: 41, title: 'Order Totals', difficulty: 'Medium', schema: 'shop', tags: ['GROUP BY', 'SUM', 'arithmetic'],
    prompt: 'For each order_id, compute the order total (quantity × unit_price summed over all its items), rounded to 2 decimals.',
    columns: ['order_id', 'total'],
    hint: '<code>SUM(quantity * unit_price)</code> grouped by order_id.',
    solution: 'SELECT order_id, ROUND(SUM(quantity * unit_price), 2) AS total FROM order_items GROUP BY order_id;' });

  add({ id: 42, title: 'Top Spenders', difficulty: 'Medium', schema: 'shop', tags: ['JOIN', 'GROUP BY', 'LIMIT'],
    prompt: "Return the top 3 customers by total spend on <b>delivered</b> orders only. Return name and total_spent (2 decimals), highest first.",
    columns: ['name', 'total_spent'], ordered: true,
    hint: 'Join customers → orders → order_items, filter status, group by customer.',
    solution: "SELECT c.name, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS total_spent\nFROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id\nWHERE o.status = 'delivered'\nGROUP BY c.id, c.name\nORDER BY total_spent DESC\nLIMIT 3;" });

  add({ id: 43, title: 'Monthly Revenue 2023', difficulty: 'Medium', schema: 'shop', tags: ['dates', 'GROUP BY', 'JOIN'],
    prompt: "Delivered-order revenue per month in 2023. Return month as <code>'YYYY-MM'</code> and revenue (2 decimals), in month order.",
    columns: ['month', 'revenue'], ordered: true,
    hint: "<code>strftime('%Y-%m', order_date)</code> gives 'YYYY-MM'.",
    solution: "SELECT strftime('%Y-%m', o.order_date) AS month, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue\nFROM orders o JOIN order_items oi ON oi.order_id = o.id\nWHERE o.status = 'delivered' AND o.order_date BETWEEN '2023-01-01' AND '2023-12-31'\nGROUP BY month ORDER BY month;" });

  add({ id: 44, title: 'Dead Stock', difficulty: 'Medium', schema: 'shop', tags: ['NOT IN', 'subquery'],
    prompt: 'Which products have <b>never</b> appeared in any order? Return name.',
    columns: ['name'],
    hint: '<code>WHERE id NOT IN (SELECT product_id FROM order_items)</code>',
    solution: 'SELECT name FROM products WHERE id NOT IN (SELECT product_id FROM order_items);' });

  add({ id: 45, title: 'Above Average', difficulty: 'Medium', schema: 'company', tags: ['subquery'],
    prompt: 'List employees whose salary is above the company-wide average salary. Return name and salary.',
    columns: ['name', 'salary'],
    hint: 'A subquery can return a single value: <code>WHERE salary &gt; (SELECT AVG(salary) FROM employees)</code>.',
    solution: 'SELECT name, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees);' });

  add({ id: 46, title: 'Second Highest Salary', difficulty: 'Medium', schema: 'company', tags: ['subquery', 'classic'],
    prompt: 'Return the <b>second highest distinct</b> salary in the company as a single value.',
    columns: ['second_highest'],
    hint: 'The biggest salary that is smaller than the maximum.',
    solution: 'SELECT MAX(salary) AS second_highest FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);' });

  add({ id: 47, title: 'Duplicate Emails', difficulty: 'Medium', schema: 'shop', tags: ['GROUP BY', 'HAVING', 'classic'],
    prompt: 'Find email addresses used by <b>more than one</b> customer.',
    columns: ['email'],
    hint: 'Group by email, keep groups with <code>COUNT(*) &gt; 1</code>.',
    solution: 'SELECT email FROM customers WHERE email IS NOT NULL GROUP BY email HAVING COUNT(*) > 1;' });

  add({ id: 48, title: 'Well-Paid Departments', difficulty: 'Medium', schema: 'company', tags: ['JOIN', 'HAVING'],
    prompt: 'Return the department name and average salary (rounded to 0 decimals) for departments whose average salary exceeds 100,000.',
    columns: ['department', 'avg_salary'],
    hint: 'Join, group by department, filter with HAVING.',
    solution: 'SELECT d.name AS department, ROUND(AVG(e.salary), 0) AS avg_salary FROM employees e JOIN departments d ON e.department_id = d.id GROUP BY d.id, d.name HAVING AVG(e.salary) > 100000;' });

  add({ id: 49, title: 'Busy Routes', difficulty: 'Medium', schema: 'aviation', tags: ['GROUP BY', 'HAVING'],
    prompt: 'Count flights per (origin, destination) pair and return only routes with <b>at least 2</b> flights.',
    columns: ['origin', 'destination', 'flights'],
    hint: 'You can GROUP BY more than one column.',
    solution: 'SELECT origin, destination, COUNT(*) AS flights FROM flights GROUP BY origin, destination HAVING COUNT(*) >= 2;' });

  add({ id: 50, title: 'Delay by Model', difficulty: 'Medium', schema: 'aviation', tags: ['JOIN', 'AVG', 'NULL'],
    prompt: 'Average delay in minutes per aircraft <code>model</code>, considering only flights where delay_minutes is known. Round to 1 decimal.',
    columns: ['model', 'avg_delay'],
    hint: 'AVG already ignores NULLs, but only models with at least one known delay should appear.',
    solution: 'SELECT a.model, ROUND(AVG(f.delay_minutes), 1) AS avg_delay FROM flights f JOIN aircraft a ON f.aircraft_id = a.id WHERE f.delay_minutes IS NOT NULL GROUP BY a.model;' });

  add({ id: 51, title: 'Frequent Flyers', difficulty: 'Medium', schema: 'aviation', tags: ['GROUP BY', 'HAVING'],
    prompt: 'Which passengers have <b>more than 2</b> bookings? Return passenger_name and trips.',
    columns: ['passenger_name', 'trips'],
    hint: 'Group by passenger_name, HAVING COUNT(*) &gt; 2.',
    solution: 'SELECT passenger_name, COUNT(*) AS trips FROM bookings GROUP BY passenger_name HAVING COUNT(*) > 2;' });

  add({ id: 52, title: 'Block Time', difficulty: 'Medium', schema: 'aviation', tags: ['dates', 'julianday'],
    prompt: "For each <b>landed</b> flight, return flight_no, departure and the scheduled duration in whole minutes.",
    columns: ['flight_no', 'departure', 'duration_minutes'],
    hint: '<code>julianday(b) - julianday(a)</code> returns days as a decimal. Multiply by 24*60 and wrap in <code>CAST(ROUND(...) AS INTEGER)</code>.',
    solution: "SELECT flight_no, departure, CAST(ROUND((julianday(arrival) - julianday(departure)) * 24 * 60) AS INTEGER) AS duration_minutes FROM flights WHERE status = 'landed';" });

  add({ id: 53, title: 'Project Staffing', difficulty: 'Medium', schema: 'company', tags: ['LEFT JOIN', 'COALESCE'],
    prompt: 'For every project return its name, the number of members and total hours logged. Projects with no members show 0 for both.',
    columns: ['project', 'members', 'total_hours'],
    hint: 'SUM over no rows is NULL — wrap it in COALESCE(..., 0).',
    solution: 'SELECT p.name AS project, COUNT(ep.employee_id) AS members, COALESCE(SUM(ep.hours), 0) AS total_hours FROM projects p LEFT JOIN employee_projects ep ON ep.project_id = p.id GROUP BY p.id, p.name;' });

  add({ id: 54, title: 'On the Bench', difficulty: 'Medium', schema: 'company', tags: ['NOT EXISTS'],
    prompt: 'Find employees who are not assigned to <b>any</b> project. Return name.',
    columns: ['name'],
    hint: '<code>WHERE NOT EXISTS (SELECT 1 FROM employee_projects ep WHERE ep.employee_id = e.id)</code>',
    solution: 'SELECT e.name FROM employees e WHERE NOT EXISTS (SELECT 1 FROM employee_projects ep WHERE ep.employee_id = e.id);' });

  add({ id: 55, title: 'Delivery Speed', difficulty: 'Medium', schema: 'logistics', tags: ['dates', 'JOIN', 'AVG'],
    prompt: 'For each warehouse name, the average number of days between shipped_date and delivered_date for delivered shipments, rounded to 2 decimals.',
    columns: ['warehouse', 'avg_days'],
    hint: 'Days between two dates: <code>julianday(delivered_date) - julianday(shipped_date)</code>.',
    solution: "SELECT w.name AS warehouse, ROUND(AVG(julianday(s.delivered_date) - julianday(s.shipped_date)), 2) AS avg_days FROM shipments s JOIN warehouses w ON s.warehouse_id = w.id WHERE s.status = 'delivered' GROUP BY w.id, w.name;" });

  add({ id: 56, title: 'Daily Temperature', difficulty: 'Medium', schema: 'iot', tags: ['dates', 'JOIN', 'GROUP BY'],
    prompt: 'For each device name and calendar day, the average temperature (NULL readings ignored), rounded to 2 decimals.',
    columns: ['device', 'day', 'avg_temp'],
    hint: '<code>date(ts)</code> strips the time part.',
    solution: 'SELECT d.name AS device, date(r.ts) AS day, ROUND(AVG(r.temperature), 2) AS avg_temp FROM readings r JOIN devices d ON r.device_id = d.id GROUP BY d.name, day;' });

  add({ id: 57, title: 'Rank Within Category', difficulty: 'Medium', schema: 'shop', tags: ['window functions', 'ROW_NUMBER'],
    prompt: 'For each product return category, name, price and its position (1 = most expensive) within its category.',
    columns: ['category', 'name', 'price', 'pos'],
    hint: '<code>ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC)</code> — your first window function.',
    solution: 'SELECT category, name, price, ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS pos FROM products;' });

  add({ id: 58, title: 'Dense Salary Rank', difficulty: 'Medium', schema: 'company', tags: ['window functions', 'DENSE_RANK'],
    prompt: 'Rank all employees by salary (highest = 1). Equal salaries share a rank and the next rank is <b>not skipped</b>. Return name, salary, salary_rank.',
    columns: ['name', 'salary', 'salary_rank'],
    hint: 'RANK() leaves gaps after ties (1,2,2,4); DENSE_RANK() does not (1,2,2,3).',
    solution: 'SELECT name, salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS salary_rank FROM employees;' });

  add({ id: 59, title: 'Loyal Across Years', difficulty: 'Medium', schema: 'shop', tags: ['INTERSECT', 'HAVING'],
    prompt: 'Find customers who placed orders in <b>both</b> 2023 and 2024 (any status). Return name.',
    columns: ['name'],
    hint: "Group by customer and count distinct years: <code>COUNT(DISTINCT strftime('%Y', order_date)) = 2</code>. INTERSECT also works.",
    solution: "SELECT c.name FROM customers c JOIN orders o ON o.customer_id = c.id\nWHERE strftime('%Y', o.order_date) IN ('2023', '2024')\nGROUP BY c.id, c.name\nHAVING COUNT(DISTINCT strftime('%Y', o.order_date)) = 2;" });

  add({ id: 60, title: 'All the Cities', difficulty: 'Medium', schema: 'logistics', tags: ['UNION'],
    prompt: 'Return a single de-duplicated list of every city that appears as a warehouse city <b>or</b> a shipment destination_city.',
    columns: ['city'],
    hint: '<code>UNION</code> removes duplicates; <code>UNION ALL</code> keeps them.',
    solution: 'SELECT city FROM warehouses UNION SELECT destination_city FROM shipments;' });

  add({ id: 61, title: 'Best Sellers', difficulty: 'Medium', schema: 'shop', tags: ['JOIN', 'GROUP BY', 'ORDER BY'],
    prompt: 'Total units sold per product, excluding <b>cancelled</b> orders. Return name and units_sold, ordered by units_sold descending, then name ascending.',
    columns: ['name', 'units_sold'], ordered: true,
    hint: 'Join products → order_items → orders and filter <code>status &lt;&gt; \'cancelled\'</code>.',
    solution: "SELECT p.name, SUM(oi.quantity) AS units_sold FROM products p JOIN order_items oi ON oi.product_id = p.id JOIN orders o ON o.id = oi.order_id WHERE o.status <> 'cancelled' GROUP BY p.id, p.name ORDER BY units_sold DESC, p.name ASC;" });

  add({ id: 62, title: 'Customer Snapshot', difficulty: 'Medium', schema: 'shop', tags: ['JOIN', 'GROUP BY'],
    prompt: 'For every customer who has ordered, return name, their first order date and their number of orders.',
    columns: ['name', 'first_order', 'orders'],
    hint: 'MIN(order_date) and COUNT(o.id).',
    solution: 'SELECT c.name, MIN(o.order_date) AS first_order, COUNT(o.id) AS orders FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name;' });

  add({ id: 63, title: 'Pivot the Status', difficulty: 'Medium', schema: 'shop', tags: ['CASE', 'pivot'],
    prompt: 'For each order year, count delivered orders and cancelled orders in two separate columns.',
    columns: ['order_year', 'delivered', 'cancelled'],
    hint: "<code>SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END)</code> — conditional aggregation.",
    solution: "SELECT strftime('%Y', order_date) AS order_year,\n  SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,\n  SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled\nFROM orders GROUP BY order_year;" });

  add({ id: 64, title: 'Driver Workload', difficulty: 'Medium', schema: 'logistics', tags: ['LEFT JOIN', 'COALESCE'],
    prompt: 'For every driver return name, number of shipments and total weight carried (0 if none).',
    columns: ['name', 'shipments', 'total_weight'],
    hint: 'LEFT JOIN so drivers with no shipments still appear.',
    solution: 'SELECT d.name, COUNT(s.id) AS shipments, COALESCE(SUM(s.weight_kg), 0) AS total_weight FROM drivers d LEFT JOIN shipments s ON s.driver_id = d.id GROUP BY d.id, d.name;' });

  add({ id: 65, title: 'Daily Active Users', difficulty: 'Medium', schema: 'app', tags: ['COUNT DISTINCT', 'GROUP BY'],
    prompt: 'For every login_date, count the number of <b>distinct</b> users who logged in. Sort by date.',
    columns: ['login_date', 'dau'], ordered: true,
    hint: 'A user can log in twice on one day — count them once.',
    solution: 'SELECT login_date, COUNT(DISTINCT user_id) AS dau FROM logins GROUP BY login_date ORDER BY login_date;' });

  add({ id: 66, title: 'Ghost Accounts', difficulty: 'Medium', schema: 'app', tags: ['NOT EXISTS'],
    prompt: 'Which users signed up but <b>never</b> logged in? Return username.',
    columns: ['username'],
    hint: 'Anti-join: LEFT JOIN + IS NULL, or NOT EXISTS.',
    solution: 'SELECT u.username FROM users u WHERE NOT EXISTS (SELECT 1 FROM logins l WHERE l.user_id = u.id);' });

  add({ id: 67, title: 'Top Earner per Department', difficulty: 'Medium', schema: 'company', tags: ['correlated subquery'],
    prompt: 'For each department return department name, the name and salary of its highest-paid employee.',
    columns: ['department', 'name', 'salary'],
    hint: 'Correlated subquery: <code>WHERE e.salary = (SELECT MAX(salary) FROM employees x WHERE x.department_id = e.department_id)</code>.',
    solution: 'SELECT d.name AS department, e.name, e.salary FROM employees e JOIN departments d ON d.id = e.department_id WHERE e.salary = (SELECT MAX(x.salary) FROM employees x WHERE x.department_id = e.department_id);' });

  add({ id: 68, title: 'Cancellation Rate', difficulty: 'Medium', schema: 'shop', tags: ['CASE', 'arithmetic'],
    prompt: 'What percentage of all orders were cancelled? Return a single number rounded to 2 decimals (e.g. 12.50).',
    columns: ['cancel_rate'],
    hint: 'Integer ÷ integer truncates in SQLite. Multiply by <code>100.0</code> first to force decimal division.',
    solution: "SELECT ROUND(100.0 * SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) / COUNT(*), 2) AS cancel_rate FROM orders;" });

  add({ id: 69, title: 'Airport Movements', difficulty: 'Medium', schema: 'aviation', tags: ['UNION ALL', 'LEFT JOIN'],
    prompt: 'For every airport code, count movements = departures + arrivals across all flights. Airports with no flights show 0.',
    columns: ['code', 'movements'],
    hint: 'Stack origins and destinations with UNION ALL in a subquery, then LEFT JOIN airports to it.',
    solution: 'SELECT a.code, COUNT(m.code) AS movements\nFROM airports a\nLEFT JOIN (SELECT origin AS code FROM flights UNION ALL SELECT destination FROM flights) m ON m.code = a.code\nGROUP BY a.code;' });

  add({ id: 70, title: 'Low Battery Watch', difficulty: 'Medium', schema: 'iot', tags: ['correlated subquery'],
    prompt: 'For each device, look at its <b>most recent</b> reading. Return device name and battery for devices where that latest battery is below 50.',
    columns: ['name', 'battery'],
    hint: 'Match each reading to <code>(SELECT MAX(ts) FROM readings x WHERE x.device_id = r.device_id)</code>.',
    solution: 'SELECT d.name, r.battery FROM readings r JOIN devices d ON d.id = r.device_id WHERE r.ts = (SELECT MAX(x.ts) FROM readings x WHERE x.device_id = r.device_id) AND r.battery < 50;' });

  /* ============================ HARD (71-90) ============================ */
  add({ id: 71, title: 'Running Revenue', difficulty: 'Hard', schema: 'shop', tags: ['CTE', 'window functions', 'running total'],
    prompt: 'For each date with delivered orders, return order_date, that day\'s revenue and the running total of revenue up to and including that day. Round money to 2 decimals and sort by date.',
    columns: ['order_date', 'daily_revenue', 'running_total'], ordered: true,
    hint: 'Aggregate per day in a CTE (<code>WITH daily AS (...)</code>), then <code>SUM(daily_revenue) OVER (ORDER BY order_date)</code>.',
    solution: "WITH daily AS (\n  SELECT o.order_date, SUM(oi.quantity * oi.unit_price) AS rev\n  FROM orders o JOIN order_items oi ON oi.order_id = o.id\n  WHERE o.status = 'delivered'\n  GROUP BY o.order_date\n)\nSELECT order_date, ROUND(rev, 2) AS daily_revenue,\n       ROUND(SUM(rev) OVER (ORDER BY order_date), 2) AS running_total\nFROM daily ORDER BY order_date;" });

  add({ id: 72, title: 'Month-over-Month Growth', difficulty: 'Hard', schema: 'shop', tags: ['LAG', 'CTE'],
    prompt: "For each month of 2023 (delivered orders), return month ('YYYY-MM'), revenue, the previous month's revenue and growth_pct = (revenue − prev) / prev × 100. Round all money and the percentage to 2 decimals. The first month has NULL prev and growth.",
    columns: ['month', 'revenue', 'prev_revenue', 'growth_pct'], ordered: true,
    hint: '<code>LAG(revenue) OVER (ORDER BY month)</code> fetches the value from the previous row.',
    solution: "WITH m AS (\n  SELECT strftime('%Y-%m', o.order_date) AS month, SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o JOIN order_items oi ON oi.order_id = o.id\n  WHERE o.status = 'delivered' AND o.order_date LIKE '2023-%'\n  GROUP BY month\n), l AS (\n  SELECT month, revenue, LAG(revenue) OVER (ORDER BY month) AS prev FROM m\n)\nSELECT month, ROUND(revenue, 2) AS revenue, ROUND(prev, 2) AS prev_revenue,\n       ROUND((revenue - prev) * 100.0 / prev, 2) AS growth_pct\nFROM l ORDER BY month;" });

  add({ id: 73, title: 'Top Two per Department', difficulty: 'Hard', schema: 'company', tags: ['DENSE_RANK', 'CTE', 'classic'],
    prompt: 'Return the employees whose salary is among the <b>top 2 distinct salaries</b> of their department (ties all included). Return department name, employee name and salary.',
    columns: ['department', 'name', 'salary'],
    hint: 'Window functions cannot go in WHERE directly — compute the rank in a CTE/subquery, then filter on it.',
    solution: 'WITH r AS (\n  SELECT d.name AS department, e.name, e.salary,\n         DENSE_RANK() OVER (PARTITION BY e.department_id ORDER BY e.salary DESC) AS rk\n  FROM employees e JOIN departments d ON d.id = e.department_id\n)\nSELECT department, name, salary FROM r WHERE rk <= 2;' });

  add({ id: 74, title: 'Versus the Department', difficulty: 'Hard', schema: 'company', tags: ['window functions', 'AVG OVER'],
    prompt: 'For every employee with a department, return name, salary, their department\'s average salary and the difference (salary − dept average). Round both computed values to 2 decimals.',
    columns: ['name', 'salary', 'dept_avg', 'diff'],
    hint: '<code>AVG(salary) OVER (PARTITION BY department_id)</code> keeps every row while attaching the group average.',
    solution: 'SELECT name, salary,\n  ROUND(AVG(salary) OVER (PARTITION BY department_id), 2) AS dept_avg,\n  ROUND(salary - AVG(salary) OVER (PARTITION BY department_id), 2) AS diff\nFROM employees WHERE department_id IS NOT NULL;' });

  add({ id: 75, title: 'Login Streaks', difficulty: 'Hard', schema: 'app', tags: ['gaps and islands', 'window functions'],
    prompt: 'Find every streak of <b>3 or more consecutive days</b> on which a user logged in. Return username, streak_start, streak_end and days. (Multiple logins on the same day count once.)',
    columns: ['username', 'streak_start', 'streak_end', 'days'],
    hint: 'Classic "gaps and islands": for consecutive dates, <code>julianday(login_date) - ROW_NUMBER()</code> is constant. Group by that value.',
    solution: "WITH d AS (SELECT DISTINCT user_id, login_date FROM logins),\ng AS (\n  SELECT user_id, login_date,\n         julianday(login_date) - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) AS grp\n  FROM d\n)\nSELECT u.username, MIN(login_date) AS streak_start, MAX(login_date) AS streak_end, COUNT(*) AS days\nFROM g JOIN users u ON u.id = g.user_id\nGROUP BY g.user_id, grp\nHAVING COUNT(*) >= 3;" });

  add({ id: 76, title: 'Next-Day Retention', difficulty: 'Hard', schema: 'app', tags: ['LEFT JOIN', 'dates', 'CASE'],
    prompt: 'For each signup_date: number of users who signed up, how many of them logged in on the day <b>after</b> signup, and the retention percentage (2 decimals).',
    columns: ['signup_date', 'users', 'retained', 'retention_pct'],
    hint: "<code>date(signup_date, '+1 day')</code> adds a day. Use EXISTS inside a CASE so duplicate logins don't double count.",
    solution: "SELECT u.signup_date, COUNT(*) AS users,\n  SUM(CASE WHEN EXISTS (SELECT 1 FROM logins l WHERE l.user_id = u.id AND l.login_date = date(u.signup_date, '+1 day')) THEN 1 ELSE 0 END) AS retained,\n  ROUND(100.0 * SUM(CASE WHEN EXISTS (SELECT 1 FROM logins l WHERE l.user_id = u.id AND l.login_date = date(u.signup_date, '+1 day')) THEN 1 ELSE 0 END) / COUNT(*), 2) AS retention_pct\nFROM users u GROUP BY u.signup_date;" });

  add({ id: 77, title: 'Above-Average Customers', difficulty: 'Hard', schema: 'shop', tags: ['CTE'],
    prompt: 'Considering only non-cancelled orders, compute each customer\'s total spend. Return name and total_spent (2 decimals) for customers whose spend is above the <b>average spend per customer</b> (among customers who spent anything).',
    columns: ['name', 'total_spent'],
    hint: 'One CTE for per-customer totals, then compare against <code>(SELECT AVG(total) FROM totals)</code>.',
    solution: "WITH totals AS (\n  SELECT c.id, c.name, SUM(oi.quantity * oi.unit_price) AS total\n  FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id\n  WHERE o.status <> 'cancelled'\n  GROUP BY c.id, c.name\n)\nSELECT name, ROUND(total, 2) AS total_spent FROM totals WHERE total > (SELECT AVG(total) FROM totals);" });

  add({ id: 78, title: 'Temperature Deltas', difficulty: 'Hard', schema: 'iot', tags: ['LAG', 'PARTITION BY'],
    prompt: 'For every reading, return device name, ts, temperature and the change from that device\'s previous reading (temperature − previous temperature), rounded to 1 decimal. The first reading per device (or any comparison with NULL) gives NULL.',
    columns: ['device', 'ts', 'temperature', 'delta'],
    hint: '<code>LAG(temperature) OVER (PARTITION BY device_id ORDER BY ts)</code>',
    solution: 'SELECT d.name AS device, r.ts, r.temperature,\n  ROUND(r.temperature - LAG(r.temperature) OVER (PARTITION BY r.device_id ORDER BY r.ts), 1) AS delta\nFROM readings r JOIN devices d ON d.id = r.device_id;' });

  add({ id: 79, title: 'Missing Heartbeats', difficulty: 'Hard', schema: 'iot', tags: ['recursive CTE', 'CROSS JOIN', 'anti-join'],
    prompt: "Every device that has readings should report every hour from <code>2024-03-01 00:00:00</code> to <code>2024-03-01 05:00:00</code>. List each missing (device name, hour) pair, with hour in the same format as <code>ts</code>.",
    columns: ['device', 'missing_hour'],
    hint: "Generate the 6 hours with a recursive CTE: <code>WITH RECURSIVE h(t) AS (SELECT '2024-03-01 00:00:00' UNION ALL SELECT datetime(t, '+1 hour') FROM h WHERE t &lt; '2024-03-01 05:00:00')</code>. Cross join with devices, then anti-join readings.",
    solution: "WITH RECURSIVE h(t) AS (\n  SELECT '2024-03-01 00:00:00'\n  UNION ALL SELECT datetime(t, '+1 hour') FROM h WHERE t < '2024-03-01 05:00:00'\n)\nSELECT d.name AS device, h.t AS missing_hour\nFROM devices d CROSS JOIN h\nWHERE d.id IN (SELECT device_id FROM readings)\n  AND NOT EXISTS (SELECT 1 FROM readings r WHERE r.device_id = d.id AND r.ts = h.t);" });

  add({ id: 80, title: 'Round Trips', difficulty: 'Hard', schema: 'aviation', tags: ['SELF JOIN', 'dates'],
    prompt: 'Pair flights A and B where B flies the reverse route of A (B.origin = A.destination and B.destination = A.origin), B departs <b>after</b> A arrives, and within 24 hours of it. Ignore cancelled flights. Return A\'s id, B\'s id and turnaround_hours (2 decimals).',
    columns: ['flight_a', 'flight_b', 'turnaround_hours'],
    hint: 'Self join flights with all four conditions in the ON clause. Hours = (julianday(B.departure) − julianday(A.arrival)) × 24.',
    solution: "SELECT a.id AS flight_a, b.id AS flight_b,\n  ROUND((julianday(b.departure) - julianday(a.arrival)) * 24, 2) AS turnaround_hours\nFROM flights a JOIN flights b\n  ON b.origin = a.destination AND b.destination = a.origin\n AND b.departure > a.arrival\n AND julianday(b.departure) - julianday(a.arrival) <= 1\nWHERE a.status <> 'cancelled' AND b.status <> 'cancelled';" });

  add({ id: 81, title: 'Days Between Orders', difficulty: 'Hard', schema: 'shop', tags: ['LAG', 'CTE'],
    prompt: 'For customers with <b>3 or more</b> orders (any status), return name and the average number of days between consecutive orders, rounded to 1 decimal.',
    columns: ['name', 'avg_gap_days'],
    hint: 'LAG(order_date) per customer gives the previous order; average the gaps, filter with HAVING COUNT(*) &gt;= 3 on the original orders.',
    solution: 'WITH g AS (\n  SELECT customer_id,\n         julianday(order_date) - julianday(LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)) AS gap\n  FROM orders\n)\nSELECT c.name, ROUND(AVG(g.gap), 1) AS avg_gap_days\nFROM g JOIN customers c ON c.id = g.customer_id\nGROUP BY c.id, c.name\nHAVING COUNT(*) >= 3;' });

  add({ id: 82, title: 'The 80/20 Rule', difficulty: 'Hard', schema: 'shop', tags: ['window functions', 'Pareto'],
    prompt: 'Using non-cancelled orders, compute revenue per product. Sort products by revenue descending and compute the cumulative share of total revenue. Return name, revenue and cumulative_pct (both 2 decimals) for products whose cumulative share <b>before</b> adding them was below 80% — i.e. the products needed to reach 80%. Sort by revenue descending.',
    columns: ['name', 'revenue', 'cumulative_pct'], ordered: true,
    hint: 'Running sum: <code>SUM(rev) OVER (ORDER BY rev DESC)</code>; total: <code>SUM(rev) OVER ()</code>. "Before adding" = running sum − rev.',
    solution: "WITH r AS (\n  SELECT p.name, SUM(oi.quantity * oi.unit_price) AS rev\n  FROM products p JOIN order_items oi ON oi.product_id = p.id JOIN orders o ON o.id = oi.order_id\n  WHERE o.status <> 'cancelled'\n  GROUP BY p.id, p.name\n), c AS (\n  SELECT name, rev, SUM(rev) OVER (ORDER BY rev DESC) AS run, SUM(rev) OVER () AS total FROM r\n)\nSELECT name, ROUND(rev, 2) AS revenue, ROUND(100.0 * run / total, 2) AS cumulative_pct\nFROM c WHERE (run - rev) < 0.8 * total ORDER BY rev DESC;" });

  add({ id: 83, title: 'Category Year-over-Year', difficulty: 'Hard', schema: 'shop', tags: ['pivot', 'CASE', 'JOIN'],
    prompt: 'For each product category, revenue (non-cancelled orders) in 2023 and in 2024 as two columns, rounded to 2 decimals. Show 0 when a category had no revenue that year.',
    columns: ['category', 'rev_2023', 'rev_2024'],
    hint: 'Conditional aggregation on the order year.',
    solution: "SELECT p.category,\n  ROUND(SUM(CASE WHEN o.order_date LIKE '2023-%' THEN oi.quantity * oi.unit_price ELSE 0 END), 2) AS rev_2023,\n  ROUND(SUM(CASE WHEN o.order_date LIKE '2024-%' THEN oi.quantity * oi.unit_price ELSE 0 END), 2) AS rev_2024\nFROM products p JOIN order_items oi ON oi.product_id = p.id JOIN orders o ON o.id = oi.order_id\nWHERE o.status <> 'cancelled'\nGROUP BY p.category;" });

  add({ id: 84, title: 'Best of the Class', difficulty: 'Hard', schema: 'company', tags: ['window functions', 'RANK'],
    prompt: 'For each hire year, find the employee(s) with the highest salary among those hired that year. Return hire_year, name, salary.',
    columns: ['hire_year', 'name', 'salary'],
    hint: "Partition by <code>strftime('%Y', hire_date)</code> and keep RANK() = 1.",
    solution: "WITH r AS (\n  SELECT strftime('%Y', hire_date) AS hire_year, name, salary,\n         RANK() OVER (PARTITION BY strftime('%Y', hire_date) ORDER BY salary DESC) AS rk\n  FROM employees\n)\nSELECT hire_year, name, salary FROM r WHERE rk = 1;" });

  add({ id: 85, title: 'Smoothing the Signal', difficulty: 'Hard', schema: 'iot', tags: ['window frames', 'moving average'],
    prompt: 'For device <code>CX-01</code> only, return each reading\'s ts, temperature and the moving average of the current and the 2 previous readings (fewer at the start), rounded to 2 decimals, in time order.',
    columns: ['ts', 'temperature', 'moving_avg'], ordered: true,
    hint: '<code>AVG(temperature) OVER (ORDER BY ts ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)</code>',
    solution: "SELECT r.ts, r.temperature,\n  ROUND(AVG(r.temperature) OVER (ORDER BY r.ts ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS moving_avg\nFROM readings r JOIN devices d ON d.id = r.device_id\nWHERE d.name = 'CX-01'\nORDER BY r.ts;" });

  add({ id: 86, title: 'On-Time Performance', difficulty: 'Hard', schema: 'logistics', tags: ['CASE', 'aggregation'],
    prompt: 'A delivery is <b>on time</b> if it was delivered within 2 days of shipping. For each warehouse name, return the number of delivered shipments, how many were on time, and on_time_pct (1 decimal).',
    columns: ['warehouse', 'delivered', 'on_time', 'on_time_pct'],
    hint: 'Count delivered shipments, and conditionally count those where the day difference is ≤ 2.',
    solution: "SELECT w.name AS warehouse, COUNT(*) AS delivered,\n  SUM(CASE WHEN julianday(s.delivered_date) - julianday(s.shipped_date) <= 2 THEN 1 ELSE 0 END) AS on_time,\n  ROUND(100.0 * SUM(CASE WHEN julianday(s.delivered_date) - julianday(s.shipped_date) <= 2 THEN 1 ELSE 0 END) / COUNT(*), 1) AS on_time_pct\nFROM shipments s JOIN warehouses w ON w.id = s.warehouse_id\nWHERE s.status = 'delivered'\nGROUP BY w.id, w.name;" });

  add({ id: 87, title: 'Grace\'s Org Tree', difficulty: 'Hard', schema: 'company', tags: ['recursive CTE', 'hierarchy'],
    prompt: 'List everyone who reports to <b>Grace Kim</b> directly or indirectly, with their level (1 = direct report, 2 = report of a report, ...).',
    columns: ['name', 'level'],
    hint: 'Recursive CTE: the anchor selects Grace\'s direct reports (level 1); the recursive part joins employees whose manager is already in the result (level + 1).',
    solution: "WITH RECURSIVE tree(id, name, level) AS (\n  SELECT id, name, 1 FROM employees WHERE manager_id = (SELECT id FROM employees WHERE name = 'Grace Kim')\n  UNION ALL\n  SELECT e.id, e.name, t.level + 1 FROM employees e JOIN tree t ON e.manager_id = t.id\n)\nSELECT name, level FROM tree;" });

  add({ id: 88, title: 'Chain of Command', difficulty: 'Hard', schema: 'company', tags: ['recursive CTE', 'string concat'],
    prompt: "For every employee, build the management chain from the top boss down to them, joined by <code>' &gt; '</code>, e.g. <code>Alice Chen &gt; Bob Smith &gt; David Lee</code>. Employees without a manager have a chain of just their own name.",
    columns: ['name', 'chain'],
    hint: "Start from employees with <code>manager_id IS NULL</code>, then append: <code>t.chain || ' &gt; ' || e.name</code>.",
    solution: "WITH RECURSIVE c(id, name, chain) AS (\n  SELECT id, name, name FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.id, e.name, c.chain || ' > ' || e.name FROM employees e JOIN c ON e.manager_id = c.id\n)\nSELECT name, chain FROM c;" });

  add({ id: 89, title: 'Load Factor', difficulty: 'Hard', schema: 'aviation', tags: ['JOIN', 'GROUP BY', 'arithmetic'],
    prompt: 'For every <b>landed</b> flight that has bookings: flight_no, departure, number of bookings, aircraft capacity and load_pct = bookings / capacity × 100 (2 decimals). Sort by load_pct descending, then departure ascending.',
    columns: ['flight_no', 'departure', 'booked', 'capacity', 'load_pct'], ordered: true,
    hint: 'Join flights, bookings and aircraft; group by flight; watch out for integer division.',
    solution: "SELECT f.flight_no, f.departure, COUNT(b.id) AS booked, a.capacity,\n  ROUND(100.0 * COUNT(b.id) / a.capacity, 2) AS load_pct\nFROM flights f JOIN bookings b ON b.flight_id = f.id JOIN aircraft a ON a.id = f.aircraft_id\nWHERE f.status = 'landed'\nGROUP BY f.id, f.flight_no, f.departure, a.capacity\nORDER BY load_pct DESC, f.departure ASC;" });

  add({ id: 90, title: 'Perfect Record', difficulty: 'Hard', schema: 'shop', tags: ['NOT EXISTS', 'relational division'],
    prompt: "Find customers who have at least one order and <b>every one</b> of their orders has status <code>'delivered'</code>. Return name.",
    columns: ['name'],
    hint: 'Has an order AND there does NOT EXIST an order of theirs that is not delivered. Or: <code>HAVING SUM(status &lt;&gt; \'delivered\') = 0</code>.',
    solution: "SELECT c.name FROM customers c JOIN orders o ON o.customer_id = c.id\nGROUP BY c.id, c.name\nHAVING SUM(CASE WHEN o.status <> 'delivered' THEN 1 ELSE 0 END) = 0;" });

  /* ============================ EXTREME (91-100) ============================ */
  add({ id: 91, title: 'Median Without MEDIAN', difficulty: 'Extreme', schema: 'logistics', tags: ['window functions', 'statistics'],
    prompt: 'SQLite has no MEDIAN function. Compute the median shipment <code>cost</code> per warehouse name (all shipments). With an even count, the median is the average of the two middle values.',
    columns: ['warehouse', 'median_cost'],
    hint: 'Number rows by cost within each warehouse and also get the count. Middle rows are those where rn is in ((cnt+1)/2, (cnt+2)/2) using integer division.',
    solution: 'WITH r AS (\n  SELECT w.name AS warehouse, s.cost,\n         ROW_NUMBER() OVER (PARTITION BY s.warehouse_id ORDER BY s.cost) AS rn,\n         COUNT(*) OVER (PARTITION BY s.warehouse_id) AS cnt\n  FROM shipments s JOIN warehouses w ON w.id = s.warehouse_id\n)\nSELECT warehouse, AVG(cost) AS median_cost\nFROM r WHERE rn IN ((cnt + 1) / 2, (cnt + 2) / 2)\nGROUP BY warehouse;' });

  add({ id: 92, title: 'Cold-Chain Breach', difficulty: 'Extreme', schema: 'iot', tags: ['gaps and islands', 'window functions'],
    prompt: 'A cold-chain breach is a run of <b>2 or more consecutive readings</b> (consecutive by time, per device) with temperature above 8.0. For devices in the <code>Cold Room</code>, return device name, breach_start (first ts), breach_end (last ts), number of readings and max_temp.',
    columns: ['device', 'breach_start', 'breach_end', 'readings', 'max_temp'],
    hint: 'Number all readings per device (rn1) and number only the hot readings per device (rn2). For a consecutive hot run, rn1 − rn2 is constant.',
    solution: "WITH r AS (\n  SELECT r.device_id, r.ts, r.temperature,\n         ROW_NUMBER() OVER (PARTITION BY r.device_id ORDER BY r.ts) AS rn1\n  FROM readings r JOIN devices d ON d.id = r.device_id\n  WHERE d.location = 'Cold Room'\n), hot AS (\n  SELECT *, rn1 - ROW_NUMBER() OVER (PARTITION BY device_id ORDER BY ts) AS grp\n  FROM r WHERE temperature > 8.0\n)\nSELECT d.name AS device, MIN(ts) AS breach_start, MAX(ts) AS breach_end, COUNT(*) AS readings, MAX(temperature) AS max_temp\nFROM hot JOIN devices d ON d.id = hot.device_id\nGROUP BY hot.device_id, grp\nHAVING COUNT(*) >= 2;" });

  add({ id: 93, title: 'Bought Together', difficulty: 'Extreme', schema: 'shop', tags: ['SELF JOIN', 'market basket'],
    prompt: 'Find pairs of different products that appear in the <b>same order</b> in at least 2 orders (any status). List each pair once with the lower product id first. Return product_a name, product_b name and times.',
    columns: ['product_a', 'product_b', 'times'],
    hint: 'Self join order_items on order_id with <code>a.product_id &lt; b.product_id</code> to avoid duplicates and self-pairs.',
    solution: 'SELECT pa.name AS product_a, pb.name AS product_b, COUNT(*) AS times\nFROM order_items a\nJOIN order_items b ON a.order_id = b.order_id AND a.product_id < b.product_id\nJOIN products pa ON pa.id = a.product_id\nJOIN products pb ON pb.id = b.product_id\nGROUP BY a.product_id, b.product_id\nHAVING COUNT(*) >= 2;' });

  add({ id: 94, title: 'Rolling 3-Day Actives', difficulty: 'Extreme', schema: 'app', tags: ['self join', 'rolling window'],
    prompt: 'For each date that appears in <code>logins</code>, count the distinct users who logged in on that date or the 2 days before it. Sort by date.',
    columns: ['login_date', 'active_3d'], ordered: true,
    hint: "SQLite doesn't allow COUNT(DISTINCT ...) as a window function. Instead, join the distinct dates to logins where <code>l.login_date BETWEEN date(d, '-2 days') AND d</code>.",
    solution: "WITH days AS (SELECT DISTINCT login_date AS d FROM logins)\nSELECT days.d AS login_date, COUNT(DISTINCT l.user_id) AS active_3d\nFROM days JOIN logins l ON l.login_date BETWEEN date(days.d, '-2 days') AND days.d\nGROUP BY days.d ORDER BY days.d;" });

  add({ id: 95, title: 'Cohort Retention', difficulty: 'Extreme', schema: 'app', tags: ['cohorts', 'CTE', 'dates'],
    prompt: "Group paying users into cohorts by the month of their <b>first</b> payment ('YYYY-MM'). For each cohort and month_offset (0 = cohort month, 1 = next month, ...), count the distinct users who paid in that month.",
    columns: ['cohort_month', 'month_offset', 'paying_users'],
    hint: "Month index = year × 12 + month: <code>CAST(strftime('%Y', d) AS INTEGER) * 12 + CAST(strftime('%m', d) AS INTEGER)</code>. Offset = payment index − first-payment index.",
    solution: "WITH p AS (\n  SELECT user_id, CAST(strftime('%Y', paid_on) AS INTEGER) * 12 + CAST(strftime('%m', paid_on) AS INTEGER) AS mi, strftime('%Y-%m', paid_on) AS ym\n  FROM payments\n), f AS (\n  SELECT user_id, MIN(mi) AS first_mi, MIN(ym) AS cohort_month FROM p GROUP BY user_id\n)\nSELECT f.cohort_month, p.mi - f.first_mi AS month_offset, COUNT(DISTINCT p.user_id) AS paying_users\nFROM p JOIN f ON f.user_id = p.user_id\nGROUP BY f.cohort_month, month_offset;" });

  add({ id: 96, title: 'Fleet Utilisation', difficulty: 'Extreme', schema: 'aviation', tags: ['LAG', 'CTE', 'dates'],
    prompt: 'Using only <b>landed</b> flights, for each aircraft registration return: number of flights, total block hours (sum of arrival − departure), and the longest idle gap in hours between one flight\'s arrival and the same aircraft\'s next departure (NULL if only one flight). Round hours to 2 decimals.',
    columns: ['registration', 'flights', 'block_hours', 'max_idle_hours'],
    hint: 'In a CTE, attach <code>LAG(arrival) OVER (PARTITION BY aircraft_id ORDER BY departure)</code>. Then aggregate.',
    solution: "WITH f AS (\n  SELECT aircraft_id, departure, arrival,\n         LAG(arrival) OVER (PARTITION BY aircraft_id ORDER BY departure) AS prev_arrival\n  FROM flights WHERE status = 'landed'\n)\nSELECT a.registration, COUNT(*) AS flights,\n  ROUND(SUM(julianday(f.arrival) - julianday(f.departure)) * 24, 2) AS block_hours,\n  ROUND(MAX(julianday(f.departure) - julianday(f.prev_arrival)) * 24, 2) AS max_idle_hours\nFROM f JOIN aircraft a ON a.id = f.aircraft_id\nGROUP BY a.id, a.registration;" });

  add({ id: 97, title: 'The Second Order', difficulty: 'Extreme', schema: 'shop', tags: ['ROW_NUMBER', 'EXISTS', 'LEFT JOIN'],
    prompt: "For <b>every</b> customer, report whether their second order (by order_date, any status) contained at least one <code>'Electronics'</code> product. Return name and <code>'yes'</code> / <code>'no'</code>. Customers with fewer than 2 orders get <code>'no'</code>.",
    columns: ['name', 'second_order_electronics'],
    hint: 'Number each customer\'s orders with ROW_NUMBER, keep rn = 2, LEFT JOIN it to customers, then use CASE WHEN EXISTS (...).',
    solution: "WITH ranked AS (\n  SELECT id, customer_id, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS rn FROM orders\n), second AS (SELECT id, customer_id FROM ranked WHERE rn = 2)\nSELECT c.name,\n  CASE WHEN EXISTS (\n    SELECT 1 FROM order_items oi JOIN products p ON p.id = oi.product_id\n    WHERE oi.order_id = s.id AND p.category = 'Electronics'\n  ) THEN 'yes' ELSE 'no' END AS second_order_electronics\nFROM customers c LEFT JOIN second s ON s.customer_id = c.id;" });

  add({ id: 98, title: 'Route Finder', difficulty: 'Extreme', schema: 'aviation', tags: ['recursive CTE', 'graph'],
    prompt: "Treat each distinct (origin, destination) pair in <code>flights</code> as a route (ignore times and status). Find every path from <code>SIN</code> to <code>JFK</code> with at most 3 legs that never visits the same airport twice. Return the path as airport codes joined by <code>'&gt;'</code> (e.g. <code>SIN&gt;FRA&gt;JFK</code>) and the number of legs.",
    columns: ['path', 'legs'],
    hint: "Recursive CTE carrying (current airport, path, legs). Prevent cycles with <code>instr(path, next_airport) = 0</code>. Stop when legs reaches 3.",
    solution: "WITH RECURSIVE routes AS (SELECT DISTINCT origin, destination FROM flights),\nwalk(airport, path, legs) AS (\n  SELECT 'SIN', 'SIN', 0\n  UNION ALL\n  SELECT r.destination, w.path || '>' || r.destination, w.legs + 1\n  FROM walk w JOIN routes r ON r.origin = w.airport\n  WHERE w.legs < 3 AND instr(w.path, r.destination) = 0 AND w.airport <> 'JFK'\n)\nSELECT path, legs FROM walk WHERE airport = 'JFK';" });

  add({ id: 99, title: 'Referral Empires', difficulty: 'Extreme', schema: 'shop', tags: ['recursive CTE', 'hierarchy'],
    prompt: 'Customers can refer other customers (<code>referred_by</code>). For every <b>root</b> customer (not referred by anyone), count everyone in their referral tree below them — direct and indirect. Roots with no referrals show 0.',
    columns: ['name', 'total_referrals'],
    hint: 'Recursive CTE that carries the root id down the tree; then LEFT JOIN roots to it and count.',
    solution: 'WITH RECURSIVE tree(root_id, id) AS (\n  SELECT c.referred_by, c.id FROM customers c\n  WHERE c.referred_by IN (SELECT id FROM customers WHERE referred_by IS NULL)\n  UNION ALL\n  SELECT t.root_id, c.id FROM customers c JOIN tree t ON c.referred_by = t.id\n)\nSELECT r.name, COUNT(t.id) AS total_referrals\nFROM customers r LEFT JOIN tree t ON t.root_id = r.id\nWHERE r.referred_by IS NULL\nGROUP BY r.id, r.name;' });

  add({ id: 100, title: 'Final Boss: RFM Scores', difficulty: 'Extreme', schema: 'shop', tags: ['NTILE', 'CTE', 'segmentation'],
    prompt: "Build an RFM table over non-cancelled orders, as of <code>2024-06-01</code>. For each customer with such orders: <ul><li><b>recency_days</b> = days from their last order to 2024-06-01 (integer)</li><li><b>frequency</b> = number of orders</li><li><b>monetary</b> = total spend (2 decimals)</li><li><b>r_score</b> = <code>NTILE(3) OVER (ORDER BY recency_days DESC, id)</code> (most recent → 3)</li><li><b>f_score</b> = <code>NTILE(3) OVER (ORDER BY frequency, id)</code></li><li><b>m_score</b> = <code>NTILE(3) OVER (ORDER BY monetary, id)</code></li></ul>where <code>id</code> is the customer id. Return name and the six values.",
    columns: ['name', 'recency_days', 'frequency', 'monetary', 'r_score', 'f_score', 'm_score'],
    hint: 'One CTE for order totals, one for per-customer R/F/M, then the three NTILE windows in the final SELECT.',
    solution: "WITH ot AS (\n  SELECT o.id, o.customer_id, o.order_date, SUM(oi.quantity * oi.unit_price) AS amount\n  FROM orders o JOIN order_items oi ON oi.order_id = o.id\n  WHERE o.status <> 'cancelled'\n  GROUP BY o.id\n), rfm AS (\n  SELECT c.id, c.name,\n    CAST(julianday('2024-06-01') - julianday(MAX(ot.order_date)) AS INTEGER) AS recency_days,\n    COUNT(*) AS frequency,\n    ROUND(SUM(ot.amount), 2) AS monetary\n  FROM customers c JOIN ot ON ot.customer_id = c.id\n  GROUP BY c.id, c.name\n)\nSELECT name, recency_days, frequency, monetary,\n  NTILE(3) OVER (ORDER BY recency_days DESC, id) AS r_score,\n  NTILE(3) OVER (ORDER BY frequency, id) AS f_score,\n  NTILE(3) OVER (ORDER BY monetary, id) AS m_score\nFROM rfm;" });


  /* ---- scenario pack: Meta / Netflix / MongoDB-style analytics interview questions ---- */
  add({ id: 121, title: 'Activation Funnel', difficulty: 'Hard', schema: 'app', tags: ['funnel', 'COUNT DISTINCT', 'CTE'],
    prompt: "The growth team wants the classic activation funnel. Return one row per step with <code>step</code>, <code>users</code> (distinct users who reached it) and <code>pct_of_signups</code> (share of all signups, 2 decimals). Steps: <code>signed_up</code> = every user; <code>activated</code> = users with at least one login; <code>paying</code> = users with at least one payment.",
    columns: ['step', 'users', 'pct_of_signups'],
    hint: "Total users once in a CTE, then <code>COUNT(DISTINCT user_id)</code> over logins and payments; divide each by the total.",
    solution: "WITH s AS (SELECT COUNT(*) AS n FROM users)\nSELECT 'signed_up' AS step, (SELECT n FROM s) AS users, 100.0 AS pct_of_signups\nUNION ALL\nSELECT 'activated', COUNT(DISTINCT user_id), ROUND(100.0 * COUNT(DISTINCT user_id) / (SELECT n FROM s), 2) FROM logins\nUNION ALL\nSELECT 'paying', COUNT(DISTINCT user_id), ROUND(100.0 * COUNT(DISTINCT user_id) / (SELECT n FROM s), 2) FROM payments;" });

  add({ id: 122, title: 'Monthly Churn', difficulty: 'Extreme', schema: 'app', tags: ['churn', 'NOT EXISTS', 'dates', 'CTE'],
    prompt: "Monthly subscriber churn. A user is <b>churned</b> in month M if they made a payment in M but <b>no</b> payment in the following month (M+1). For each month whose following month is still within the data, return <code>month</code> ('YYYY-MM') and <code>churned_users</code> (distinct). Order by month.",
    columns: ['month', 'churned_users'],
    hint: "Get each user's distinct payment months, then keep a (user, month) if there's no payment row for them in the next month. <code>date(m || '-01', '+1 month')</code> gives the next month; only count months whose next month is within the data.",
    solution: "WITH mp AS (SELECT DISTINCT user_id, strftime('%Y-%m', paid_on) AS m FROM payments),\nrng AS (SELECT MAX(m) AS maxm FROM mp)\nSELECT a.m AS month, COUNT(*) AS churned_users\nFROM mp a\nWHERE strftime('%Y-%m', date(a.m || '-01', '+1 month')) <= (SELECT maxm FROM rng)\n  AND NOT EXISTS (\n    SELECT 1 FROM mp b\n    WHERE b.user_id = a.user_id\n      AND b.m = strftime('%Y-%m', date(a.m || '-01', '+1 month'))\n  )\nGROUP BY a.m\nORDER BY a.m;" });

  add({ id: 123, title: 'Top 2 Products Each Month', difficulty: 'Hard', schema: 'shop', tags: ['window functions', 'ROW_NUMBER', 'top-N per group'],
    prompt: "For each calendar month (by <code>order_date</code>), list the <b>top 2 products by revenue</b> from non-cancelled orders. Revenue = sum of quantity × unit_price, rounded to 2 decimals; break ties by the lower product id. Return <code>month</code> ('YYYY-MM'), <code>product</code> name, <code>revenue</code> and <code>rnk</code> (1 or 2).",
    columns: ['month', 'product', 'revenue', 'rnk'],
    hint: "Revenue per (month, product) in a CTE, then <code>ROW_NUMBER() OVER (PARTITION BY month ORDER BY revenue DESC, product_id)</code>, and keep rnk ≤ 2.",
    solution: "WITH rev AS (\n  SELECT strftime('%Y-%m', o.order_date) AS month, p.id AS pid, p.name AS product,\n         SUM(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.id\n  JOIN products p ON p.id = oi.product_id\n  WHERE o.status <> 'cancelled'\n  GROUP BY month, pid\n),\nranked AS (\n  SELECT month, product, ROUND(revenue, 2) AS revenue,\n    ROW_NUMBER() OVER (PARTITION BY month ORDER BY revenue DESC, pid) AS rnk\n  FROM rev\n)\nSELECT month, product, revenue, rnk FROM ranked WHERE rnk <= 2 ORDER BY month, rnk;" });

  add({ id: 124, title: 'People You May Know', difficulty: 'Hard', schema: 'shop', tags: ['SELF JOIN', 'graph'],
    prompt: "\"People you may know\": two customers invited by the <b>same</b> referrer are good suggestions for each other. For every such pair (same <code>referred_by</code>, listed once with the lower customer id as <code>person_a</code>), return the <code>referrer</code> name, <code>person_a</code> and <code>person_b</code> names.",
    columns: ['referrer', 'person_a', 'person_b'],
    hint: "Self-join customers on equal <code>referred_by</code> with <code>a.id &lt; b.id</code>, then join customers once more to get the referrer's name.",
    solution: "SELECT r.name AS referrer, a.name AS person_a, b.name AS person_b\nFROM customers a\nJOIN customers b ON a.referred_by = b.referred_by AND a.id < b.id\nJOIN customers r ON r.id = a.referred_by\nWHERE a.referred_by IS NOT NULL\nORDER BY referrer, person_a, person_b;" });

  add({ id: 125, title: 'New vs Returning Revenue', difficulty: 'Hard', schema: 'shop', tags: ['new vs returning', 'CASE', 'CTE'],
    prompt: "Split monthly revenue into new vs returning customers. A customer is <b>new</b> in the month of their first-ever non-cancelled order, and <b>returning</b> in every later month. For each <code>month</code> ('YYYY-MM') return <code>new_revenue</code> and <code>returning_revenue</code> (sum of quantity × unit_price on non-cancelled orders, 2 decimals).",
    columns: ['month', 'new_revenue', 'returning_revenue'],
    hint: "Per order compute its month and amount; find each customer's first month with <code>MIN(month)</code>; then SUM with a CASE comparing the order's month to that first month.",
    solution: "WITH ord AS (\n  SELECT o.id, o.customer_id, strftime('%Y-%m', o.order_date) AS month,\n    COALESCE((SELECT SUM(oi.quantity * oi.unit_price) FROM order_items oi WHERE oi.order_id = o.id), 0) AS amt\n  FROM orders o WHERE o.status <> 'cancelled'\n),\nfirstm AS (SELECT customer_id, MIN(month) AS fm FROM ord GROUP BY customer_id)\nSELECT o.month,\n  ROUND(SUM(CASE WHEN o.month = f.fm THEN o.amt ELSE 0 END), 2) AS new_revenue,\n  ROUND(SUM(CASE WHEN o.month > f.fm THEN o.amt ELSE 0 END), 2) AS returning_revenue\nFROM ord o JOIN firstm f ON f.customer_id = o.customer_id\nGROUP BY o.month ORDER BY o.month;" });

  add({ id: 126, title: 'Sessionize the Sensor Stream', difficulty: 'Extreme', schema: 'iot', tags: ['sessionization', 'gaps and islands', 'LAG', 'dates'],
    prompt: "Sessionize the event stream. Readings normally arrive hourly; a device begins a <b>new session</b> whenever more than 1 hour passes since its previous reading (a dropout). For each device, return its <code>name</code> and the number of <code>sessions</code>.",
    columns: ['name', 'sessions'],
    hint: "Gaps-and-islands with timestamps: <code>LAG(ts) OVER (PARTITION BY device_id ORDER BY ts)</code>, flag a new session when <code>(julianday(ts) − julianday(prev)) × 24</code> is more than 1, then SUM the flags per device.",
    solution: "WITH ordered AS (\n  SELECT device_id, ts,\n    LAG(ts) OVER (PARTITION BY device_id ORDER BY ts) AS prev_ts\n  FROM readings\n),\nmarked AS (\n  SELECT device_id,\n    CASE WHEN prev_ts IS NULL OR (julianday(ts) - julianday(prev_ts)) * 24 > 1.0 THEN 1 ELSE 0 END AS is_new\n  FROM ordered\n)\nSELECT d.name, SUM(m.is_new) AS sessions\nFROM marked m JOIN devices d ON d.id = m.device_id\nGROUP BY d.id, d.name ORDER BY d.name;" });

  if (typeof module !== 'undefined' && module.exports) module.exports = Q;
  else root.QUESTIONS = Q;
})(this);
