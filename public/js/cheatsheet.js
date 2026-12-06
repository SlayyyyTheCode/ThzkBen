window.CHEATSHEETS = {};
window.CHEATSHEETS.sql = `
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

window.CHEATSHEETS.python = `
<section><h3>1 · Basics</h3>
<pre>name = "Ben"; n = 42; x = 3.14; ok = True; nothing = None
f"Hello {name}, {n:>5} {x:.2f}"      # f-strings + format specs
type(x), isinstance(n, int)
7 // 2 == 3;  7 % 2 == 1;  2 ** 10 == 1024</pre></section>
<section><h3>2 · Control flow</h3>
<pre>if a > b: ...
elif a == b: ...
else: ...
for i, item in enumerate(items): ...
for a, b in zip(xs, ys): ...
while cond: ...   # break / continue
value = x if cond else y</pre></section>
<section><h3>3 · Lists, dicts, sets</h3>
<pre>xs = [3, 1, 2]; xs.append(4); xs.sort(); sorted(xs, key=len, reverse=True)
xs[0], xs[-1], xs[1:3], xs[::-1]
d = {"a": 1}; d.get("b", 0); d.setdefault("k", []).append(1)
for k, v in d.items(): ...
s = {1, 2}; s | t, s & t, s - t
[x * 2 for x in xs if x > 1]          # list comprehension
{k: v for k, v in pairs}              # dict comprehension</pre></section>
<section><h3>4 · Functions & classes</h3>
<pre>def area(w, h=1, *args, **kwargs):
    """Docstring."""
    return w * h
square = lambda x: x * x

class Stack:
    def __init__(self):
        self.items = []
    def __len__(self):
        return len(self.items)</pre></section>
<section><h3>5 · Errors</h3>
<pre>try:
    n = int(s)
except ValueError as e:
    n = 0
finally:
    ...
raise ValueError("bad input")</pre></section>
<section><h3>6 · Standard library power tools</h3>
<pre>from collections import Counter, defaultdict, deque, OrderedDict
Counter("banana").most_common(2)
from itertools import groupby, permutations, combinations, accumulate
import heapq; heapq.heappush(h, x); heapq.heappop(h)  # min-heap
import re; re.findall(r"\\d+", s); re.fullmatch(p, s)
import json, csv, io, math, statistics, functools
@functools.lru_cache(maxsize=None)   # memoise</pre></section>
<section><h3>7 · Generators & decorators</h3>
<pre>def count_up(n):
    for i in range(n):
        yield i            # lazy

def logged(fn):
    @functools.wraps(fn)
    def wrapper(*a, **kw):
        return fn(*a, **kw)
    return wrapper</pre></section>
<section><h3>8 · Habits for this platform</h3>
<ul><li><b>return</b> values — tests check return values, not printed output.</li>
<li>Use 4-space indentation consistently.</li>
<li><code>print()</code> freely while debugging; output shows under "Printed output".</li>
<li>Only the standard library is available.</li></ul></section>
`;

window.CHEATSHEETS.devops = `
<section><h3>Dockerfile essentials</h3>
<pre>FROM python:3.12-slim AS build      # pin versions, name stages
WORKDIR /app
COPY requirements.txt .             # deps first = better caching
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
ENV PYTHONUNBUFFERED=1
ARG VERSION=dev                     # build-time only
RUN useradd --uid 10001 app
USER 10001                          # never run as root
EXPOSE 8000                         # documentation only
HEALTHCHECK CMD curl -f http://localhost:8000/health || exit 1
CMD ["python", "main.py"]           # exec form = proper signals</pre></section>
<section><h3>Multi-stage & size</h3>
<pre>FROM golang:1.22 AS build
RUN CGO_ENABLED=0 go build -o /out/app .
FROM gcr.io/distroless/static-debian12
COPY --from=build /out/app /app
ENTRYPOINT ["/app"]

