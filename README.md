# Dev Dojo 🥋

A personal practice platform with five tracks. Switch between them with the tabs at the top. Each track has its own progress, timers and reset.

| Track | What you do | Graded by | Content |
|---|---|---|---|
| 🗄️ **SQL** | Write queries against realistic datasets | Real SQLite (WebAssembly) compares your result with the reference | 100 questions + 20 mini-projects |
| 🐍 **Python** | Write functions and classes | Real CPython 3 (Pyodide, WebAssembly) runs hidden test cases | 100 questions + 20 mini-projects |
| 🐳 **Docker & Terraform** | Write Dockerfiles, Compose files, nginx/mosquitto configs, HCL and CLI commands | Acceptance criteria, checked like a strict code review | 20 mini-projects (10 Docker, 10 Terraform) |
| 🔐 **Service Auth & TLS** | Concept quiz: mTLS, PKI, JWT/JWKS, OAuth, SPIFFE, DPoP, zero trust | Single answer or "select all that apply", with explanations | 30 questions |
| 🤖 **AI & Architecture** | Concept quiz: ML basics, LLMs, LangChain/LangGraph, MCP, RAG variants, inference, system and cloud architecture | Single answer or "select all that apply", with explanations | 49 questions |
| 🎩 **Red Hat / OpenShift & Ansible** | Concept quiz for the Red Hat **Customer Success Engineer / Solution Architect** interview: OpenShift vs Kubernetes, multi-tenancy/SCC/RBAC, networking & storage, operators, OpenShift AI (KServe/vLLM, GPU, MIG), Ansible Automation Platform (controller, EE, EDA), GitOps (Argo CD), observability, and secure/air-gapped/regulated design | Single answer or "select all that apply", with explanations | 61 questions + 16 study-note topics |

### 📖 Study Notes

Read-before-you-practise material, reachable from the **📖 Study Notes** button. A table-of-contents reader with teaching notes per track (72 topics, ~92 min total): concepts, worked examples, **Key points** and **Common traps** boxes that map to the actual quiz distractors. The Red Hat track's notes double as a full interview course — guided tutorials, real-world examples, an **interview answer** per topic, and a closing CSE playbook with free hands-on labs and curated video links. Switch tracks inside the reader, then hit **Start the questions →**. The two quiz tracks (Service Auth & TLS, AI & Architecture) are the richest, since reading there most directly lifts your score. You can still jump straight into any track.

### 🧪 Test Lab (every SQL, Python and Docker & Terraform item)

Open it with the **🧪 Test Lab** button. Nothing you do in the lab affects grading.

- **SQL:** a live sandbox copy of the dataset. INSERT, UPDATE, DELETE and CREATE VIEW all persist between runs until you press **Reset data**.
- **Python:** a scratch console. Your editor code is loaded first, then your snippet runs. You see printed output and the value of the last line, like a REPL.
- **Docker & Terraform:** simulators show what the real tool would do with your file, without running anything:
  - Dockerfile: build log, the resulting image (user, ports, CMD) and a stage diagram
  - Compose: startup order, a topology diagram (ports, volumes, networks, depends_on) and a services table
  - Terraform: a `terraform plan` view, input variables, backend settings and a dependency graph
  - nginx: request routing for sample URLs and a topology diagram
  - `.dockerignore`: which files reach the build context
  - mosquitto: simulated client connections
  - Shell commands: what each `docker` or `terraform` command does, with typical output
  - Each simulator also adds review notes flagging common anti-patterns.

### 🗺️ Architecture diagrams

32 system and cloud architecture questions have a diagram beside them showing how the components connect. Scenario diagrams appear up front. "How it works" diagrams, which would give the answer away, appear after you answer.

Shared features:
- **Light pastel UI.** The question is on one side and the editor or answer options on the other (**⇄ Swap** flips them). Panes are resizable.
- **Soft timer per item** (Relaxed, Standard, Interview or Off). It never locks you out; overtime is tracked.
- **Hints, solutions you have to choose to reveal, and plain-English error tips.** Quiz answers unlock after 2 wrong tries.
- **↺ Reset** the current item, one level, questions only, projects only, or a whole track.
- **Progress** is saved in your browser. Export or import all tracks from ⚙ Settings.
- Everything runs in the browser. Runaway SQL or Python is stopped after 8–10 seconds by killing its worker.

