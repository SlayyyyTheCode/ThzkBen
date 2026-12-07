/*
 * Architecture diagrams for quiz questions (rendered by diagram.js).
 * after: true  -> the diagram explains the answer, so it is shown only once the question is answered/revealed.
 * after: false -> the diagram describes the scenario and is shown up front, beside the question.
 */
(function (root) {
  const N = (id, label, kind, c, r, sub) => ({ id, label, kind, c, r, sub });
  const E = (a, b, label, o = {}) => Object.assign({ a, b, label }, o);
  const D = {};

  /* ------------------------------ Security ------------------------------ */
  D.mtls = { after: true, caption: 'Mutual TLS: both workloads hold certificates from a CA they both trust, and each verifies the other during the handshake.',
    nodes: [N('ca', 'Internal CA', 'ca', 1, 0, 'trust anchor'), N('a', 'orders', 'service', 0, 1, 'cert: orders'), N('b', 'payments', 'service', 2, 1, 'cert: payments')],
    edges: [E('ca', 'a', 'issues cert', { dash: true }), E('ca', 'b', 'issues cert', { dash: true }), E('a', 'b', 'mTLS: both verify', { both: true, flow: true })] };
  D.clientCreds = { after: true, caption: 'OAuth 2.0 Client Credentials: A authenticates as itself, gets a token whose audience is B, and B verifies it with the issuer\'s published keys.',
    nodes: [N('a', 'Service A', 'service', 0, 1), N('as', 'Auth server', 'idp', 1, 0, 'token endpoint'), N('b', 'Service B', 'service', 2, 1, 'verifies aud = B')],
    edges: [E('a', 'as', 'client creds ⇄ token', { both: true }), E('a', 'b', 'Bearer token', { flow: true }), E('b', 'as', 'JWKS (public keys)', { dash: true })] };
  D.mesh = { after: true, caption: 'Service mesh: apps talk plain HTTP to their local proxy; proxies do mTLS with certificates issued and rotated by the mesh CA.',
    groups: [{ label: 'Pod A', c1: 0, r1: 0, c2: 1, r2: 0 }, { label: 'Pod B', c1: 2, r1: 0, c2: 3, r2: 0 }],
    nodes: [N('appa', 'App A', 'service', 0, 0), N('pa', 'Envoy proxy', 'security', 1, 0, 'sidecar'), N('pb', 'Envoy proxy', 'security', 2, 0, 'sidecar'), N('appb', 'App B', 'service', 3, 0), N('ca', 'Mesh CA', 'ca', 1.5, 1.3, 'istiod')],
    edges: [E('appa', 'pa', 'localhost'), E('pa', 'pb', 'mTLS', { flow: true }), E('pb', 'appb', 'localhost'), E('ca', 'pa', 'certs', { dash: true }), E('ca', 'pb', 'certs', { dash: true })] };
  D.spiffe = { after: true, caption: 'SPIRE: the agent attests the workload, then hands it a short-lived SVID carrying its SPIFFE ID. No shared secrets.',
    nodes: [N('w', 'payments-api', 'service', 0, 0, 'spiffe://prod.acme/…'), N('ag', 'SPIRE agent', 'security', 1, 0, 'on each node'), N('sv', 'SPIRE server', 'ca', 2, 0, 'signs SVIDs'), N('k8s', 'Kubernetes API', 'external', 1, 1, 'pod / SA facts')],
    edges: [E('w', 'ag', 'Workload API'), E('ag', 'sv', 'node attestation ⇄ SVIDs', { both: true }), E('ag', 'k8s', 'workload attestation', { dash: true })] };
  D.tokenExchange = { after: false, caption: 'The scenario: a user\'s token is minted for the gateway (aud = gateway). The gateway now needs to call Orders on the user\'s behalf.',
    nodes: [N('u', 'User', 'client', 0, 1), N('gw', 'API Gateway', 'gateway', 1, 1, 'token aud=gateway'), N('o', 'Orders', 'service', 2, 1, 'expects aud=orders'), N('as', 'Authorization server', 'idp', 1, 0)],
    edges: [E('u', 'gw', 'user access token', { flow: true }), E('gw', 'o', 'call on behalf of user ?')] };
  D.ciOidc = { after: false, caption: 'The setup in the question: GitHub signs an OIDC token for the workflow; AWS STS checks the role\'s trust policy (currently aud only) and returns temporary credentials.',
    nodes: [N('gh', 'GitHub Actions', 'service', 0, 1, 'your workflow'), N('oidc', 'GitHub OIDC issuer', 'idp', 0, 0, 'token.actions…'), N('sts', 'AWS STS', 'security', 1, 1), N('role', 'Deploy role', 'security', 2, 1, 'trust: aud only'), N('acct', 'Your AWS account', 'external', 3, 1)],
    edges: [E('gh', 'oidc', 'request JWT'), E('gh', 'sts', 'AssumeRoleWithWebIdentity', { flow: true }), E('sts', 'role', 'check trust policy'), E('role', 'acct', 'deploy')] };
  D.lbXfcc = { after: false, caption: 'mTLS ends at the load balancer; the backend learns the client identity only from a header. Ask yourself who else could send that header.',
    nodes: [N('c', 'Client', 'client', 0, 0, 'client certificate'), N('lb', 'Load balancer', 'lb', 1, 0, 'terminates mTLS'), N('be', 'Backend', 'service', 2, 0, 'reads XFCC header'), N('pod', 'Another pod', 'container', 1, 1, 'inside the network')],
    edges: [E('c', 'lb', 'mTLS', { flow: true }), E('lb', 'be', 'HTTP + XFCC header'), E('pod', 'be', 'direct request?', { dash: true, color: 'red' })] };
  D.dpop = { after: true, caption: 'Sender-constrained tokens: the token is bound to the client\'s key (cnf claim). A thief with only the token can\'t produce the per-request proof.',
    nodes: [N('c', 'Client', 'client', 0, 1, 'holds private key'), N('as', 'Auth server', 'idp', 1, 0), N('api', 'Resource API', 'service', 2, 1, 'checks proof ↔ cnf'), N('t', 'Attacker', 'client', 1, 2, 'stolen token only')],
    edges: [E('c', 'as', 'DPoP proof ⇄ bound token', { both: true }), E('c', 'api', 'token + proof', { flow: true }), E('t', 'api', 'token, no proof ✗', { dash: true, color: 'red' })] };
  D.zeroTrust = { after: false, caption: 'The estate to secure: two Kubernetes clusters and a legacy VM fleet, with calls crossing all three.',
    groups: [{ label: 'Cluster A (Kubernetes)', c1: 0, r1: 0, c2: 1, r2: 0 }, { label: 'Cluster B (Kubernetes)', c1: 2, r1: 0, c2: 3, r2: 0 }, { label: 'Legacy VM fleet', c1: 2, r1: 1, c2: 3, r2: 1, tone: 'warm' }],
    nodes: [N('web', 'web', 'service', 0, 0), N('orders', 'orders', 'service', 1, 0), N('pay', 'payments', 'service', 2, 0), N('ledger', 'ledger', 'service', 3, 0), N('bill', 'billing', 'container', 2.5, 1, 'VM, no Kubernetes')],
    edges: [E('web', 'orders', 'user request'), E('orders', 'pay', 'cross-cluster', { flow: true }), E('pay', 'ledger', ''), E('pay', 'bill', 'invoice')] };

  /* ------------------------------ AI & architecture ------------------------------ */
  D.ragBasic = { after: true, caption: 'Retrieval-Augmented Generation: retrieve relevant chunks at question time, then generate with them in the prompt.',
    nodes: [N('u', 'User', 'client', 0, 1), N('app', 'RAG app', 'service', 1, 1), N('emb', 'Embedding model', 'model', 2, 0), N('vdb', 'Vector DB', 'vector', 3, 0, 'top-k chunks'), N('docs', 'Documents', 'storage', 3, 1.4, 'chunked offline'), N('llm', 'LLM', 'llm', 2, 2)],
    edges: [E('u', 'app', 'question'), E('app', 'emb', 'embed query'), E('emb', 'vdb', 'similarity search', { flow: true }), E('docs', 'vdb', 'index', { dash: true }), E('app', 'llm', 'question + chunks', { flow: true })] };
  D.langgraph = { after: true, caption: 'A LangGraph agent loop: a conditional edge either routes to tools (and back) or ends.',
    nodes: [N('s', 'START', 'doc', 0, 1), N('ag', 'agent node', 'llm', 1, 1, 'calls the model'), N('tl', 'tools node', 'tool', 2, 0, 'runs tool calls'), N('e', 'END', 'doc', 2, 2)],
    edges: [E('s', 'ag', ''), E('ag', 'tl', 'has tool calls'), E('tl', 'ag', 'results', { dash: true }), E('ag', 'e', 'final answer')] };
  D.toolCalling = { after: true, caption: 'Tool calling: the model only proposes calls; your application executes them and returns results.',
    nodes: [N('u', 'User', 'client', 0, 1), N('app', 'Your app', 'service', 1, 1, 'enforces permissions'), N('llm', 'LLM', 'llm', 2, 0), N('tool', 'Weather API', 'tool', 2, 2)],
    edges: [E('u', 'app', 'question'), E('app', 'llm', 'schemas ⇄ tool_call JSON', { both: true }), E('app', 'tool', 'execute ⇄ result', { both: true, flow: true })] };
  D.hybrid = { after: true, caption: 'Hybrid search: keyword and dense retrieval run in parallel and their rankings are fused.',
    nodes: [N('q', 'Query', 'client', 0, 1, '"PN-7731-B torque"'), N('bm', 'Keyword index', 'db', 1, 0, 'BM25'), N('dv', 'Vector index', 'vector', 1, 2, 'dense'), N('f', 'Fusion', 'service', 2, 1, 'RRF'), N('llm', 'LLM', 'llm', 3, 1)],
    edges: [E('q', 'bm', 'exact terms'), E('q', 'dv', 'meaning'), E('bm', 'f', 'ranked list'), E('dv', 'f', 'ranked list'), E('f', 'llm', 'best chunks', { flow: true })] };
  D.rerank = { after: true, caption: 'Two-stage retrieval: a cheap, wide first pass, then an accurate cross-encoder on the short list.',
    nodes: [N('q', 'Query', 'client', 0, 0), N('r', 'Retriever', 'vector', 1, 0, 'top 50 (fast)'), N('x', 'Cross-encoder', 'model', 2, 0, 'rerank → top 5'), N('llm', 'LLM', 'llm', 3, 0)],
    edges: [E('q', 'r', ''), E('r', 'x', '50 candidates'), E('x', 'llm', '5 best', { flow: true })] };
  D.mcp = { after: true, caption: 'Model Context Protocol: one client in the AI app speaks a standard protocol to many servers, each wrapping a system.',
    nodes: [N('h', 'AI app (host)', 'agent', 0, 1, 'MCP client'), N('s1', 'GitHub server', 'tool', 1.6, 0), N('s2', 'Postgres server', 'tool', 1.6, 1), N('s3', 'Files server', 'tool', 1.6, 2),
      N('x1', 'GitHub API', 'external', 2.8, 0), N('x2', 'Postgres', 'db', 2.8, 1), N('x3', 'Local disk', 'storage', 2.8, 2)],
    edges: [E('h', 's1', 'JSON-RPC', { both: true }), E('h', 's2', 'JSON-RPC', { both: true }), E('h', 's3', 'JSON-RPC', { both: true }), E('s1', 'x1', ''), E('s2', 'x2', ''), E('s3', 'x3', '')] };
  D.semanticCache = { after: false, caption: 'The design in question: queries are embedded and compared with past queries; close matches return the stored answer without calling the LLM.',
    nodes: [N('u', 'User', 'client', 0, 1), N('app', 'Chat API', 'service', 1, 1), N('emb', 'Embed query', 'model', 2, 0), N('c', 'Semantic cache', 'cache', 3, 0, 'similarity ≥ 0.92'), N('llm', 'LLM', 'llm', 2.5, 2, 'on cache miss')],
    edges: [E('u', 'app', '"Cancel my order"'), E('app', 'emb', ''), E('emb', 'c', 'nearest past query'), E('c', 'app', 'hit → cached answer', { dash: true }), E('app', 'llm', 'miss', { flow: true })] };
  D.queueIdem = { after: false, caption: 'The pipeline: the queue may deliver the same message more than once (retries, rebalances, consumer crashes).',
    nodes: [N('p', 'Order service', 'service', 0, 0), N('q', 'Queue', 'queue', 1, 0, 'at-least-once'), N('c', 'Billing consumer', 'service', 2, 0), N('db', 'Payments DB', 'db', 3, 0)],
    edges: [E('p', 'q', 'publish OrderPlaced'), E('q', 'c', 'deliver (may repeat)', { flow: true }), E('c', 'db', 'charge customer')] };
  D.hyde = { after: true, caption: 'HyDE: search with the embedding of a hypothetical answer, then generate from the real passages found.',
    nodes: [N('q', 'Question', 'client', 0, 1), N('g1', 'LLM', 'llm', 1, 0, 'writes fake answer'), N('e', 'Embed it', 'model', 2, 0), N('v', 'Vector DB', 'vector', 3, 0), N('g2', 'LLM', 'llm', 3, 1.6, 'answer from real docs')],
    edges: [E('q', 'g1', ''), E('g1', 'e', 'hypothetical doc'), E('e', 'v', 'search', { flow: true }), E('v', 'g2', 'real passages'), E('q', 'g2', 'question', { dash: true })] };
  D.multiQuery = { after: true, caption: 'Multi-query / RAG-Fusion: several phrasings, several searches, one fused ranking.',
    nodes: [N('q', 'Question', 'client', 0, 1), N('rw', 'Query rewriter', 'llm', 1, 1), N('v1', 'Search variant 1', 'vector', 2, 0), N('v2', 'Search variant 2', 'vector', 2, 1), N('v3', 'Search variant 3', 'vector', 2, 2), N('f', 'Rank fusion', 'service', 3, 1, 'RRF')],
    edges: [E('q', 'rw', ''), E('rw', 'v1', ''), E('rw', 'v2', ''), E('rw', 'v3', ''), E('v1', 'f', ''), E('v2', 'f', ''), E('v3', 'f', '')] };
  D.parentDoc = { after: true, caption: 'Small-to-big: precise matching on small chunks, rich context from their parent sections.',
    nodes: [N('q', 'Question', 'client', 0, 0), N('ci', 'Small-chunk index', 'vector', 1, 0, 'sentence-level'), N('ps', 'Parent store', 'storage', 2, 0, 'full sections'), N('llm', 'LLM', 'llm', 3, 0)],
    edges: [E('q', 'ci', 'match'), E('ci', 'ps', 'parent id'), E('ps', 'llm', 'whole section', { flow: true })] };
  D.graphRag = { after: true, caption: 'GraphRAG: an LLM builds an entity graph, clusters it into communities and summarises them, enabling corpus-wide answers.',
    nodes: [N('d', '3,000 reports', 'storage', 0, 1), N('x', 'Extract entities', 'llm', 1, 1, '+ relationships'), N('kg', 'Knowledge graph', 'db', 2, 0), N('cm', 'Communities', 'service', 2, 2, 'LLM summaries'), N('q', 'Global question', 'agent', 3, 1)],
    edges: [E('d', 'x', ''), E('x', 'kg', ''), E('kg', 'cm', 'cluster'), E('cm', 'q', 'map-reduce answer', { flow: true }), E('kg', 'q', 'local search', { dash: true })] };
  D.agenticRag = { after: true, caption: 'Agentic RAG: retrieval becomes a decision. The agent picks sources, iterates and checks if it knows enough.',
    nodes: [N('u', 'User', 'client', 0, 1), N('ag', 'Agent', 'agent', 1, 1, 'plan → act → check'), N('t1', 'Docs search', 'vector', 2, 0), N('t2', 'SQL tool', 'db', 2, 1), N('t3', 'Web / API', 'external', 2, 2)],
    edges: [E('u', 'ag', 'question'), E('ag', 't1', '', { both: true }), E('ag', 't2', '', { both: true }), E('ag', 't3', '', { both: true })] };
  D.checkpoints = { after: true, caption: 'Checkpointers save graph state after every step, keyed by thread_id. That is what makes resume, human-in-the-loop and time travel possible.',
    nodes: [N('s', 'START', 'doc', 0, 0), N('ag', 'agent', 'llm', 1, 0), N('hr', 'human review', 'client', 2, 0, 'interrupt'), N('e', 'END', 'doc', 3, 0), N('ck', 'Checkpointer', 'db', 1.5, 1.3, 'state per thread_id')],
    edges: [E('s', 'ag', ''), E('ag', 'hr', ''), E('hr', 'e', 'approved'), E('ag', 'ck', 'save', { dash: true }), E('hr', 'ck', 'save / resume', { dash: true, both: true })] };
  D.vllm = { after: false, caption: 'The serving stack: many concurrent users share one model replica on a GPU whose memory holds the weights plus every active sequence\'s KV cache.',
    nodes: [N('c', 'Many users', 'client', 0, 0), N('api', 'OpenAI-style API', 'gateway', 1, 0), N('s', 'Inference server', 'service', 2, 0, 'scheduler'), N('g', 'GPU', 'model', 3, 0, 'weights + KV cache')],
    edges: [E('c', 'api', 'streaming requests', { flow: true }), E('api', 's', ''), E('s', 'g', 'batched decode steps', { flow: true })] };
  D.multiTenant = { after: false, caption: 'The proposed design: every customer\'s chunks share one vector index, one cache and one LLM.',
    nodes: [N('a', 'Tenant A user', 'client', 0, 0), N('b', 'Tenant B user', 'client', 0, 2), N('api', 'RAG API', 'service', 1, 1), N('v', 'Shared vector index', 'vector', 2, 0.5, 'A + B chunks'), N('c', 'Semantic cache', 'cache', 2, 1.8), N('llm', 'LLM', 'llm', 3, 1)],
    edges: [E('a', 'api', ''), E('b', 'api', ''), E('api', 'v', 'search'), E('api', 'c', 'lookup', { dash: true }), E('api', 'llm', 'prompt + chunks', { flow: true })] };
  D.agentInjection = { after: false, caption: 'The agent reads untrusted email and also holds powerful tools. An attacker controls some of what it reads.',
    nodes: [N('x', 'Attacker', 'client', 0, 0), N('in', 'Inbox', 'storage', 1, 0, 'hidden instructions'), N('me', 'You', 'client', 0, 1.5), N('ag', 'Email agent', 'agent', 1, 1.5), N('send', 'send_email', 'tool', 2.3, 0.8), N('api', 'Internal APIs', 'tool', 2.3, 2.2)],
    edges: [E('x', 'in', 'crafted email', { color: 'red' }), E('me', 'ag', '"summarise my inbox"'), E('ag', 'in', 'reads', { dash: true }), E('ag', 'send', ''), E('ag', 'api', '')] };
  D.cap = { after: false, caption: 'Two replicas in different data centres; the link between them is cut. Clients on both sides keep sending requests.',
    groups: [{ label: 'Data centre 1', c1: 0, r1: 0, c2: 1, r2: 1 }, { label: 'Data centre 2', c1: 2.4, r1: 0, c2: 3.4, r2: 1 }],
    nodes: [N('c1', 'Client 1', 'client', 0, 0.2), N('r1', 'Replica 1', 'db', 1, 0.9), N('c2', 'Client 2', 'client', 3.4, 0.2), N('r2', 'Replica 2', 'db', 2.4, 0.9)],
    edges: [E('c1', 'r1', 'write x = 1'), E('c2', 'r2', 'read x = ?'), E('r1', 'r2', '✂ partition', { dash: true, color: 'red', both: true })] };
  D.payments = { after: false, caption: 'The flow: the response to the client is lost after the charge succeeds, so the app retries the same request.',
    nodes: [N('c', 'Mobile app', 'client', 0, 1), N('api', 'POST /payments', 'gateway', 1, 1), N('svc', 'Payment service', 'service', 2, 1), N('psp', 'Card processor', 'external', 3, 0), N('db', 'Payments DB', 'db', 3, 2)],
    edges: [E('c', 'api', 'request → timeout → retry', { flow: true }), E('api', 'svc', ''), E('svc', 'psp', 'charge'), E('svc', 'db', 'record')] };

  // new cloud-architecture questions
  D.haWeb = { after: false, caption: 'Current production setup for a customer portal.',
    groups: [{ label: 'VPC — 2 availability zones', c1: 2, r1: 1, c2: 4, r2: 2 }, { label: 'AZ-a', c1: 3, r1: 1, c2: 4, r2: 1, tone: 'cool' }, { label: 'AZ-b (unused)', c1: 3, r1: 2, c2: 4, r2: 2, tone: 'warm' }],
    nodes: [N('u', 'Users', 'client', 0, 1), N('dns', 'Route 53', 'dns', 1, 1), N('cdn', 'CloudFront', 'cdn', 2, 0), N('s3', 'S3 assets', 'storage', 3, 0), N('alb', 'Load balancer', 'lb', 2, 1.5, 'subnets in a + b'),
      N('ec2', 'EC2 web server', 'container', 3, 1, '1 instance'), N('rds', 'RDS PostgreSQL', 'db', 4, 1, 'Single-AZ')],
    edges: [E('u', 'dns', ''), E('dns', 'cdn', 'static'), E('cdn', 's3', ''), E('dns', 'alb', 'app'), E('alb', 'ec2', '', { flow: true }), E('ec2', 'rds', '')] };
  D.iotIngest = { after: false, caption: 'Telemetry pipeline for 10,000 sensors.',
    nodes: [N('s', '10k sensors', 'device', 0, 1), N('iot', 'AWS IoT Core', 'gateway', 1, 1, 'MQTT broker'), N('k', 'Kinesis stream', 'stream', 2, 1, '4 shards'), N('l', 'Processor λ', 'function', 3, 0.5, 'batches of 100'),
      N('ts', 'Timestream', 'db', 4, 0.5, 'time series'), N('fh', 'Firehose', 'stream', 3, 1.8), N('lake', 'S3 data lake', 'storage', 4, 1.8)],
    edges: [E('s', 'iot', 'publish', { flow: true }), E('iot', 'k', 'IoT rule'), E('k', 'l', 'poll batch'), E('l', 'ts', 'write'), E('k', 'fh', ''), E('fh', 'lake', 'Parquet')] };
  D.serverlessApi = { after: false, caption: 'Serverless order API. Every order is written with partition key = today\'s date.',
    nodes: [N('c', 'Web client', 'client', 0, 1), N('cg', 'Cognito', 'idp', 1, 0, 'sign-in'), N('gw', 'API Gateway', 'gateway', 1, 1, 'JWT authorizer'), N('l', 'Orders λ', 'function', 2, 1), N('d', 'DynamoDB', 'db', 3, 1, 'PK = order_date')],
    edges: [E('c', 'cg', 'sign in', { dash: true }), E('c', 'gw', 'POST /orders + JWT', { flow: true }), E('gw', 'l', ''), E('l', 'd', 'PutItem (PK=today)', { color: 'red' })] };
  D.drPilot = { after: false, caption: 'Disaster-recovery design for the booking platform.',
    groups: [{ label: 'ap-southeast-1 — active', c1: 1, r1: 0, c2: 2, r2: 1, tone: 'cool' }, { label: 'ap-southeast-2 — pilot light', c1: 1, r1: 2, c2: 2, r2: 3, tone: 'warm' }],
    nodes: [N('u', 'Users', 'client', 0, 1), N('dns', 'Route 53', 'dns', 0, 2, 'failover + health checks'), N('albA', 'ALB', 'lb', 1, 0.5), N('appA', 'App ASG', 'service', 2, 0, '6 instances'), N('dbA', 'Aurora primary', 'db', 2, 1),
      N('albB', 'ALB', 'lb', 1, 2.5), N('appB', 'App ASG', 'service', 2, 2, '0 instances'), N('dbB', 'Aurora replica', 'db', 2, 3, 'global database')],
    edges: [E('u', 'dns', ''), E('dns', 'albA', 'primary', { flow: true }), E('dns', 'albB', 'failover', { dash: true }), E('albA', 'appA', ''), E('appA', 'dbA', ''), E('dbA', 'dbB', 'async replication', { dash: true }), E('albB', 'appB', '', { dash: true }), E('appB', 'dbB', '', { dash: true })] };

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.QUIZ_DIAGRAMS = D;
})(this);