RUN apt-get update && apt-get install -y --no-install-recommends curl \\
 && rm -rf /var/lib/apt/lists/*      # same layer!</pre></section>
<section><h3>Docker CLI</h3>
<pre>docker build -t app:1.0 --build-arg VERSION=1.0 .
docker run -d --name app -p 8080:80 --env-file .env app:1.0
docker ps · docker logs -f app · docker exec -it app sh
docker images · docker history app:1.0 · docker stats --no-stream
docker compose up -d --build · docker compose logs -f svc
docker compose --profile debug up · docker compose down -v</pre></section>
<section><h3>Compose</h3>
<pre>services:
  web:
    build: { context: ., target: prod }
    ports: ["8000:8000"]
    environment: { DATABASE_URL: postgresql://app:\${PW}@db:5432/app }
    depends_on: { db: { condition: service_healthy } }
    restart: unless-stopped
  db:
    image: postgres:16
    volumes: [db-data:/var/lib/postgresql/data]
    healthcheck: { test: ["CMD-SHELL", "pg_isready"], interval: 5s }
volumes: { db-data: {} }</pre></section>
<section><h3>Terraform language</h3>
<pre>terraform { required_providers { aws = { source = "hashicorp/aws", version = "~> 5.0" } } }
provider "aws" { region = var.region }
variable "env" { type = string  validation { condition = contains(["dev","prod"], var.env)  error_message = "..." } }
locals { tags = { Env = var.env } }
resource "aws_s3_bucket" "b" { bucket = "\${var.env}-data"  tags = local.tags }
data "aws_ami" "al" { most_recent = true  owners = ["amazon"] }
output "arn" { value = aws_s3_bucket.b.arn }
module "net" { source = "./modules/net"  cidr = "10.0.0.0/16" }</pre></section>
<section><h3>Terraform patterns</h3>
<pre>count = length(var.azs)            # aws_subnet.x[count.index]
for_each = var.services            # each.key / each.value
dynamic "ingress" { for_each = var.ports  content { from_port = ingress.value } }
{ for k, v in module.app : k => v.url }
lifecycle { prevent_destroy = true  create_before_destroy = true  ignore_changes = [tags] }
moved { from = aws_instance.web  to = aws_instance.app }</pre></section>
<section><h3>Terraform CLI</h3>
<pre>terraform init [-migrate-state] · fmt -recursive · validate
terraform plan -var-file=prod.tfvars -out=tfplan · apply tfplan
terraform state list · state mv A B · force-unlock ID
terraform workspace new prod · workspace select prod</pre></section>
`;

window.CHEATSHEETS.security = `
<section><h3>Transport</h3><ul>
<li><b>TLS</b> — encrypts and authenticates a connection: confidentiality, integrity, server identity.</li>
<li><b>mTLS</b> — both sides present certificates; the basis of workload-to-workload auth.</li>
<li><b>TLS 1.3</b> — 1-RTT, forward secrecy always (ECDHE), encrypted certificate, AEAD ciphers only.</li>
<li><b>Forward secrecy</b> — ephemeral keys; stealing the server key later can't decrypt old traffic.</li>
<li><b>SNI / ECH</b> — the hostname in ClientHello; ECH encrypts it.</li></ul></section>
<section><h3>PKI</h3><ul>
<li><b>CA</b> signs certificates; clients trust chains up to roots in their trust store.</li>
<li><b>Chain</b> — server must send leaf + intermediates.</li>
<li><b>SAN</b> — names a certificate is valid for (CN is legacy).</li>
<li><b>Revocation</b> — CRL, OCSP, OCSP stapling; or just use short-lived certs.</li>
<li><b>Pinning</b> — restrict accepted keys; risky on rotation.</li></ul></section>
<section><h3>Tokens</h3><ul>
<li><b>JWT</b> — header.payload.signature (base64url, not encrypted). Check sig, alg allow-list, exp/nbf, iss, aud.</li>
<li><b>JWKS</b> — published public keys, chosen by <code>kid</code>; rotate with overlap.</li>
<li><b>Bearer</b> — possession = access. <b>DPoP / RFC 8705</b> bind tokens to a client key.</li>
<li><b>OAuth 2.0 Client Credentials</b> — machine-to-machine; prefer private_key_jwt or mTLS client auth.</li>
<li><b>Token Exchange (RFC 8693)</b> — swap a token for one scoped to the next audience.</li></ul></section>
<section><h3>Workload identity</h3><ul>
<li><b>SPIFFE ID</b> — <code>spiffe://trust-domain/path</code>; <b>SVID</b> = X.509 or JWT carrying it.</li>
<li><b>SPIRE</b> — attests nodes/workloads, issues and rotates SVIDs.</li>
<li><b>Service mesh</b> — sidecars or node proxies do mTLS and identity-based authorization.</li>
<li><b>OIDC federation</b> — CI/cloud workloads swap a signed identity token for cloud credentials; always restrict <code>sub</code> and <code>aud</code>.</li></ul></section>
<section><h3>Principles</h3><ul>
<li>Zero trust: never trust the network; authenticate and authorize every call.</li>
<li>Short-lived, per-workload credentials; automate rotation.</li>
<li>Least privilege; audience-scoped tokens; secrets in a manager, never in git/images.</li></ul></section>
`;

window.CHEATSHEETS.ai = `
<section><h3>ML fundamentals</h3><ul>
<li><b>Supervised</b> (labels) vs <b>unsupervised</b> (structure) vs <b>reinforcement</b> (rewards).</li>
<li><b>Overfitting</b> — high variance; fix with more data, regularisation, early stopping.</li>
<li><b>Splits</b> — train / validation (tuning) / test (final, untouched).</li>
<li><b>Metrics</b> — precision TP/(TP+FP), recall TP/(TP+FN), F1, ROC-AUC, PR-AUC for imbalance.</li></ul></section>
<section><h3>LLM concepts</h3><ul>
<li><b>Tokens</b>, <b>context window</b>, <b>temperature</b>, top-p.</li>
<li><b>Embeddings</b> — vectors; compare with cosine/dot product.</li>
<li><b>Attention</b> — softmax(QKᵀ/√d)V. <b>KV cache</b> speeds decoding.</li>
<li><b>Fine-tuning</b> (weights; LoRA) vs <b>RAG</b> (context) vs <b>prompting</b>.</li>
<li><b>Quantisation</b> — fewer bits per weight; less memory, small quality loss.</li></ul></section>
<section><h3>RAG patterns</h3><ul>
<li><b>Naive</b> — chunk → embed → top-k → generate.</li>
<li><b>Hybrid</b> — BM25 + dense, fused (RRF). <b>Reranking</b> — cross-encoder on top-k.</li>
<li><b>Multi-query / RAG-Fusion</b>, <b>HyDE</b>, <b>parent-document</b> (small-to-big).</li>
<li><b>GraphRAG</b> — entity graph + community summaries for global questions.</li>
<li><b>Agentic RAG</b> — the agent decides what/when to retrieve. <b>CRAG</b> grades and corrects retrieval; <b>Self-RAG</b> reflects with special tokens.</li>
<li><b>Eval</b> — faithfulness, answer relevance, context precision and recall.</li></ul></section>
<section><h3>Frameworks</h3><ul>
<li><b>LangChain LCEL</b> — <code>prompt | llm | parser</code>; Runnables with invoke/stream/batch.</li>
<li><b>LangGraph</b> — StateGraph, nodes, (conditional) edges, reducers (<code>add_messages</code>), checkpointers, interrupts.</li>
<li><b>LlamaIndex</b> — data connectors, indexes, query engines.</li>
<li><b>MCP</b> — standard protocol: servers expose tools, resources and prompts to AI apps.</li>
<li><b>vLLM</b> — PagedAttention, continuous batching, prefix caching.</li></ul></section>
<section><h3>System design</h3><ul>
<li><b>CAP / PACELC</b>; caching (TTL, keys, semantic cache risks).</li>
<li>Queues: at-least-once → idempotent consumers; outbox pattern.</li>
<li>Idempotency keys, retries with backoff + jitter, circuit breakers, rate limits.</li>
<li>Observability: traces, metrics, logs; eval suites for LLM features.</li>
<li>LLM security: prompt injection, least-privilege tools, human approval for side effects.</li></ul></section>
`;