## Real-world verification

The Docker, Compose, nginx, mosquitto and Terraform reference solutions have been run through real tools: `docker build`/`run`, `docker compose up`, live nginx and mosquitto, hadolint and Checkov. The quizzes were fact-checked against current specs. See [docs/dry-run-report.md](docs/dry-run-report.md).

## Hosted version

The app is deployed on Vercel from this repository's default branch, and every push redeploys it. The Vercel build runs `node scripts/validate.js`, so a broken question fails the deploy instead of going live. Progress is stored in each browser, not on a server.

## Run it locally (HTTPS on localhost)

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
| Project | 45–120 min | 68–180 min            | 27–72 min        |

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

### Mini-projects

| # | Level | Project | Dataset |
|---|---|---|---|
| 101 | Beginner | HR Onboarding Report | Company HR |
| 102 | Beginner | Store Catalogue Audit | Online Shop |
| 103 | Beginner | Flight Ops Daily Brief | Airline Ops |
| 104 | Beginner | Customer Data Cleanup (UPDATE/DELETE) | Online Shop |
| 105 | Beginner | Sales Dashboard | Online Shop |
| 106 | Intermediate | Sensor Health Check | IoT Sensors |
| 107 | Intermediate | Delivery Network Review | Logistics |
| 108 | Intermediate | Project Staffing & Budget | Company HR |
| 109 | Intermediate | Passenger Loyalty Program | Airline Ops |
| 110 | Intermediate | Subscription Revenue | App Analytics |
| 111 | Intermediate | Engagement Analytics | App Analytics |
| 112 | Intermediate | Referral Programme ROI | Online Shop |
| 113 | Advanced | Hangar Climate Report | IoT Sensors |
| 114 | Advanced | Fleet Maintenance Planner | Airline Ops |
| 115 | Advanced | Payroll Restructure (UPDATE/VIEW/TABLE) | Company HR |
| 116 | Advanced | Order Fulfilment SLA | Online Shop |
| 117 | Advanced | Route Network Analysis | Airline Ops |
| 118 | Expert | Cold-Chain Compliance Audit | IoT Sensors |
| 119 | Expert | Customer Lifetime Value | Online Shop |
| 120 | Expert | Capstone: Logistics Scorecard | Logistics |

Each task runs on a fresh copy of the data. In write tasks, end your submission with a `SELECT` that shows the result.

## Project layout

```
server.js                 HTTPS static server, no dependencies
public/index.html         App shell
public/js/questions.js    SQL questions          public/js/projects.js         SQL mini-projects
public/js/py-questions.js Python questions       public/js/py-projects.js      Python mini-projects
public/js/devops-projects.js  Docker & Terraform projects (acceptance criteria as regex checks)
public/js/quizzes.js      Security + AI quizzes
public/js/py-worker.js    Pyodide worker         public/js/py-harness.js       Python test harness
public/js/study-notes.js  Study Notes content (pre-reading per track)
public/js/config-checker.js   Acceptance-criteria checker
public/js/simulators.js   Test-Lab simulators for Docker / Compose / Terraform / nginx / shell
public/js/diagram.js      SVG architecture-diagram renderer
public/js/quiz-diagrams.js    Diagrams attached to architecture questions
public/js/schemas.js      Datasets (CREATE TABLE + INSERT)
public/js/grader.js       Compares your result with the expected result
public/js/sql-worker.js   Runs SQL in a Web Worker and stops runaway queries after 8 s
public/js/app.js          UI logic
public/vendor/            sql.js (SQLite WASM), Pyodide (CPython WASM), js-yaml and CodeMirror 5, bundled so the app works offline
scripts/validate.js       Validates every track: runs all SQL and Python solutions, checks DevOps criteria and quiz structure (also the Vercel build step)
vercel.json               Vercel static hosting config
```

## Adding questions

Append an `add({...})` entry to `public/js/questions.js` with the fields `id`, `title`, `difficulty`, `schema`, `tags`, `prompt`, `columns`, `hint`, `solution` and `ordered`. Then run:

```bash
npm run validate
```
