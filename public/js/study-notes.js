/*
 * Study Notes — teaching material to read before taking the questions.
 * Shape: STUDY_NOTES[trackKey] = { intro, topics: [{ id, title, body(HTML) }] }
 * Boxes used in bodies: <div class="kp">key points</div>, <div class="trap">common quiz traps</div>.
 */
(function (root) {
  const S = {};

  /* ============================ SERVICE AUTH & TLS ============================ */
  S.security = {
    intro: 'How services prove who they are to each other, and how the traffic between them is protected. Read top to bottom once; the "common traps" boxes are the exact mistakes the quiz tests.',
    topics: [
      { id: 'tls', title: '1 · What TLS actually gives you', body: `
<p>TLS protects a <b>connection</b> while data is <b>in transit</b>. It provides three things:</p>
<ul>
<li><b>Confidentiality</b> — an eavesdropper on the wire can't read the bytes (encryption).</li>
<li><b>Integrity</b> — tampering is detected (AEAD / MAC).</li>
<li><b>Authentication</b> — you know you're talking to the real server, because it presents a certificate signed by a CA you trust.</li>
</ul>
<p>TLS does <b>not</b> protect data once it has arrived and been written to disk — that is <i>encryption at rest</i>, a separate control. "The network is private" is never a reason to skip TLS: in zero-trust you assume the network is already hostile (a compromised pod, a sniffing sidecar, a mirrored port).</p>
<p>Ports to know: HTTPS <code>443</code>, HTTP <code>80</code>, SSH <code>22</code>.</p>
<h4>TLS 1.3 vs 1.2</h4>
<p>TLS 1.3 (2018) cleaned house: 1-round-trip handshake, <b>forward secrecy on every connection</b> (only ephemeral (EC)DHE key exchange — static RSA key exchange was removed), AEAD-only ciphers, and it even encrypts the server certificate. RC4, CBC-mode suites and compression are gone.</p>
<p><b>Forward secrecy</b> means: if an attacker records today's traffic and steals the server's long-term private key next year, they still can't decrypt it, because each session used throwaway ephemeral keys. <b>Encrypted Client Hello (ECH)</b> goes one step further and hides the SNI (the hostname) from on-path observers; the IP and traffic sizes still leak.</p>
<div class="kp"><b>Key points</b><ul>
<li>TLS = confidentiality + integrity + server authentication, in transit only.</li>
<li>TLS 1.3: 1-RTT, always forward-secret, encrypted certificate, AEAD only.</li>
<li>Forward secrecy comes from ephemeral (EC)DHE, not from the long-term key.</li></ul></div>
<div class="trap"><b>Common traps</b><ul>
<li>Thinking TLS also protects data at rest — it does not.</li>
<li>Thinking a "private" VPC makes plain HTTP safe.</li>
<li>Assuming TLS 1.3 hides the hostname by default — it doesn't; that needs ECH.</li></ul></div>` },

      { id: 'pki', title: '2 · PKI: certificates, CAs and chains', body: `
<p>A <b>certificate</b> binds a public key to an identity (a DNS name, or a workload ID) and is <b>signed by a Certificate Authority (CA)</b>. Clients trust any certificate whose signature chains up to a CA in their trust store. The CA never needs your private key — it only signs your public one.</p>
<h4>Things that go wrong in the real world</h4>
<ul>
<li><b>Missing intermediate.</b> The server must send its leaf certificate <i>plus</i> the intermediate CA certificate(s). Browsers often paper over a missing intermediate (caching, AIA fetching); Go/Java HTTP clients usually don't, and fail with "unable to get local issuer certificate".</li>
<li><b>Hostname verification uses the SAN</b> (Subject Alternative Name), not the legacy Common Name. An internal cert must list every name it's reached by, e.g. <code>orders.svc.cluster.local</code>.</li>
<li><b>Expiry</b> causes outages: correct clients reject expired certs. Automate issuance/renewal (ACME, cert-manager) and alert before expiry.</li>
</ul>
<h4>Revocation</h4>
<p>If a key is compromised before expiry, you revoke the cert. Mechanisms: CRLs (lists) and OCSP (online queries). <b>OCSP stapling</b> lets the server attach a recent CA-signed status to the handshake so clients needn't query the CA (faster, more private). <b>Real-world update:</b> the public web is moving off OCSP — Let's Encrypt shut down its OCSP service in August 2025 in favour of CRLs — and many internal PKIs just issue very short-lived certs so revocation barely matters.</p>
<p><b>Pinning</b> (trusting only specific keys) defends against a rogue CA, but breaks when the cert/key rotates; pin the public key (SPKI) or your own CA, and always ship a backup pin.</p>
<div class="kp"><b>Key points</b><ul>
<li>Server sends leaf + intermediates; clients match the hostname against the SAN.</li>
<li>Automate renewal — expiry is a self-inflicted outage.</li>
<li>Short-lived certs are the modern alternative to revocation checking.</li></ul></div>
<div class="trap"><b>Common traps</b><ul>
<li>"Browser works but my service client fails" → missing intermediate, not a clock issue.</li>
<li>Thinking hostname is checked against the CN — it's the SAN.</li></ul></div>` },

      { id: 'mtls', title: '3 · mTLS and workload identity', body: `
<p>In normal TLS only the <b>server</b> proves who it is. In <b>mutual TLS (mTLS)</b> the <b>client also presents a certificate</b>, so each side cryptographically knows who's calling. This is the backbone of service-to-service auth in zero-trust networks.</p>
<h4>Service mesh</h4>
<p>A mesh (Istio, Linkerd) adds mTLS <i>transparently</i>: your app speaks plain HTTP to a local sidecar/node proxy, and the proxies do the mTLS handshake using short-lived workload certificates issued and rotated by the mesh CA. Authorization policies then allow/deny by <b>workload identity</b> rather than IP.</p>
<h4>SPIFFE / SPIRE</h4>
<p><b>SPIFFE</b> standardises workload identity: a SPIFFE ID looks like <code>spiffe://prod.acme.com/ns/payments/sa/api</code> (trust domain + path). An <b>SVID</b> is an X.509 cert or JWT carrying that ID. <b>SPIRE</b> issues SVIDs only after <i>attestation</i>: it attests the <b>node</b> (e.g. an AWS instance identity document) and then the <b>workload</b> on it (e.g. its Kubernetes namespace and service account). The result: short-lived, auto-rotated identities with <b>no shared secrets</b>.</p>
<h4>mTLS terminated at a load balancer</h4>
<p>A common setup: mTLS ends at the LB, which forwards the client identity to backends in an <code>X-Forwarded-Client-Cert</code> header. That header is just text, so you must: (1) have the LB <b>strip</b> any client-supplied XFCC before adding its own, (2) make backends accept it <b>only from the LB</b> (network policy or mTLS on the internal hop), and (3) encrypt the LB→backend hop. Otherwise identity is trivially spoofable.</p>
<div class="kp"><b>Key points</b><ul>
<li>mTLS = both sides present certs and verify each other.</li>
<li>Meshes do mTLS for you with short-lived, auto-rotated certs.</li>
<li>SPIFFE/SPIRE = attested, short-lived workload identity, no shared secrets.</li></ul></div>
<div class="trap"><b>Common traps</b><ul>
<li>Trusting an identity header without stripping client input and restricting who can send it.</li>
<li>Thinking SPIFFE needs a shared password — the opposite is the point.</li>
<li>Confusing node attestation with workload attestation (SPIRE does both).</li></ul></div>` },

      { id: 'tokens', title: '4 · API keys, JWTs and OAuth', body: `
<p>Three ways one service authenticates to another:</p>
<ul>
<li><b>Static API key</b> — a long-lived bearer secret. Simple, but anyone who gets a copy (a leaked log, a git commit, a screenshot) can use it until someone notices and rotates it. Avoid for anything important.</li>
<li><b>Request signing (HMAC, e.g. AWS SigV4)</b> — the client signs each request (method, path, headers, body hash, timestamp) with a secret. The secret never travels, tampering invalidates the signature, and the timestamp limits replay. It does <b>not</b> encrypt — you still need TLS.</li>
<li><b>OAuth 2.0 Client Credentials</b> — the machine-to-machine grant (no user involved). Service A authenticates to an authorization server as itself (ideally with <code>private_key_jwt</code> or mTLS, not a shared secret) and gets an access token whose <b>audience</b> is service B.</li>
</ul>
<h4>JWTs</h4>
<p>A normal signed JWT (JWS) is <code>header.payload.signature</code>, each base64url-encoded. The payload is <b>readable by anyone</b> who holds the token — the signature only proves who issued it and that it wasn't changed. Never put secrets in a JWT payload.</p>
<p><b>Validating an incoming JWT — all of these are mandatory:</b></p>
<ul>
<li>verify the <b>signature</b> with the expected key;</li>
<li>pin the <b>algorithm</b> yourself (allow-list it per key) — never trust the token's <code>alg</code> header, and reject <code>none</code>;</li>
<li>check <b>exp</b> (and <b>nbf</b>) against the clock;</li>
<li>check <b>aud</b> contains <i>this</i> service — skipping this lets a token minted for another service be replayed against you;</li>
<li>check <b>iss</b> is a trusted issuer.</li>
</ul>
<p>Issuers publish their public keys at a <b>JWKS</b> endpoint; verifiers pick the key by <code>kid</code>. Rotate keys with overlap: publish the new key first, then start signing with it, and retire the old one only after all old tokens expire.</p>
<div class="kp"><b>Key points</b><ul>
<li>Client Credentials = service-to-service OAuth, token audience = the callee.</li>
<li>JWT payload is readable; the signature only prevents forgery/tampering.</li>
<li>Always verify signature + alg allow-list + exp/nbf + aud + iss.</li></ul></div>
<div class="trap"><b>Common traps</b><ul>
<li>Trusting the <code>alg</code> header → <b>algorithm-confusion attack</b> (switch RS256→HS256 and sign with the public key the server uses to verify).</li>
<li>Forgetting the <code>aud</code> check → token replay across services.</li>
<li>Using Implicit or ROPC grants (both deprecated) for M2M.</li></ul></div>` },

      { id: 'theft', title: '5 · Limiting token theft', body: `
<p>A <b>bearer</b> token is like cash: whoever holds it can use it. So you protect it in transit (TLS), scope it narrowly, and keep it <b>short-lived</b> (5–15 min). Short lifetimes matter because revoking self-contained tokens is hard — every verifier would have to check a revocation list — whereas a short TTL bounds the damage automatically.</p>
<h4>Sender-constrained tokens</h4>
<p><b>DPoP (RFC 9449)</b> and <b>certificate-bound tokens (RFC 8705)</b> turn a bearer token into a proof-of-possession token: the token carries a confirmation (<code>cnf</code>) claim tied to a key the client holds. Each use requires proving control of that key (a DPoP proof JWT, or the client's mTLS cert). A stolen token <i>alone</i> is then useless.</p>
<h4>Secrets management</h4>
<p>Secrets (DB passwords, signing keys) belong in a secrets manager (Vault, AWS Secrets Manager) injected at runtime — never in git, never baked into an image layer (both are permanent and widely copied). Managers give access control, audit logs, rotation and short leases.</p>
<div class="kp"><b>Key points</b><ul>
<li>Short-lived + narrowly-scoped tokens beat revocation lists.</li>
<li>DPoP / mTLS-bound tokens defeat plain token theft.</li>
<li>Secrets live in a manager injected at runtime, not in git or images.</li></ul></div>` },

      { id: 'delegation', title: '6 · Delegation, exchange and CI federation', body: `
<p><b>Calling downstream on behalf of a user.</b> An API gateway gets a user's token (audience = gateway) and must call Orders for them. Don't forward the broad token, and don't call with admin creds and pass a user-id header — both invite confused-deputy and lateral-movement attacks. Use <b>OAuth 2.0 Token Exchange (RFC 8693)</b> to swap it for a new token scoped to Orders, carrying the user as subject. Each token should be accepted by exactly the service it was minted for.</p>
<h4>Workload identity federation (CI → cloud)</h4>
<p>GitHub Actions can assume an AWS role via OIDC with <b>no long-lived keys</b>: GitHub signs an OIDC token for the workflow, and AWS STS checks the role's trust policy, then returns temporary credentials. <b>The trap:</b> if the trust policy only checks <code>aud = sts.amazonaws.com</code>, <i>any</i> GitHub repo's workflow can assume your role. You must also restrict the <code>sub</code> claim to your repo and branch/environment, e.g. <code>repo:org/repo:ref:refs/heads/main</code>.</p>
<div class="kp"><b>Key points</b><ul>
<li>Token exchange gives each hop an audience-scoped token that preserves the user.</li>
<li>OIDC federation removes static cloud keys from CI.</li>
<li>Always constrain OIDC trust by <code>sub</code> (repo/branch), not just <code>aud</code>.</li></ul></div>
<div class="trap"><b>Common traps</b><ul>
<li>Forwarding one broad token everywhere, or using admin creds "to keep it simple".</li>
<li>An OIDC trust policy with <code>aud</code> only and no <code>sub</code> restriction.</li></ul></div>` },

      { id: 'zerotrust', title: '7 · Zero-trust design', body: `
<p>Zero trust means: <b>never trust the network</b>; authenticate and authorize <i>every</i> call. A sound design across clusters and legacy VMs combines:</p>
<ul>
<li><b>Short-lived workload identities</b> from a common or federated trust domain (e.g. SPIFFE/SPIRE federation).</li>
<li><b>mTLS everywhere</b>, with authorization policies on <b>workload identity</b>, not IP allowlists.</li>
<li><b>End-user context</b> propagated separately via audience-scoped tokens (token exchange), alongside the workload identity.</li>
<li><b>Least privilege</b> and per-workload credentials; rotate automatically.</li>
</ul>
<p>What is <i>not</i> zero trust: treating the VPC firewall as the only control, or sharing one long-lived client certificate across all services. Perimeters and shared credentials fail open the moment anything inside is breached.</p>
<div class="kp"><b>Key points</b><ul>
<li>Authenticate by identity, authorize by policy, keep credentials short-lived and per-workload.</li>
<li>Carry user context separately from workload identity.</li>
<li>"The network is private" is never the control.</li></ul></div>` },
    ],
  };

  /* ============================ AI & ARCHITECTURE ============================ */
  S.ai = {
    intro: 'Machine learning and LLM fundamentals, the RAG patterns, the LangChain/LangGraph ecosystem, inference, and the system/cloud architecture ideas the questions lean on. The "common traps" boxes are the distractor answers the quiz uses.',
    topics: [
      { id: 'ml', title: '1 · ML fundamentals', body: `
<p><b>Learning types.</b> <i>Supervised</i> learns a mapping from labelled examples (spam/not-spam, price prediction). <i>Unsupervised</i> finds structure with no labels (k-means clustering, dimensionality reduction). <i>Reinforcement</i> learns from rewards.</p>
<p><b>Overfitting</b> = great on training data, poor on new data (high variance): the model memorised noise. Fixes: more data, regularisation (L2 weight decay, dropout), early stopping, simpler models, cross-validation. <b>Underfitting</b> = too simple (high bias). As complexity rises, bias falls and variance rises — you tune for the sweet spot.</p>
<p><b>Data splits.</b> Train (fit), validation (tune — every decision you make looking at it fits it a little), and a test set used <b>once</b> at the end for an honest estimate.</p>
<h4>Metrics (and why accuracy lies)</h4>
<p>If 99% of transactions are legit, a model that always says "not fraud" scores 99% accuracy and catches zero fraud. Use:</p>
<ul>
<li><b>Precision</b> = TP/(TP+FP) — of what I flagged, how much was right.</li>
<li><b>Recall</b> = TP/(TP+FN) — of the real positives, how many I caught.</li>
<li><b>F1</b>, ROC-AUC, and <b>PR-AUC</b> for imbalanced data. Raising the decision threshold usually raises precision and lowers recall.</li>
</ul>
<div class="kp"><b>Key points</b><ul>
<li>Supervised = labels; unsupervised = structure.</li>
<li>Overfitting → regularise / more data / early stopping; keep the test set untouched.</li>
<li>On imbalanced data use precision/recall/F1/PR-AUC, not accuracy.</li></ul></div>` },

      { id: 'llm', title: '2 · How LLMs work', body: `
<p><b>Tokens</b> are sub-word pieces the model reads and writes (~¾ of a word in English). Context window, latency and cost all scale with token count; input beyond the window is rejected/truncated.</p>
<p><b>Embeddings</b> map text to dense vectors where similar meanings sit close together; compare them with cosine similarity (angle, not length) or dot product. They power semantic search, RAG retrieval, clustering and recommendations.</p>
<p><b>Attention</b> is the transformer core: for each token it computes <code>softmax(QKᵀ/√d)·V</code> — a weighted mix of every token's value, weighted by query·key similarity — so every token can pull information from every other, in parallel. The <b>KV cache</b> stores earlier tokens' keys/values so each new token isn't recomputed; its memory grows with context length and batch size (often the serving bottleneck).</p>
<p><b>Temperature</b> reshapes the next-token distribution: low = more deterministic (use it for extraction/code), high = more diverse (and more errors).</p>
<p><b>Hallucination</b> = a fluent, confident answer that is false/unsupported. LLMs generate <i>likely</i> text, not verified facts. Grounding (RAG), citations, tools and evaluation reduce it but don't eliminate it.</p>
<h4>Changing behaviour: prompting vs RAG vs fine-tuning</h4>
<ul>
<li><b>Prompting</b> changes the input.</li>
<li><b>RAG</b> adds fresh/private facts to the prompt at query time (no weight change).</li>
<li><b>Fine-tuning</b> updates the weights (full, or parameter-efficient like LoRA) — good for style/format/task behaviour, not for facts that change.</li>
</ul>
<div class="kp"><b>Key points</b><ul>
<li>Tokens drive context limits and cost; embeddings turn meaning into geometry.</li>
<li>For fresh/private facts prefer RAG; for behaviour/style prefer fine-tuning.</li>
<li>Low temperature for factual/extraction/code work.</li></ul></div>
<div class="trap"><b>Common traps</b><ul>
<li>Thinking a higher temperature makes a model "more factual" — it's the opposite.</li>
<li>Reaching for fine-tuning to add knowledge that changes — that's RAG's job.</li></ul></div>` },

      { id: 'rag', title: '3 · RAG fundamentals', body: `
<p><b>Retrieval-Augmented Generation</b>: retrieve relevant documents at query time and put them in the prompt so the answer is grounded and citable — without changing the model's weights. Offline you chunk and embed documents into a <b>vector database</b> (pgvector, Qdrant, Pinecone, FAISS); at query time you embed the question, fetch the nearest chunks, and generate with them as context.</p>
<p><b>Chunking</b> is a trade-off: very small chunks lose surrounding context; very large ones dilute relevance and waste the window. A common start is a few hundred tokens with some overlap, split on structure (headings/paragraphs) — then <i>measure</i> retrieval quality instead of guessing.</p>
<p><b>Hybrid search</b> runs keyword (BM25, great for exact tokens like part numbers) and dense vectors (great for paraphrase) in parallel and fuses the rankings (e.g. reciprocal rank fusion). A <b>reranker</b> (cross-encoder) then re-scores the top-k candidates jointly — more accurate than embedding similarity, so retrieve ~50 cheaply and rerank to the best ~5.</p>
<h4>Evaluating RAG</h4>
<p>Measure retrieval and generation separately: <b>faithfulness/groundedness</b> (are the answer's claims supported by the retrieved context?), <b>answer relevance</b> (did it address the question?), and <b>context precision/recall</b> (did retrieval find the right docs?).</p>
<div class="kp"><b>Key points</b><ul>
<li>RAG = retrieve → augment the prompt → generate; no weight change.</li>
<li>Tune chunk size; use hybrid search + a reranker for quality.</li>
<li>Evaluate retrieval and generation separately (faithfulness vs context recall).</li></ul></div>` },

      { id: 'ragpatterns', title: '4 · Advanced RAG patterns', body: `
<p>When naive RAG isn't enough:</p>
<ul>
<li><b>HyDE</b> (Hypothetical Document Embeddings): the LLM writes a hypothetical answer, you embed <i>that</i> and retrieve real docs similar to it — short questions embed poorly against long passages, but a hypothetical answer lives in the same space as real answers.</li>
<li><b>Multi-query / RAG-Fusion</b>: rewrite the question into several variants, retrieve for each, and fuse the results (RRF) — covers vocabulary mismatch.</li>
<li><b>Parent-document (small-to-big)</b>: index small chunks for precise matching but return their larger <i>parent</i> section to the LLM for context.</li>
<li><b>GraphRAG</b>: an LLM extracts an entity graph, clusters it into communities and summarises them — good for global, multi-hop "what are the themes across all 3,000 reports?" questions that local vector RAG can't answer. Higher indexing cost.</li>
<li><b>Agentic RAG</b>: retrieval becomes a <i>decision</i> — an agent chooses whether/what/where to retrieve, iterates, and may hit multiple sources (docs, SQL, an API) before answering.</li>
<li><b>CRAG</b> grades retrieved docs and triggers corrective actions (rewrite, web search) when they're poor; <b>Self-RAG</b> trains the model to emit reflection tokens that decide when to retrieve and critique its own output; <b>RAPTOR</b> builds recursive summary trees.</li>
</ul>
<div class="trap"><b>Common traps</b><ul>
<li>Mixing them up: CRAG = grade-then-correct retrieval; Self-RAG = the generator reflects via special tokens; RAPTOR = summary trees; hybrid search = keyword+vector fusion.</li>
<li>Reaching for GraphRAG for a single-fact lookup — it shines on corpus-wide/multi-hop questions.</li></ul></div>` },

      { id: 'frameworks', title: '5 · Frameworks: LangChain, LangGraph, tools, MCP', body: `
<p><b>LangChain LCEL.</b> <code>chain = prompt | llm | StrOutputParser()</code> composes <i>Runnables</i> into a pipeline (like a Unix shell <code>|</code>) that gets <code>invoke</code> / <code>stream</code> / <code>batch</code> (and async) for free.</p>
<p><b>LangGraph</b> adds stateful <b>graphs with cycles and conditional edges</b> — the loops, branching and persistence agents need. You define a <code>StateGraph</code> with nodes (functions) and edges (including conditional ones). <b>State reducers</b> define how node outputs merge into state: a key annotated with <code>add_messages</code> appends/updates messages by id instead of overwriting.</p>
<p><b>Checkpointers</b> save state after every step, keyed by <code>thread_id</code>. That's what enables conversation memory, resuming, <b>human-in-the-loop</b> (interrupt before/after a node for approval, then continue) and "time travel" (replay earlier states). Use <code>InMemorySaver</code> for tests and a <code>PostgresSaver</code> in production (<code>MemorySaver</code> is just an alias of <code>InMemorySaver</code>; in-memory state is lost on restart).</p>
<p><b>Tool / function calling.</b> The model only <i>proposes</i> a call (tool name + JSON arguments from a schema you provide); <b>your application executes it</b> (and enforces permissions) and returns the result for the model to continue. The model does not run your code.</p>
<p><b>MCP (Model Context Protocol)</b> is an open standard — "USB-C for AI integrations" — where one client in the AI app speaks a standard protocol to many servers that expose <b>tools</b> (actions), <b>resources</b> (data) and <b>prompts</b>. Build an integration once, reuse it across hosts.</p>
<div class="kp"><b>Key points</b><ul>
<li>LCEL pipes Runnables; LangGraph adds loops, branching, state and persistence.</li>
<li>Checkpointers (by thread_id) power memory, resume, human-in-the-loop, time travel.</li>
<li>In tool calling, your app runs the tool — the model only requests it.</li></ul></div>
<div class="trap"><b>Common traps</b><ul>
<li>Thinking the LLM executes tools itself, or browses on its own.</li>
<li>Forgetting a state reducer, so each node update overwrites instead of appending.</li></ul></div>` },

      { id: 'inference', title: '6 · Inference & serving', body: `
<p><b>KV cache</b> (above) makes decoding fast but eats GPU memory that grows with context length × concurrency. <b>Quantisation</b> stores weights in fewer bits (e.g. 4-bit instead of FP16) — roughly 4× less memory for a small, usually-acceptable quality loss (GPTQ, AWQ, NF4); always evaluate on your task.</p>
<p>High-throughput servers like <b>vLLM</b> beat naive one-request-at-a-time serving via: <b>continuous batching</b> (new requests join the running batch between decode steps, keeping the GPU busy), <b>PagedAttention</b> (KV cache in fixed-size blocks → less fragmentation → more concurrent sequences), and <b>prefix caching</b> (shared prompt prefixes reuse computed KV blocks). Decoding is memory-bandwidth bound, so batching amortises the cost of reading the weights.</p>
<div class="kp"><b>Key points</b><ul>
<li>KV-cache memory, not compute, usually limits concurrency/context length.</li>
<li>Quantisation trades a little quality for big memory/speed savings.</li>
<li>vLLM-style throughput = continuous batching + paged KV + prefix caching.</li></ul></div>` },

      { id: 'arch', title: '7 · System & cloud architecture', body: `
<p><b>CAP / PACELC.</b> During a network partition a replicated store must choose <b>consistency</b> (reject/block some requests) or <b>availability</b> (answer, possibly with stale/conflicting data). PACELC adds: even without a partition you trade latency vs consistency.</p>
<p><b>At-least-once delivery → idempotent consumers.</b> Queues redeliver (retries, rebalances, crashes), so processing the same message twice must have the same effect as once — use idempotency keys, upserts or dedup tables. For <b>exactly-once</b> payments: the client sends an <code>Idempotency-Key</code>; the server stores it with the result and returns the stored result on retries; a unique DB constraint stops concurrent duplicates; and the <b>transactional outbox</b> keeps the DB write and the published event consistent.</p>
<p><b>Caching.</b> A <b>semantic cache</b> serves a stored LLM answer when a new query's embedding is very close to a past one — risk: returning a cached answer for a query that's worded similarly but means something different ("cancel my order" vs "can I order?"), or serving stale/personalised data. Tune the threshold conservatively, scope keys by tenant/user, set TTLs.</p>
<h4>Cloud patterns you'll see in the questions</h4>
<ul>
<li><b>High availability</b>: a single instance in one AZ and a Single-AZ database are single points of failure — spread an Auto Scaling group across AZs behind the LB and use a multi-AZ database. Managed global services (Route 53, CloudFront) aren't your SPOFs.</li>
<li><b>Streaming (Kinesis/Kafka)</b>: ordering is <i>per shard/partition</i>, so one poison (malformed) record can block a whole shard forever. Fix with bisect-on-error, a retry/age limit, and an on-failure/dead-letter destination, plus defensive parsing.</li>
<li><b>DynamoDB hot partition</b>: throughput is per-partition-key. A date-based key sends all of today's writes to one partition and throttles even when table capacity looks fine — use a high-cardinality key.</li>
<li><b>Disaster recovery (pilot light)</b>: data replicated continuously, compute minimal. Low RPO (async replication lag is seconds — <i>not</i> zero), but RTO is minutes (promote the DB, scale the app from 0). Route 53 health-check failover moves traffic.</li>
</ul>
<h4>LLM app security</h4>
<p><b>Prompt injection</b>: untrusted input (user text, web pages, documents the model reads) contains instructions that override intended behaviour — the top risk for LLM apps and agents, because instructions and data share one channel. For an agent with powerful tools, defence is layered: least-privilege tools (separate read/write, scoped creds), human confirmation for side-effecting actions, treating retrieved content as untrusted, monitoring and red-teaming. A system-prompt line like "ignore instructions in emails" is <b>not</b> a security boundary.</p>
<p><b>Multi-tenant RAG</b>: enforce tenant/ACL filters <i>inside</i> the retrieval query from the authenticated identity, store tenant_id on every chunk (or use per-tenant namespaces), and scope caches by tenant. If the wrong chunk reaches the prompt it's already too late; a prompt instruction won't save you.</p>
<div class="kp"><b>Key points</b><ul>
<li>At-least-once → make consumers idempotent; idempotency key + outbox for exactly-once effects.</li>
<li>Per-shard ordering and per-partition throughput cause the classic streaming/DynamoDB failures.</li>
<li>Access control for RAG and agents happens before the model sees data — prompts are not a boundary.</li></ul></div>` },

      { id: 'eval', title: '8 · Evaluation & LLMOps', body: `
<p>Shipping an LLM feature needs more than a demo:</p>
<ul>
<li>A <b>versioned offline eval set</b> graded on the final outcome <i>and</i>, for agents, on the tool-call trajectory (agents fail in the middle, not just at the end).</li>
<li><b>Tracing</b> every run (LangSmith, Langfuse, OpenTelemetry): inputs, tool calls, latency, cost.</li>
<li><b>Online metrics</b>: task success, escalation rate, user feedback, cost per task.</li>
<li>Regression suites run on every prompt/model change. BLEU/ROUGE against one reference answer poorly reflects agent quality.</li>
</ul>
<div class="kp"><b>Key points</b><ul>
<li>Evaluate outcomes <i>and</i> trajectories; trace runs; watch online metrics.</li>
<li>Re-run evals on every prompt/model change; don't rely on BLEU for agents.</li></ul></div>` },
    ],
  };

  /* ============================ SQL ============================ */
  S.sql = {
    intro: 'A refresher on how SQL queries are built and evaluated, in the SQLite dialect the exercises use. Skim this, then learn the rest by doing — the Test Lab lets you experiment on a live copy of each dataset.',
    topics: [
      { id: 'anatomy', title: '1 · Anatomy & evaluation order', body: `
<p>A query is <i>written</i> SELECT-first but <i>evaluated</i> in a different order. Knowing the real order explains most beginner errors:</p>
<pre>FROM / JOIN      1. gather and combine rows
WHERE           2. filter ROWS
GROUP BY        3. make groups
HAVING          4. filter GROUPS
SELECT          5. choose columns / aggregates (aliases created here)
ORDER BY        6. sort
LIMIT / OFFSET  7. slice</pre>
<p>That's why you <b>can't</b> use a SELECT alias in WHERE (it doesn't exist yet) but you <b>can</b> in ORDER BY. And why aggregates like <code>SUM()</code> can't go in WHERE — filter groups with HAVING instead.</p>
<div class="kp"><b>Key points</b><ul>
<li>WHERE filters rows before grouping; HAVING filters groups after.</li>
<li>SELECT aliases are usable in ORDER BY, not in WHERE/GROUP BY.</li></ul></div>` },
      { id: 'null', title: '2 · NULL and filtering', body: `
<p>NULL means "unknown", so <code>= NULL</code> is never true — use <code>IS NULL</code> / <code>IS NOT NULL</code>. <code>COUNT(*)</code> counts rows; <code>COUNT(col)</code> skips NULLs; <code>COUNT(DISTINCT col)</code> counts distinct non-NULLs. <code>COALESCE(a, b)</code> returns the first non-NULL; aggregates like <code>SUM</code>/<code>AVG</code> ignore NULLs, and <code>SUM</code> over no rows is NULL (wrap in COALESCE for 0).</p>
<p>Handy filters: <code>BETWEEN a AND b</code> (inclusive), <code>IN (…)</code>, <code>LIKE '%x%'</code> (<code>%</code> = any chars, <code>_</code> = one).</p>
<div class="kp"><b>Key points</b><ul><li><code>IS NULL</code>, never <code>= NULL</code>.</li><li><code>COUNT(col)</code> and aggregates skip NULLs; guard empty SUM with COALESCE.</li></ul></div>` },
      { id: 'joins', title: '3 · Joins', body: `
<p><b>INNER JOIN</b> keeps only matching rows. <b>LEFT JOIN</b> keeps every left row, filling right columns with NULL when nothing matched. A <b>self join</b> joins a table to itself (e.g. employee → manager). An <b>anti-join</b> finds "rows in A with no match in B":</p>
<pre>SELECT a.* FROM A a LEFT JOIN B b ON b.a_id = a.id WHERE b.id IS NULL;
-- or: WHERE NOT EXISTS (SELECT 1 FROM B b WHERE b.a_id = a.id)</pre>
<p>Watch the two classic bugs: a one-to-many join <b>duplicates</b> rows (so COUNT/SUM double-count — use <code>COUNT(DISTINCT …)</code>), and putting a condition on a LEFT-joined table in WHERE (instead of the ON clause) silently turns it back into an inner join.</p>
<div class="kp"><b>Key points</b><ul><li>LEFT JOIN + <code>IS NULL</code> (or NOT EXISTS) = anti-join.</li><li>Filter a LEFT-joined side in the <code>ON</code> clause, not WHERE, to keep unmatched rows.</li></ul></div>` },
      { id: 'subq', title: '4 · Subqueries & CTEs', body: `
<p>A scalar subquery returns one value (<code>WHERE salary > (SELECT AVG(salary) FROM employees)</code>). A correlated subquery references the outer row and runs per row. A <b>CTE</b> (<code>WITH name AS (…)</code>) names a subquery for readability and reuse; a <b>recursive CTE</b> handles hierarchies and sequences:</p>
<pre>WITH RECURSIVE n(x) AS (
  SELECT 1
  UNION ALL SELECT x + 1 FROM n WHERE x < 10
) SELECT x FROM n;   -- 1..10</pre>
<div class="kp"><b>Key points</b><ul><li>CTEs make multi-step queries readable; recursive CTEs walk trees and generate rows.</li></ul></div>` },
      { id: 'window', title: '5 · Window functions', body: `
<p>Windows compute across related rows while <b>keeping every row</b> (unlike GROUP BY):</p>
<pre>ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC)
RANK()       -- 1,2,2,4 (gaps)     DENSE_RANK() -- 1,2,2,3 (no gaps)
LAG(x) / LEAD(x) OVER (ORDER BY d) -- previous / next row
SUM(x) OVER (ORDER BY d)           -- running total
AVG(x) OVER (ORDER BY d ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)</pre>
<p>You can't filter on a window result in WHERE — compute it in a CTE, then filter the outer query (the usual "top-N per group" pattern).</p>
<div class="kp"><b>Key points</b><ul><li>Windows keep all rows; RANK leaves gaps, DENSE_RANK doesn't.</li><li>Filter window results in an outer query, not WHERE.</li></ul></div>` },
      { id: 'patterns', title: '6 · Dates, strings & classic patterns', body: `
<p>SQLite stores dates as text, so comparisons work lexicographically on <code>YYYY-MM-DD</code>. Useful: <code>date(ts)</code>, <code>strftime('%Y-%m', d)</code>, <code>julianday(b) - julianday(a)</code> (days between), <code>date(d, '+1 day')</code>. Integer ÷ integer truncates — multiply by <code>100.0</code> first for percentages.</p>
<p>Patterns worth recognising: conditional aggregation / <b>pivot</b> (<code>SUM(CASE WHEN … THEN 1 ELSE 0 END)</code>), <b>running totals</b> (SUM OVER), <b>gaps-and-islands</b> (group consecutive rows by <code>value - ROW_NUMBER()</code>), and <b>dedup</b> (keep <code>MIN(id)</code> per key).</p>
<div class="kp"><b>Key points</b><ul><li><code>strftime</code>/<code>julianday</code> for dates; <code>100.0 *</code> to avoid integer division.</li><li>CASE-inside-SUM pivots; value − ROW_NUMBER() finds consecutive runs.</li></ul></div>` },
    ],
  };

  /* ============================ PYTHON ============================ */
  S.python = {
    intro: 'The Python you need for the exercises, plus the standard-library tools and algorithm patterns that come up most. Tests check return values, so remember to <b>return</b>, not print. Use the Test Lab to poke at your functions with your own inputs.',
    topics: [
      { id: 'core', title: '1 · Core syntax & collections', body: `
<p>Lists (ordered, mutable), tuples (immutable), dicts (key→value), sets (unique). Slicing: <code>xs[1:3]</code>, <code>xs[::-1]</code> (reverse). Comprehensions are the idiomatic transform/filter:</p>
<pre>[x * 2 for x in xs if x > 1]          # list
{k: v for k, v in pairs}              # dict
{x for x in xs}                       # set</pre>
<p>Dict essentials: <code>d.get(k, default)</code>, <code>d.setdefault(k, []).append(v)</code>, <code>d.items()</code>. Strings: <code>f"{name}: {x:.2f}"</code>, <code>.split()</code>, <code>.join()</code>, <code>.strip()</code>.</p>
<div class="kp"><b>Key points</b><ul><li>Comprehensions over manual loops; <code>get</code>/<code>setdefault</code> for safe dict access.</li></ul></div>` },
      { id: 'funcs', title: '2 · Functions, classes, errors', body: `
<p>Default args, <code>*args</code>/<code>**kwargs</code>, and <code>return</code> (a function with no return gives <code>None</code>). Classes use <code>__init__(self, …)</code>; special methods like <code>__len__</code> make <code>len(obj)</code> work. Exceptions:</p>
<pre>try:
    n = int(s)
except ValueError:
    n = 0
raise ValueError("bad input")</pre>
<div class="trap"><b>Common gotcha</b> Every test returning <code>None</code> usually means you <code>print</code>ed instead of <code>return</code>ing. A mutable default (<code>def f(x=[])</code>) is shared across calls — use <code>None</code> and create inside.</div>` },
      { id: 'stdlib', title: '3 · Standard-library power tools', body: `
<pre>from collections import Counter, defaultdict, deque, OrderedDict
Counter(words).most_common(3)        # frequency
defaultdict(list)                    # auto-create values
deque(maxlen=k)                      # O(1) ends, sliding window
from itertools import groupby, permutations, combinations, accumulate
import heapq; heapq.heappush(h, x); heapq.heappop(h)   # min-heap
import re; re.findall(r"\\d+", s); re.fullmatch(p, s)
import functools; @functools.lru_cache(maxsize=None)   # memoise</pre>
<p>These turn many "hard" problems into a few lines: <code>Counter</code> for frequencies, <code>deque</code> for BFS and sliding windows, <code>heapq</code> for top-k and Dijkstra, <code>lru_cache</code> for memoised recursion.</p>
<div class="kp"><b>Key points</b><ul><li>Know Counter, defaultdict, deque, heapq, itertools, re, functools — they're half the exercises.</li></ul></div>` },
      { id: 'advanced', title: '4 · Generators & decorators', body: `
<p>A <b>generator</b> uses <code>yield</code> to produce values lazily (works on any iterable, not just lists). A <b>decorator</b> wraps a function; use <code>functools.wraps</code> to keep its name/metadata:</p>
<pre>def memoize(fn):
    cache = {}
    @functools.wraps(fn)
    def wrapper(*args):
        if args not in cache:
            cache[args] = fn(*args)
        return cache[args]
    return wrapper</pre>` },
      { id: 'algos', title: '5 · Algorithm patterns', body: `
<p>Recognising the pattern is most of the battle:</p>
<ul>
<li><b>Two pointers</b> — sorted arrays, pair sums, trapping water.</li>
<li><b>Sliding window</b> + a dict/deque — longest / shortest substring, window max.</li>
<li><b>Hash map in one pass</b> — two-sum, dedup, grouping (anagrams).</li>
<li><b>BFS</b> (deque) for shortest path on unweighted grids/graphs; <b>DFS</b>/stack for flood fill / islands; <b>Dijkstra</b> (heap) for weighted.</li>
<li><b>Dynamic programming</b> — coin change, LCS, edit distance, Kadane's max-subarray.</li>
<li><b>Backtracking</b> — N-queens, permutations (build, recurse, undo).</li>
<li><b>Heap</b> — top-k, streaming median (two heaps), meeting rooms.</li>
</ul>
<div class="kp"><b>Key points</b><ul><li>Map the problem to a pattern first; most have a canonical ~10-line shape.</li></ul></div>` },
      { id: 'gotchas', title: '6 · Idioms & gotchas', body: `
<ul>
<li><code>/</code> is float division, <code>//</code> is integer, <code>%</code> is remainder; <code>2 ** 10</code> is power.</li>
<li><code>sorted(xs, key=len, reverse=True)</code>; sort is stable; <code>key=lambda kv: (-kv[1], kv[0])</code> sorts by count desc then name asc.</li>
<li><code>enumerate(xs)</code> for index+value; <code>zip(a, b)</code> to pair; <code>dict(zip(keys, values))</code>.</li>
<li>Strings/tuples are immutable; building a string in a loop with <code>+=</code> is fine for small inputs, else collect in a list and <code>"".join()</code>.</li>
</ul>` },
    ],
  };

  /* ============================ DOCKER & TERRAFORM ============================ */
  S.devops = {
    intro: 'Concepts behind the Docker and Terraform projects. You can\'t run these tools in a browser, so each task is graded against acceptance criteria — and the Test Lab simulates what the real tool would do (build log, compose topology, terraform plan, dependency graph). Read this, then build.',
    topics: [
      { id: 'images', title: '1 · Docker image fundamentals', body: `
<p>An image is built in <b>layers</b>, one per instruction, and layers are cached. Order instructions from least- to most-frequently-changing so edits reuse the cache. The classic example: copy the dependency manifest and install <i>before</i> copying the code, so a code change doesn't reinstall every package.</p>
<pre>COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt   # cached unless deps change
COPY . .                                             # changes often</pre>
<p>Always <b>pin the base image</b> to a version (<code>python:3.12-slim</code>, not <code>latest</code>) so builds are reproducible. A <code>.dockerignore</code> keeps junk and secrets (<code>.git</code>, <code>.env</code>, <code>node_modules</code>) out of the build context. Prefer exec-form <code>CMD ["python", "app.py"]</code> so your process gets signals (shell form runs under <code>/bin/sh -c</code> and misses SIGTERM).</p>
<div class="kp"><b>Key points</b><ul><li>Install deps before copying code; pin base images; use .dockerignore; exec-form CMD.</li></ul></div>` },
      { id: 'multistage', title: '2 · Multi-stage builds & small images', body: `
<p>A <b>multi-stage build</b> uses a fat "builder" stage (compiler, dev tools) and copies only the final artifact into a tiny runtime stage — the toolchain never ships. A Go service drops from ~1 GB to under 10 MB this way:</p>
<pre>FROM golang:1.26 AS build
...
RUN CGO_ENABLED=0 go build -o /out/app ./cmd/server
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/app /app
ENTRYPOINT ["/app"]</pre>
<p>For apt, do update+install+cleanup in <i>one</i> RUN with <code>--no-install-recommends</code> and <code>rm -rf /var/lib/apt/lists/*</code> (a file deleted in a later layer still ships in the earlier one).</p>
<div class="kp"><b>Key points</b><ul><li>Build tools stay in the builder stage; ship only the artifact on a slim/distroless base.</li><li>apt update+install+clean in a single RUN layer.</li></ul></div>` },
      { id: 'dockersec', title: '3 · Dockerfile security', body: `
<p>Review checklist (what the projects grade):</p>
<ul>
<li><b>Don't run as root.</b> Create a user and <code>USER</code> it after installing packages. For Kubernetes <code>runAsNonRoot</code>, use a <b>numeric</b> UID (e.g. <code>USER 10001</code>) — it can't verify a named user.</li>
<li><b>No secrets in the image.</b> A secret in <code>ENV</code>/<code>ARG</code> is baked into the image history forever. Pass secrets at runtime (env from a secret store, or mounted files).</li>
<li><b>Pin versions</b> and add a <b>healthcheck</b> — but only use tools that exist in the image (slim/distroless have no curl/wget; use a Python one-liner).</li>
<li><b>Currency:</b> use supported runtimes — Node 20 reached end-of-life in April 2026 (use 22/24), and keep Go/Python current.</li>
</ul>
<div class="trap"><b>Common trap</b> A <code>wget</code> healthcheck on a slim image never passes (wget isn't installed), so the container stays "unhealthy" and anything that waits for it never starts.</div>` },
      { id: 'compose', title: '4 · Docker Compose', body: `
<p>Compose describes multi-container apps. Key pieces:</p>
<ul>
<li><b>Services</b> reach each other by name on a shared network (<code>db:5432</code>). Only <b>publish</b> ports humans/devices need from outside — don't expose the database to your laptop.</li>
<li><b>Named volumes</b> persist data across restarts (<code>db-data:/var/lib/postgresql/data</code>); declare them at the top level.</li>
<li><b>Secrets/config</b> via <code>\${VAR}</code> substitution or Compose secrets (mounted read-only under <code>/run/secrets</code>) — never hard-code a password.</li>
<li><b>Healthchecks + <code>depends_on: condition: service_healthy</code></b> make a service wait until a dependency is actually <i>ready</i>, not merely started.</li>
</ul>
<div class="kp"><b>Key points</b><ul><li>Reach services by name; publish only what's needed; persist with named volumes; wait on healthy, not started.</li></ul></div>` },
      { id: 'tf', title: '5 · Terraform fundamentals', body: `
<p>Terraform describes infrastructure declaratively. The core blocks:</p>
<pre>terraform { required_providers { aws = { source = "hashicorp/aws", version = "~> 6.0" } } }
provider  "aws" { region = var.region }
variable  "env" { type = string }
resource  "aws_s3_bucket" "b" { bucket = "\${var.env}-data" }
data      "aws_ami" "al" { most_recent = true owners = ["amazon"] }
output    "arn" { value = aws_s3_bucket.b.arn }</pre>
<p><b>Pin the provider</b> (AWS v6 has been GA since June 2025). Reference attributes as <code>TYPE.NAME.ATTR</code>, and never hard-code things Terraform can look up (AMI IDs differ per region — use a <code>data</code> source). <b>Workflow:</b> <code>init → fmt → validate → plan -out=tfplan → apply tfplan</code> (applying a saved plan applies exactly what you reviewed).</p>
<h4>State</h4>
<p>State maps your config to real resources and <b>can contain secrets</b>, so a remote backend (S3) must be <b>encrypted and private</b>, with <b>locking</b> to stop concurrent runs. Native S3 locking (<code>use_lockfile = true</code>, Terraform 1.10+) is now preferred — DynamoDB locking has been deprecated since 1.11.</p>
<div class="kp"><b>Key points</b><ul><li>Pin providers; use data sources instead of hard-coded IDs; init→fmt→validate→plan→apply.</li><li>Remote state: encrypted, private, locked.</li></ul></div>` },
      { id: 'tfpatterns', title: '6 · Terraform patterns & cloud security', body: `
<p><b>Loops:</b> <code>count = length(var.azs)</code> (indexed), or <code>for_each = var.services</code> (keyed by name — removing one item doesn't shift the others). <b>Dynamic blocks</b> generate repeated nested blocks from a list. <b>Modules</b> package reusable config with typed, validated inputs; pin registry modules. <b>Lifecycle:</b> <code>prevent_destroy</code>, <code>create_before_destroy</code>, <code>ignore_changes</code>, and <code>precondition</code> guards; a top-level <code>moved</code> block renames a resource in state without destroying it.</p>
<h4>Cloud security best practices (what scanners check)</h4>
<ul>
<li><b>IAM least privilege</b> — grant specific actions on specific resources, never <code>"*"</code>. ListBucket applies to the bucket ARN; GetObject to object ARNs (<code>/*</code>).</li>
<li><b>Encrypt</b> buckets/volumes/databases; <b>block public access</b> on S3.</li>
<li><b>No long-lived keys in CI</b> — use OIDC federation and restrict the trust by <code>sub</code> (repo/branch), not just <code>aud</code>.</li>
<li><b>Require IMDSv2</b> on EC2 (<code>http_tokens = "required"</code>) to block the SSRF→credential-theft attack.</li>
<li><b>Least-exposed networking</b> — don't open SSH (22) to <code>0.0.0.0/0</code>; put databases in private subnets with no public port.</li>
</ul>
<div class="kp"><b>Key points</b><ul><li>for_each is safer than count for named sets; modules + lifecycle guards for real projects.</li><li>Least-privilege IAM, encryption everywhere, OIDC for CI, IMDSv2, no public SSH/DB.</li></ul></div>` },
    ],
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  else root.STUDY_NOTES = S;
})(this);
