/* Practice datasets. Each question runs against a fresh copy of one of these. */
(function (root) {
  const SCHEMAS = {
    company: {
      title: 'Company HR',
      description: 'Departments, employees (with managers), projects and who works on them.',
      sql: `
CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL, location TEXT);
INSERT INTO departments VALUES
 (1,'Engineering','San Francisco'),(2,'Sales','New York'),(3,'Marketing','New York'),
 (4,'HR','Chicago'),(5,'Finance','Chicago'),(6,'Research','Boston');

CREATE TABLE employees (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, department_id INTEGER REFERENCES departments(id),
  manager_id INTEGER REFERENCES employees(id), salary INTEGER, hire_date TEXT, email TEXT);
INSERT INTO employees VALUES
 (1,'Alice Chen',1,NULL,185000,'2015-03-01','alice@corp.com'),
 (2,'Bob Smith',1,1,142000,'2017-06-15','bob@corp.com'),
 (3,'Carol Davis',1,1,138000,'2018-01-10','carol@corp.com'),
 (4,'David Lee',1,2,115000,'2020-09-01','david@corp.com'),
 (5,'Eva Green',1,2,98000,'2022-02-14','eva@corp.com'),
 (6,'Frank Moore',1,3,141000,'2019-11-20','frank@corp.com'),
 (7,'Grace Kim',2,1,130000,'2016-04-05','grace@corp.com'),
 (8,'Henry Wilson',2,7,85000,'2019-07-22','henry@corp.com'),
 (9,'Irene Adams',2,7,134000,'2018-03-30','irene@corp.com'),
 (10,'Jack Brown',2,7,85000,'2021-05-17','jack@corp.com'),
 (11,'Karen White',2,9,68000,'2023-01-09','karen@corp.com'),
 (12,'Leo Martin',3,1,112000,'2017-08-28','leo@corp.com'),
 (13,'Mia Clark',3,12,76000,'2020-10-12','mia@corp.com'),
 (14,'Noah Lewis',3,12,72000,'2022-06-01','noah@corp.com'),
 (15,'Olivia Hall',4,1,95000,'2016-12-01','olivia@corp.com'),
 (16,'Paul Young',4,15,61000,'2021-03-15',NULL),
 (17,'Quinn Allen',5,1,125000,'2015-09-09','quinn@corp.com'),
 (18,'Rachel Scott',5,17,99000,'2019-02-18','rachel@corp.com'),
 (19,'Sam Turner',5,17,99000,'2020-04-04','sam@corp.com'),
 (20,'Tina Baker',NULL,NULL,55000,'2024-01-15',NULL);

CREATE TABLE projects (id INTEGER PRIMARY KEY, name TEXT, department_id INTEGER, budget INTEGER, start_date TEXT, end_date TEXT);
INSERT INTO projects VALUES
 (1,'Apollo',1,500000,'2023-01-01','2023-12-31'),
 (2,'Hermes',1,250000,'2023-06-01',NULL),
 (3,'Zeus',2,120000,'2022-03-01','2022-11-30'),
 (4,'Athena',3,80000,'2024-01-15',NULL),
 (5,'Poseidon',5,150000,'2023-09-01','2024-06-30'),
 (6,'Hera',1,300000,'2024-03-01',NULL),
 (7,'Ares',6,90000,'2024-05-01',NULL);

CREATE TABLE employee_projects (employee_id INTEGER, project_id INTEGER, role TEXT, hours INTEGER,
  PRIMARY KEY (employee_id, project_id));
INSERT INTO employee_projects VALUES
 (1,1,'Lead',120),(2,1,'Developer',400),(3,1,'Developer',380),(4,1,'Tester',250),
 (2,2,'Lead',200),(5,2,'Developer',320),(6,2,'Developer',300),
 (3,6,'Lead',150),(4,6,'Developer',280),(6,6,'Developer',260),(2,6,'Reviewer',40),
 (7,3,'Lead',180),(8,3,'Analyst',220),(9,3,'Analyst',240),
 (12,4,'Lead',160),(13,4,'Designer',300),(14,4,'Designer',280),
 (17,5,'Lead',100),(18,5,'Analyst',350),(19,5,'Analyst',330);
`
    },

    shop: {
      title: 'Online Shop',
      description: 'Customers (with referrals), products, orders and order line items.',
      sql: `
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, email TEXT, city TEXT, country TEXT, signup_date TEXT, referred_by INTEGER);
INSERT INTO customers VALUES
 (1,'Liam Carter','liam@mail.com','London','UK','2022-01-10',NULL),
 (2,'Emma Wright','emma@mail.com','Manchester','UK','2022-02-14',1),
 (3,'Noah Patel','noah@mail.com','New York','USA','2022-03-03',NULL),
 (4,'Ava Johnson','ava@mail.com','Boston','USA','2022-04-21',3),
 (5,'Lucas Mueller','lucas@mail.com','Berlin','Germany','2022-05-30',NULL),
 (6,'Sophia Rossi','sophia@mail.com','Rome','Italy','2022-07-07',5),
 (7,'Mason Lee','mason@mail.com','Singapore','Singapore','2022-09-12',NULL),
 (8,'Isabella Tan','isabella@mail.com','Singapore','Singapore','2023-01-05',7),
 (9,'Ethan Brown','ethan@mail.com','New York','USA','2023-02-18',3),
 (10,'Mia Garcia','mia@mail.com','Madrid','Spain','2023-04-01',NULL),
 (11,'James Wilson',NULL,'London','UK','2023-06-15',2),
 (12,'Ethan Brown','ethan@mail.com','New York','USA','2023-08-20',NULL),
 (13,'Chloe Martin','chloe@mail.com','Paris','France','2023-10-02',NULL),
 (14,'Daniel Kim','daniel@mail.com','Seoul','South Korea','2024-01-11',7);

CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL, stock INTEGER);
INSERT INTO products VALUES
 (1,'Laptop Pro 14','Electronics',1999.00,15),(2,'Wireless Mouse','Electronics',29.99,200),
 (3,'Mechanical Keyboard','Electronics',129.00,80),(4,'4K Monitor','Electronics',449.00,25),
 (5,'USB-C Hub','Electronics',49.50,0),(6,'Office Chair','Furniture',299.00,30),
 (7,'Standing Desk','Furniture',649.00,10),(8,'Desk Lamp','Furniture',39.90,60),
 (9,'Notebook A5','Stationery',4.50,500),(10,'Gel Pen Pack','Stationery',8.99,350),
 (11,'Planner 2024','Stationery',19.00,0),(12,'Noise Cancelling Headphones','Electronics',349.00,40),
 (13,'Webcam HD','Electronics',89.00,55),(14,'Bookshelf','Furniture',189.00,12),
 (15,'Sticky Notes','Stationery',3.20,800);

CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, order_date TEXT, status TEXT);
INSERT INTO orders VALUES
 (1,1,'2023-01-15','delivered'),(2,2,'2023-01-20','delivered'),(3,3,'2023-02-02','delivered'),
 (4,1,'2023-02-28','delivered'),(5,4,'2023-03-10','cancelled'),(6,5,'2023-03-15','delivered'),
 (7,3,'2023-04-01','delivered'),(8,6,'2023-04-18','delivered'),(9,7,'2023-05-05','delivered'),
 (10,2,'2023-05-22','delivered'),(11,8,'2023-06-11','delivered'),(12,9,'2023-06-30','cancelled'),
 (13,1,'2023-07-14','delivered'),(14,10,'2023-08-08','delivered'),(15,3,'2023-09-09','delivered'),
 (16,5,'2023-10-10','delivered'),(17,7,'2023-11-24','delivered'),(18,4,'2023-11-25','delivered'),
 (19,11,'2023-12-05','delivered'),(20,1,'2023-12-20','delivered'),(21,2,'2024-01-08','delivered'),
 (22,6,'2024-01-19','cancelled'),(23,3,'2024-02-14','delivered'),(24,8,'2024-03-03','shipped'),
 (25,12,'2024-03-21','delivered'),(26,7,'2024-04-02','shipped'),(27,1,'2024-04-15','pending'),
 (28,10,'2024-05-01','pending'),(29,5,'2024-05-10','shipped'),(30,3,'2024-05-12','pending');

CREATE TABLE order_items (order_id INTEGER, product_id INTEGER, quantity INTEGER, unit_price REAL);
INSERT INTO order_items VALUES
 (1,1,1,1999.00),(1,2,1,29.99),(2,3,1,129.00),(2,9,5,4.50),(3,4,2,449.00),(3,13,1,89.00),
 (4,2,2,29.99),(4,10,3,8.99),(5,7,1,649.00),(6,6,1,299.00),(6,8,2,39.90),(7,12,1,349.00),
 (8,9,10,4.50),(8,10,5,8.99),(8,11,2,19.00),(9,1,1,1899.00),(10,5,2,49.50),(10,2,1,29.99),
 (11,3,1,129.00),(11,12,1,349.00),(12,14,1,189.00),(13,4,1,449.00),(14,6,2,299.00),(14,7,1,649.00),
 (15,13,2,89.00),(15,2,2,29.99),(16,1,1,1999.00),(16,4,1,449.00),(17,12,2,329.00),
 (18,3,1,119.00),(18,2,1,25.00),(19,8,1,39.90),(19,9,20,4.50),(20,12,1,349.00),(20,13,1,89.00),
 (21,10,10,8.99),(22,7,1,649.00),(23,6,1,299.00),(23,14,1,189.00),(24,1,1,1999.00),
 (25,2,3,29.99),(25,5,1,49.50),(26,4,2,449.00),(27,3,1,129.00),(28,11,3,19.00),(28,9,10,4.50),
 (29,12,1,349.00),(30,1,1,1999.00),(30,3,1,129.00),(30,2,1,29.99);
`
    },

    aviation: {
      title: 'Airline Ops',
      description: 'Airports, aircraft, flights (UTC times) and passenger bookings.',
      sql: `
CREATE TABLE airports (code TEXT PRIMARY KEY, name TEXT, city TEXT, country TEXT);
INSERT INTO airports VALUES
 ('SIN','Changi','Singapore','Singapore'),('LHR','Heathrow','London','UK'),
 ('JFK','John F Kennedy','New York','USA'),('NRT','Narita','Tokyo','Japan'),
 ('SYD','Kingsford Smith','Sydney','Australia'),('DXB','Dubai International','Dubai','UAE'),
 ('FRA','Frankfurt','Frankfurt','Germany'),('HKG','Hong Kong International','Hong Kong','China'),
 ('CDG','Charles de Gaulle','Paris','France');

CREATE TABLE aircraft (id INTEGER PRIMARY KEY, registration TEXT, model TEXT, manufacturer TEXT, capacity INTEGER, year_built INTEGER);
INSERT INTO aircraft VALUES
 (1,'9V-SKA','A380-800','Airbus',471,2007),(2,'9V-SWA','777-300ER','Boeing',264,2011),
 (3,'9V-SMA','A350-900','Airbus',253,2016),(4,'9V-SCA','787-10','Boeing',337,2018),
 (5,'9V-MBA','737-8','Boeing',154,2021),(6,'9V-SGA','A350-900ULR','Airbus',161,2018),
 (7,'9V-SPA','747-400','Boeing',375,1998);

-- departure/arrival are scheduled UTC times. delay_minutes is NULL for cancelled or not-yet-flown flights.
CREATE TABLE flights (id INTEGER PRIMARY KEY, flight_no TEXT, origin TEXT, destination TEXT, aircraft_id INTEGER,
  departure TEXT, arrival TEXT, status TEXT, delay_minutes INTEGER);
INSERT INTO flights VALUES
 (1,'SQ308','SIN','LHR',1,'2024-03-01 01:00','2024-03-01 15:00','landed',15),
 (2,'SQ317','LHR','SIN',1,'2024-03-02 11:00','2024-03-03 00:30','landed',0),
 (3,'SQ22','SIN','JFK',6,'2024-03-01 15:30','2024-03-02 09:50','landed',40),
 (4,'SQ21','JFK','SIN',6,'2024-03-03 02:00','2024-03-03 20:30','landed',5),
 (5,'SQ638','SIN','NRT',3,'2024-03-01 00:00','2024-03-01 06:40','landed',0),
 (6,'SQ637','NRT','SIN',3,'2024-03-01 10:00','2024-03-01 17:20','landed',25),
 (7,'SQ231','SIN','SYD',2,'2024-03-02 13:00','2024-03-02 20:45','landed',70),
 (8,'SQ232','SYD','SIN',2,'2024-03-03 01:00','2024-03-03 09:10','landed',0),
 (9,'SQ494','SIN','DXB',4,'2024-03-02 06:00','2024-03-02 13:30','landed',120),
 (10,'SQ495','DXB','SIN',4,'2024-03-02 16:00','2024-03-02 23:20','landed',10),
 (11,'SQ326','SIN','FRA',3,'2024-03-02 15:00','2024-03-03 04:30','landed',0),
 (12,'SQ325','FRA','SIN',3,'2024-03-03 08:00','2024-03-03 20:10','cancelled',NULL),
 (13,'SQ856','SIN','HKG',5,'2024-03-01 02:00','2024-03-01 06:00','landed',0),
 (14,'SQ857','HKG','SIN',5,'2024-03-01 08:00','2024-03-01 12:00','landed',35),
 (15,'SQ860','SIN','HKG',5,'2024-03-02 02:00','2024-03-02 06:00','landed',90),
 (16,'SQ861','HKG','SIN',5,'2024-03-02 08:00','2024-03-02 12:00','landed',0),
 (17,'SQ308','SIN','LHR',1,'2024-03-03 01:00','2024-03-03 15:00','landed',0),
 (18,'SQ638','SIN','NRT',3,'2024-03-04 00:00','2024-03-04 06:40','scheduled',NULL),
 (19,'SQ231','SIN','SYD',2,'2024-03-04 13:00','2024-03-04 20:45','scheduled',NULL),
 (20,'SQ494','SIN','DXB',4,'2024-03-04 06:00','2024-03-04 13:30','cancelled',NULL),
 (21,'SQ26','FRA','JFK',3,'2024-03-04 09:00','2024-03-04 17:30','scheduled',NULL);

CREATE TABLE bookings (id INTEGER PRIMARY KEY, flight_id INTEGER, passenger_name TEXT, seat_class TEXT, price REAL);
INSERT INTO bookings VALUES
 (1,1,'John Doe','Business',4200),(2,1,'Aisha Khan','Economy',1100),(3,1,'Wei Ling Tan','First',9800),
 (4,2,'John Doe','Business',4100),(5,2,'Emily Clark','Economy',1050),
 (6,3,'Priya Nair','Business',5600),(7,3,'Carlos Ruiz','Economy',1500),(8,3,'Mei Chen','Premium',2600),
 (9,4,'Priya Nair','Business',5400),(10,4,'Carlos Ruiz','Economy',1450),
 (11,5,'Hiro Sato','Economy',650),(12,5,'Wei Ling Tan','Business',2100),(13,5,'Anna Berg','Premium',1200),
 (14,6,'Hiro Sato','Economy',640),(15,6,'Wei Ling Tan','Business',2050),
 (16,7,'Oliver Grant','Economy',720),(17,7,'Sophie Turner','Premium',1300),(18,7,'Jack Wu','Business',2900),
 (19,8,'Oliver Grant','Economy',700),
 (20,9,'Priya Nair','Business',2400),(21,9,'Omar Haddad','Economy',800),
 (22,10,'Priya Nair','Business',2350),(23,10,'Omar Haddad','Economy',780),
 (24,11,'Lena Fischer','Premium',1900),(25,11,'Max Weber','Economy',950),
 (26,12,'Lena Fischer','Premium',1850),
 (27,13,'Wei Ling Tan','Economy',320),(28,13,'Kenny Lau','Economy',300),(29,13,'Grace Ho','Business',800),
 (30,14,'Kenny Lau','Economy',310),(31,15,'Grace Ho','Business',820),(32,16,'Grace Ho','Business',810),
 (33,17,'Aisha Khan','Economy',1120),(34,17,'Emily Clark','Premium',2300),
 (35,18,'Anna Berg','Premium',1250),(36,19,'Jack Wu','Business',2950),(37,21,'Max Weber','Economy',900);
`
    },

    iot: {
      title: 'IoT Sensors',
      description: 'Environmental sensors in hangars, a cold room and an office, with hourly readings.',
      sql: `
CREATE TABLE devices (id INTEGER PRIMARY KEY, name TEXT, location TEXT, firmware TEXT, installed_on TEXT);
INSERT INTO devices VALUES
 (1,'HX-01','Hangar A','v2.1','2023-11-01'),(2,'HX-02','Hangar A','v2.1','2023-11-01'),
 (3,'HX-03','Hangar B','v2.0','2023-12-15'),(4,'CX-01','Cold Room','v3.0','2024-01-10'),
 (5,'CX-02','Cold Room','v3.0','2024-01-10'),(6,'OX-01','Office','v1.4','2024-02-01');

-- temperature in Celsius, humidity in %, battery in %. temperature is NULL when the sensor failed to read.
CREATE TABLE readings (id INTEGER PRIMARY KEY, device_id INTEGER, ts TEXT, temperature REAL, humidity REAL, battery INTEGER);
INSERT INTO readings (device_id, ts, temperature, humidity, battery) VALUES
 (1,'2024-03-01 00:00:00',22.1,45,98),(1,'2024-03-01 01:00:00',22.4,46,97),(1,'2024-03-01 02:00:00',23.0,47,97),
 (1,'2024-03-01 03:00:00',24.5,48,96),(1,'2024-03-01 04:00:00',26.1,50,95),(1,'2024-03-01 05:00:00',25.0,49,95),
 (2,'2024-03-01 00:00:00',21.8,44,80),(2,'2024-03-01 01:00:00',21.9,44,79),
 (2,'2024-03-01 03:00:00',22.5,45,77),(2,'2024-03-01 04:00:00',NULL,45,76),(2,'2024-03-01 05:00:00',22.9,46,75),
 (3,'2024-03-01 00:00:00',19.5,55,60),(3,'2024-03-01 01:00:00',19.7,56,55),(3,'2024-03-01 02:00:00',20.2,58,49),
 (3,'2024-03-01 03:00:00',20.8,60,42),(3,'2024-03-01 04:00:00',21.5,62,35),(3,'2024-03-01 05:00:00',22.3,63,28),
 (4,'2024-03-01 00:00:00',3.9,80,100),(4,'2024-03-01 01:00:00',4.2,81,100),(4,'2024-03-01 02:00:00',8.7,83,99),
 (4,'2024-03-01 03:00:00',9.1,84,99),(4,'2024-03-01 04:00:00',8.5,82,99),(4,'2024-03-01 05:00:00',4.0,80,98),
 (5,'2024-03-01 00:00:00',4.1,79,90),(5,'2024-03-01 01:00:00',4.0,79,90),(5,'2024-03-01 02:00:00',4.3,80,89),
 (5,'2024-03-01 05:00:00',9.5,85,88),
 (1,'2024-03-02 00:00:00',21.5,44,94),(1,'2024-03-02 12:00:00',27.3,52,93),
 (4,'2024-03-02 00:00:00',4.4,80,98),(4,'2024-03-02 12:00:00',4.6,81,97);
`
    },

    logistics: {
      title: 'Logistics',
      description: 'Warehouses, delivery drivers and shipments.',
      sql: `
CREATE TABLE warehouses (id INTEGER PRIMARY KEY, name TEXT, city TEXT, capacity INTEGER);
INSERT INTO warehouses VALUES (1,'WH-North','Seattle',5000),(2,'WH-South','Dallas',8000),(3,'WH-East','Atlanta',6000),(4,'WH-West','Los Angeles',7000);

CREATE TABLE drivers (id INTEGER PRIMARY KEY, name TEXT, warehouse_id INTEGER, hire_date TEXT, rating REAL);
INSERT INTO drivers VALUES
 (1,'Ray Ortiz',1,'2021-04-01',4.8),(2,'Sara Kim',1,'2022-07-15',4.5),(3,'Tom Hardy',2,'2020-01-20',4.2),
 (4,'Uma Shah',2,'2023-03-10',4.9),(5,'Victor Hugo',3,'2019-09-09',3.9),(6,'Wendy Lo',4,'2022-11-01',4.6),
 (7,'Xavier Ng',4,'2024-02-01',NULL);

-- delivered_date is NULL while a shipment is in transit or if it was returned.
CREATE TABLE shipments (id INTEGER PRIMARY KEY, warehouse_id INTEGER, driver_id INTEGER, destination_city TEXT,
  weight_kg REAL, cost REAL, shipped_date TEXT, delivered_date TEXT, status TEXT);
INSERT INTO shipments VALUES
 (1,1,1,'Portland',120.5,340,'2024-01-03','2024-01-05','delivered'),
 (2,1,2,'Boise',80,410,'2024-01-04','2024-01-08','delivered'),
 (3,2,3,'Houston',300,520,'2024-01-05','2024-01-06','delivered'),
 (4,2,4,'Austin',150,280,'2024-01-07','2024-01-08','delivered'),
 (5,3,5,'Miami',220,600,'2024-01-08','2024-01-14','delivered'),
 (6,4,6,'San Diego',95,210,'2024-01-10','2024-01-11','delivered'),
 (7,1,1,'Spokane',60,190,'2024-01-15','2024-01-16','delivered'),
 (8,2,3,'Denver',410,890,'2024-01-18',NULL,'returned'),
 (9,3,5,'Charlotte',130,330,'2024-01-20','2024-01-22','delivered'),
 (10,4,6,'Phoenix',175,450,'2024-01-25','2024-01-27','delivered'),
 (11,2,4,'Houston',90,240,'2024-02-01','2024-02-02','delivered'),
 (12,1,2,'Portland',200,380,'2024-02-03','2024-02-06','delivered'),
 (13,3,5,'Orlando',310,720,'2024-02-05','2024-02-12','delivered'),
 (14,4,6,'Las Vegas',140,360,'2024-02-08','2024-02-09','delivered'),
 (15,2,3,'Austin',260,410,'2024-02-10','2024-02-11','delivered'),
 (16,1,1,'Boise',75,300,'2024-02-14','2024-02-17','delivered'),
 (17,4,7,'San Diego',50,150,'2024-02-20','2024-02-21','delivered'),
 (18,3,5,'Miami',180,550,'2024-02-22',NULL,'returned'),
 (19,2,4,'Denver',330,760,'2024-02-25','2024-02-28','delivered'),
 (20,1,2,'Seattle',40,90,'2024-03-01','2024-03-01','delivered'),
 (21,4,6,'Phoenix',220,500,'2024-03-02','2024-03-04','delivered'),
 (22,2,3,'Houston',500,700,'2024-03-04',NULL,'in_transit'),
 (23,3,NULL,'Atlanta',30,80,'2024-03-05',NULL,'in_transit'),
 (24,4,7,'Los Angeles',65,110,'2024-03-06',NULL,'in_transit'),
 (25,1,1,'Portland',150,350,'2024-03-07',NULL,'in_transit');
`
    },

    app: {
      title: 'App Analytics',
      description: 'Users of a mobile app, their daily logins and subscription payments.',
      sql: `
CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, signup_date TEXT, country TEXT, plan TEXT);
INSERT INTO users VALUES
 (1,'neo','2024-01-01','SG','pro'),(2,'trinity','2024-01-01','US','free'),(3,'morpheus','2024-01-02','US','pro'),
 (4,'tank','2024-01-02','UK','free'),(5,'niobe','2024-01-03','SG','pro'),(6,'cypher','2024-01-03','UK','free');

-- One row per session; a user can log in more than once on the same day.
CREATE TABLE logins (user_id INTEGER, login_date TEXT);
INSERT INTO logins VALUES
 (1,'2024-01-01'),(1,'2024-01-02'),(1,'2024-01-03'),(1,'2024-01-04'),(1,'2024-01-05'),(1,'2024-01-07'),(1,'2024-01-08'),
 (2,'2024-01-01'),(2,'2024-01-01'),(2,'2024-01-03'),(2,'2024-01-04'),(2,'2024-01-10'),
 (3,'2024-01-02'),(3,'2024-01-03'),(3,'2024-01-04'),(3,'2024-01-06'),(3,'2024-01-07'),(3,'2024-01-08'),(3,'2024-01-09'),
 (4,'2024-01-02'),(4,'2024-01-03'),(4,'2024-01-09'),
 (5,'2024-01-03'),(5,'2024-01-04'),(5,'2024-01-05'),(5,'2024-01-05'),(5,'2024-01-06'),(5,'2024-01-07'),(5,'2024-01-08');

CREATE TABLE payments (id INTEGER PRIMARY KEY, user_id INTEGER, paid_on TEXT, amount REAL);
INSERT INTO payments VALUES
 (1,1,'2024-01-01',9.99),(2,3,'2024-01-02',9.99),(3,5,'2024-01-15',99.00),(4,1,'2024-02-01',9.99),
 (5,3,'2024-02-02',9.99),(6,2,'2024-02-10',4.99),(7,1,'2024-03-01',9.99);
`
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SCHEMAS;
  else root.SCHEMAS = SCHEMAS;
})(this);
