# SQL Dojo 🥋

A personal SQL practice platform built for learning from zero. You get a question on one side and a SQL editor on the other. Press **Submit** and your query is graded against a reference answer.

- **100 questions** in four levels: 35 Easy, 35 Medium, 20 Hard and 10 Extreme. They are LeetCode-style and use 6 realistic datasets: Company HR, Online Shop, Airline Ops, IoT Sensors, Logistics and App Analytics.
- **Real SQL engine in the browser.** SQLite is compiled to WebAssembly, so there is no database to install. Each run gets a fresh copy of the data, so a `DELETE` can't break anything.
- **Soft timer per question.** It never locks you out. When time runs out it switches to overtime. You can pause it, add 5 minutes or turn it off.
- **Learning aids:** a hint for each question, a reference solution you have to choose to reveal, an "expected output" view after a wrong answer, plain-English explanations of common errors, a schema browser with sample rows, autocomplete and a cheat sheet.
- Progress, code and timers are saved in your browser (localStorage). You can export or import them from Settings.

## Run it (HTTPS on localhost)

You need **Node.js 18+** and **OpenSSL**. OpenSSL comes with macOS and Linux, and with Git for Windows. There is nothing to `npm install`.

```bash
npm start
```

Then open **https://localhost:8443**.

On first start the server creates a self-signed certificate in `certs/`. Your browser will warn about it once: choose *Advanced → Proceed to localhost*.

To get a trusted padlock with no warning, use [mkcert](https://github.com/FiloSottile/mkcert) instead:

```bash
mkcert -install
```

```bash
mkcert -cert-file certs/localhost.pem -key-file certs/localhost-key.pem localhost 127.0.0.1 ::1
```

To use a different port:

```bash
PORT=9443 npm start
```

## Timer targets

| Level   | Standard | Relaxed (default, 1.5×) | Interview (0.6×) |
|---------|---------:|------------------------:|-----------------:|
| Easy    | 10 min   | 15 min                  | 6 min            |
| Medium  | 20 min   | 30 min                  | 12 min           |
| Hard    | 35 min   | 53 min                  | 21 min           |
| Extreme | 50 min   | 75 min                  | 30 min           |

Start on Relaxed. Move to Standard once Easy questions feel routine, and use Interview pace for mock interviews.

## Keyboard shortcuts

| Keys | Action |
|---|---|
| `Ctrl/Cmd + Enter` | Run the query (or only the selected text) |
| `Ctrl/Cmd + Shift + Enter` | Submit |
| `Ctrl + Space` | Autocomplete tables and columns |
| `Alt + L` | Open the question list |
| `Alt + ← / →` | Previous or next question |

## How grading works

Your final `SELECT` is compared with the reference solution's output:

- Column **names are ignored**, but the column count and order must match.
- Row order is ignored unless the question says the order matters.
- Numbers are compared to 2 decimal places. Numeric text such as `'2019'` counts as equal to the number `2019`.

## Curriculum map

| # | Level | Concepts |
|---|---|---|
| 1–35 | Easy | SELECT, WHERE, DISTINCT, ORDER BY, LIMIT/OFFSET, NULL, LIKE/IN/BETWEEN, aggregates, GROUP BY, HAVING, CASE, COALESCE, your first JOINs, dates |
| 36–70 | Medium | LEFT/self/anti joins, subqueries, correlated subqueries, NOT EXISTS, UNION, pivots with CASE, ROW_NUMBER, DENSE_RANK |
| 71–90 | Hard | CTEs, LAG, running totals, window frames, gaps & islands, retention, recursive CTEs (hierarchies, time series), Pareto |
| 91–100 | Extreme | Median without MEDIAN, sensor breach detection, market basket, rolling distinct counts, cohort retention, fleet utilisation, graph path-finding, referral trees, RFM segmentation |

## Project layout

```
server.js                 HTTPS static server, no dependencies
public/index.html         App shell
public/js/questions.js    The question bank (add questions here)
public/js/schemas.js      Datasets (CREATE TABLE + INSERT)
public/js/grader.js       Compares your result with the expected result
public/js/sql-worker.js   Runs SQL in a Web Worker and stops runaway queries after 8 s
public/js/app.js          UI logic
public/vendor/            sql.js (SQLite WASM) and CodeMirror 5, bundled so the app works offline
scripts/validate.js       Runs every reference solution as a sanity check
```

## Adding questions

Append an `add({...})` entry to `public/js/questions.js` with the fields `id`, `title`, `difficulty`, `schema`, `tags`, `prompt`, `columns`, `hint`, `solution` and `ordered`. Then run:

```bash
npm run validate
```
