/*
 * Concept quizzes. answer = indexes of correct options (more than one => "select all that apply").
 */
(function (root) {
  const SEC = [];
  const AI = [];
  const q = (arr) => (o) => arr.push(Object.assign({ tags: [] }, o));
  const s = q(SEC);
  const a = q(AI);

  /* ======================= SERVICE-TO-SERVICE AUTH & TLS (30) ======================= */
  // ---- Easy (1-10)
  s({ id: 1, title: 'What TLS Gives You', difficulty: 'Easy', tags: ['TLS basics'],
    prompt: 'Which protections does TLS provide for data <b>in transit</b>? Select all that apply.',
    options: ['Confidentiality — eavesdroppers can\'t read it', 'Integrity — tampering is detected', 'Authentication of the server via its certificate', 'Encryption of the data after it is written to the receiver\'s disk'],
    answer: [0, 1, 2], hint: 'Think about what happens on the wire versus at rest.',
    explain: 'TLS protects the channel: encryption (confidentiality), MACs/AEAD (integrity) and certificate-based authentication. Once data lands on disk, TLS no longer applies — that is encryption at rest.' });
  s({ id: 2, title: 'Default HTTPS Port', difficulty: 'Easy', tags: ['TLS basics'],
    prompt: 'What TCP port does HTTPS use by default?', options: ['80', '8080', '443', '22'], answer: [2],
    hint: 'Port 80 is plain HTTP.', explain: 'HTTPS defaults to 443; HTTP to 80; SSH to 22.' });
  s({ id: 3, title: 'What Is mTLS?', difficulty: 'Easy', tags: ['mTLS'],
    prompt: 'What makes <b>mutual</b> TLS different from normal TLS?',
    options: ['It uses two layers of encryption', 'Both client and server present certificates and verify each other', 'It only works inside Kubernetes', 'The client sends a password inside the TLS handshake'],
    answer: [1], hint: 'In normal HTTPS only one side proves who it is.',
    explain: 'In standard TLS only the server authenticates. In mTLS the client also presents a certificate, so each service cryptographically knows who is calling — the foundation of service-to-service auth in zero-trust networks.' });
  s({ id: 4, title: 'Static API Keys', difficulty: 'Easy', tags: ['API keys'],
    prompt: 'What is the main weakness of long-lived static API keys for service-to-service calls?',
    options: ['They are too slow to verify', 'Anyone who obtains a copy can use it until someone notices and rotates it', 'They cannot be sent over HTTPS', 'They only work with GraphQL'],
    answer: [1], hint: 'Think about what happens when one leaks into a log or a git repo.',
    explain: 'A static key is a bearer secret with a long lifetime. Leaks (logs, repos, screenshots) give attackers access for as long as the key lives, and rotation is often manual and painful. Prefer short-lived, automatically issued credentials.' });
  s({ id: 5, title: 'Certificate Authorities', difficulty: 'Easy', tags: ['PKI'],
    prompt: 'What does a Certificate Authority (CA) do?',
    options: ['Encrypts all traffic between services', 'Signs certificates, vouching that a public key belongs to a given name', 'Stores private keys for every server', 'Blocks malicious IP addresses'],
    answer: [1], hint: 'A certificate is a signed statement.',
    explain: 'A CA signs certificates binding a public key to an identity (a DNS name, or a workload ID). Clients trust certificates chaining up to a CA in their trust store. The CA never needs your private key.' });
  s({ id: 6, title: 'Plain HTTP Credentials', difficulty: 'Easy', tags: ['transport security'],
    prompt: 'Why is sending an <code>Authorization</code> header over plain HTTP dangerous, even inside a "private" network?',
    options: ['HTTP headers have a size limit', 'Anyone on the network path (or a compromised host) can read and replay it', 'Servers ignore headers on HTTP', 'It makes requests slower'],
    answer: [1], hint: '"Private" networks get breached too.',
    explain: 'Plain HTTP is readable and modifiable by anything on the path — a compromised pod, a misconfigured mirror port, a sniffing sidecar. Zero-trust assumes the network is hostile, so every hop is encrypted.' });
  s({ id: 7, title: 'Reading a JWT', difficulty: 'Easy', tags: ['JWT'],
    prompt: 'For a normal signed JWT (JWS), which statement about the payload is true?',
    options: ['It is encrypted and only the server can read it', 'It is base64url-encoded — anyone holding the token can read it; the signature only prevents tampering', 'It is hashed, so it can\'t be read back', 'It is compressed with gzip'],
    answer: [1], hint: 'Paste one into jwt.io.',
    explain: 'A JWS has header.payload.signature, each base64url-encoded. Anyone can decode the claims; the signature proves who issued it and that it hasn\'t changed. Never put secrets in a JWT payload (use JWE if you truly need encryption).' });
  s({ id: 8, title: 'Where Secrets Live', difficulty: 'Easy', tags: ['secrets management'],
    prompt: 'Where should a service\'s database password live?',
    options: ['In the git repository, in a config file', 'Baked into the container image as an ENV', 'In a secrets manager (e.g. Vault, AWS Secrets Manager), injected at runtime', 'Hard-coded in the source with a comment saying "change me"'],
    answer: [2], hint: 'Anything in git or an image is effectively public to everyone with access.',
    explain: 'Secrets managers give access control, audit logs, rotation and short-lived leases. Git history and image layers are permanent and widely copied.' });
  s({ id: 9, title: 'Expired Certificates', difficulty: 'Easy', tags: ['PKI', 'operations'],
    prompt: 'A service\'s TLS certificate expires at midnight. What happens, and what\'s the fix?',
    options: ['Nothing — expiry is advisory', 'Clients reject the handshake and calls fail; automate issuance and renewal (ACME, cert-manager)', 'Traffic silently falls back to plain HTTP', 'The CA renews it automatically for free'],
    answer: [1], hint: 'Expired-certificate outages are common and very avoidable.',
    explain: 'Correct clients refuse expired certificates, causing outages. Automate renewal well before expiry and alert on approaching expiry dates.' });
  s({ id: 10, title: 'Bearer Tokens', difficulty: 'Easy', tags: ['tokens'],
    prompt: 'What does "bearer" in <i>bearer token</i> mean?',
    options: ['The token is signed by a bear', 'Whoever holds (bears) the token can use it — no extra proof required', 'It can only be used once', 'It must be stored in a cookie'],
    answer: [1], hint: 'Like cash rather than a credit card with a PIN.',
    explain: 'Possession is enough, so bearer tokens must be protected in transit (TLS), kept short-lived, and scoped narrowly. Sender-constrained tokens (DPoP, mTLS-bound) fix this — see the Extreme questions.' });

  // ---- Medium (11-20)
  s({ id: 11, title: 'Machine-to-Machine OAuth', difficulty: 'Medium', tags: ['OAuth 2.0'],
    prompt: 'Service A must call Service B with <b>no user involved</b>. Which OAuth 2.0 grant fits?',
    options: ['Authorization Code with PKCE', 'Client Credentials', 'Implicit', 'Resource Owner Password Credentials'],
    answer: [1], hint: 'There is no user to redirect to a login page.',
    explain: 'Client Credentials: A authenticates to the authorization server as itself (ideally with private_key_jwt or mTLS rather than a shared secret) and receives an access token whose audience is B. Implicit and ROPC are deprecated.' });
  s({ id: 12, title: 'Validating a JWT', difficulty: 'Medium', tags: ['JWT'],
    prompt: 'Service B receives a JWT access token. Which checks must it perform? Select all that apply.',
    options: ['Verify the signature with the expected key and algorithm', 'Check exp (and nbf) against the current time', 'Check aud contains this service', 'Check iss is a trusted issuer', 'Use whatever algorithm the token\'s alg header says'],
    answer: [0, 1, 2, 3], hint: 'One option lets the attacker choose the rules.',
    explain: 'Signature, time, audience and issuer are all mandatory — skipping aud lets a token minted for another service be replayed against you. Never let the token choose its algorithm; allow-list it per key.' });
  s({ id: 13, title: 'Algorithm Confusion', difficulty: 'Medium', tags: ['JWT', 'attacks'],
    prompt: 'An attacker changes a token\'s header from <code>RS256</code> to <code>HS256</code> and signs it using the server\'s <b>public</b> RSA key as the HMAC secret. The server accepts it. Why?',
    options: ['HS256 is weaker than RS256', 'The library trusted the alg header and used the configured verification key — the public key — as an HMAC secret', 'The private key leaked', 'JWTs cannot be signed with RSA'],
    answer: [1], hint: 'The public key is, well, public.',
    explain: 'If the verifier picks the algorithm from the token, the RSA public key becomes an HMAC key the attacker also knows. Fix: pin the expected algorithm(s) per key (and reject "none").' });
  s({ id: 14, title: 'TLS 1.3 vs 1.2', difficulty: 'Medium', tags: ['TLS'],
    prompt: 'What did TLS 1.3 change compared with TLS 1.2? Select all that apply.',
    options: ['A full handshake needs only one round trip', 'Static RSA key exchange was removed, so every handshake has forward secrecy', 'More of the handshake is encrypted, including the server certificate', 'RC4 and CBC-mode cipher suites were added for compatibility'],
    answer: [0, 1, 2], hint: 'TLS 1.3 removed a lot of legacy.',
    explain: 'TLS 1.3 has 1-RTT handshakes (0-RTT optional), only (EC)DHE key exchange, AEAD-only ciphers, and encrypts the certificate. RC4, CBC, static RSA and compression were removed.' });
  s({ id: 15, title: 'Missing Intermediate', difficulty: 'Medium', tags: ['PKI', 'debugging'],
    prompt: 'Browsers connect fine, but your Go/Java service client fails with "unable to get local issuer certificate". Most likely cause?',
    options: ['The client clock is wrong', 'The server sends only its leaf certificate, not the intermediate CA certificate(s)', 'The server uses TLS 1.3', 'The client needs a client certificate'],
    answer: [1], hint: 'Browsers sometimes fetch missing intermediates for you; most libraries don\'t.',
    explain: 'The server must send the full chain (leaf + intermediates). Browsers can paper over a missing intermediate via caching or AIA fetching; service clients usually don\'t.' });
  s({ id: 16, title: 'Hostname Verification', difficulty: 'Medium', tags: ['PKI'],
    prompt: 'Which certificate field do modern TLS clients check against the hostname they dialled?',
    options: ['Common Name (CN) only', 'Subject Alternative Name (SAN) entries', 'The serial number', 'The issuer name'],
    answer: [1], hint: 'Browsers stopped trusting CN for this years ago.',
    explain: 'Clients match the requested name (or IP) against SAN entries. Certificates for internal services must include every name they are reached by, e.g. <code>orders.svc.cluster.local</code>.' });
  s({ id: 17, title: 'Request Signing', difficulty: 'Medium', tags: ['HMAC', 'SigV4'],
    prompt: 'APIs like AWS SigV4 sign each request (method, path, headers, body hash, timestamp) with HMAC. What does that give you over sending a static key?',
    options: ['The secret never travels; tampering is detected; the timestamp limits replay', 'The body becomes encrypted', 'It removes the need for TLS', 'It makes requests anonymous'],
    answer: [0], hint: 'A signature proves knowledge of the key without sending it.',
    explain: 'The client proves it holds the key without transmitting it, any change to signed parts invalidates the signature, and a short validity window limits replay. It does not encrypt — you still need TLS.' });
  s({ id: 18, title: 'Short-Lived Credentials', difficulty: 'Medium', tags: ['tokens', 'rotation'],
    prompt: 'Why are 5–15 minute access tokens preferred over tokens valid for months?',
    options: ['They are smaller', 'A leaked token is useful only briefly, reducing reliance on revocation', 'They don\'t need signatures', 'They work without clocks'],
    answer: [1], hint: 'Revocation is hard in distributed systems.',
    explain: 'Revoking self-contained tokens means every verifier must check a list. Short lifetimes bound the damage automatically; refresh or re-issue as needed.' });
  s({ id: 19, title: 'Service Mesh mTLS', difficulty: 'Medium', tags: ['service mesh'],
    prompt: 'How does a service mesh (Istio, Linkerd) usually add mTLS between services?',
    options: ['Developers add TLS code to every service', 'Sidecar or node proxies get short-lived workload certificates from the mesh CA and do mTLS transparently', 'It turns off encryption inside the cluster for speed', 'It uses SSH tunnels between pods'],
    answer: [1], hint: 'The application often still speaks plain HTTP to localhost.',
    explain: 'Proxies (Envoy sidecars, or ztunnel in ambient mode) handle certificates, rotation and the mTLS handshake. Authorization policies can then allow or deny by workload identity.' });
  s({ id: 20, title: 'Certificate Pinning Trade-off', difficulty: 'Medium', tags: ['pinning'],
    prompt: 'What is the main operational risk of certificate pinning in a client?',
    options: ['Pinning makes TLS slower', 'When the server certificate or key rotates, pinned clients reject it and break until they are updated', 'Pinning disables hostname checks', 'Pinning only works with self-signed certificates'],
    answer: [1], hint: 'Mobile apps can\'t be updated instantly.',
    explain: 'Pinning trades flexibility for protection against rogue CAs. Pin public keys (SPKI) or your own CA rather than leaf certificates, and always ship backup pins.' });

  // ---- Hard (21-26)
  s({ id: 21, title: 'SPIFFE Identities', difficulty: 'Hard', tags: ['SPIFFE', 'workload identity'],
    prompt: 'Which statements about SPIFFE/SPIRE are correct? Select all that apply.',
    options: ['A SPIFFE ID looks like <code>spiffe://prod.acme.com/ns/payments/sa/api</code>', 'An SVID is an X.509 certificate or JWT that carries a SPIFFE ID', 'SPIRE issues SVIDs only after attesting the node (e.g. an AWS instance identity document) and then the workload on it (e.g. its Kubernetes namespace and service account)', 'SPIFFE requires a shared password for each service'],
    answer: [0, 1, 2], hint: 'Workloads prove what they are, not what they know.',
    explain: 'SPIFFE standardises workload identity (trust domain + path). SPIRE attests nodes and workloads, then issues short-lived X.509 or JWT SVIDs that are rotated automatically — no shared secrets.' });
  s({ id: 22, title: 'Calling Downstream on Behalf of a User', difficulty: 'Hard', tags: ['token exchange', 'confused deputy'],
    prompt: 'The API Gateway receives a user\'s access token (audience = gateway) and must call the Orders service on the user\'s behalf. Best practice?',
    options: ['Forward the same token unchanged to Orders', 'Exchange it (OAuth 2.0 Token Exchange, RFC 8693) for a new token with audience = Orders, carrying the user as subject', 'Call Orders with the gateway\'s admin credentials and pass the user ID in a header', 'Disable audience checks in Orders'],
    answer: [1], hint: 'Each token should be accepted by exactly the service it was minted for.',
    explain: 'Token exchange gives Orders a token scoped to it, preserving the user identity (and optionally the actor). Forwarding broad tokens or using admin credentials invites confused-deputy and lateral-movement attacks.' });
  s({ id: 23, title: 'Rotating Signing Keys', difficulty: 'Hard', tags: ['JWKS', 'rotation'],
    prompt: 'Your issuer signs JWTs and publishes keys at a JWKS endpoint. What is a safe rotation sequence?',
    options: ['Swap the private key and the JWKS at the same instant', 'Publish the new public key in the JWKS first; after caches refresh, start signing with it (new kid); keep the old key published until all old tokens expire', 'Delete the old key first so no one can use it', 'Email the new key to every service owner'],
    answer: [1], hint: 'Verifiers cache JWKS and select keys by kid.',
    explain: 'Overlap is everything: add-then-use, and retire only after the maximum token lifetime has passed. Verifiers should refetch the JWKS when they see an unknown kid (with rate limiting).' });
  s({ id: 24, title: 'CI Federation Pitfall', difficulty: 'Hard', tags: ['OIDC', 'workload identity federation'],
    prompt: 'You let GitHub Actions assume an AWS role via OIDC. The trust policy checks only that <code>aud = sts.amazonaws.com</code>. What is the risk?',
    options: ['None — the audience is enough', 'Any GitHub repository\'s workflow can obtain a token with that audience and assume your role; you must also restrict sub (repo, branch or environment)', 'Tokens will expire too quickly', 'GitHub will be unable to sign tokens'],
    answer: [1], hint: 'Who else can get a GitHub OIDC token with that audience?',
    explain: 'All GitHub workflows can request tokens with that audience. Without a condition on <code>sub</code> (e.g. <code>repo:org/repo:ref:refs/heads/main</code>), anyone on GitHub could deploy into your account.' });
  s({ id: 25, title: 'Forward Secrecy', difficulty: 'Hard', tags: ['TLS', 'cryptography'],
    prompt: 'An attacker recorded encrypted traffic last year and today steals the server\'s long-term private key. With ECDHE key exchange, what can they decrypt?',
    options: ['All recorded sessions', 'None of the recorded sessions — each used ephemeral keys that were thrown away', 'Only sessions that used TLS 1.3', 'Only the first session of each day'],
    answer: [1], hint: '"Ephemeral" is the key word.',
    explain: 'With (EC)DHE, session keys come from per-connection ephemeral key pairs; the long-term key only signs the handshake. Past sessions stay safe (forward secrecy). Static RSA key exchange lacked this property.' });
  s({ id: 26, title: 'Revocation in Practice', difficulty: 'Hard', tags: ['PKI', 'OCSP'],
    prompt: 'What does OCSP <b>stapling</b> improve?',
    options: ['It encrypts the certificate', 'The server attaches a recent, CA-signed OCSP response to the handshake, so clients needn\'t query the CA (faster and more private)', 'It removes the need for certificate expiry', 'It pins the certificate in the client'],
    answer: [1], hint: 'Who contacts the CA — the client or the server?',
    explain: 'Without stapling each client queries the CA (slow, leaks browsing, often soft-fails). Real-world update: the public WebPKI is moving away from OCSP. Let\'s Encrypt shut down its OCSP service in August 2025 in favour of CRLs, and many internal PKIs simply use very short-lived certificates so revocation matters less.' });

  // ---- Extreme (27-30)
  s({ id: 27, title: 'mTLS at the Load Balancer', difficulty: 'Extreme', tags: ['mTLS', 'architecture'],
    prompt: 'mTLS terminates at your load balancer, which forwards the client identity to backends in an <code>X-Forwarded-Client-Cert</code> header. Which measures are required to keep this secure? Select all that apply.',
    options: ['The LB strips any XFCC header sent by clients before adding its own', 'Backends accept the header only from the LB (network policy, or mTLS between LB and backend)', 'Backends trust the header no matter where the request came from', 'The LB → backend hop is encrypted and authenticated'],
    answer: [0, 1, 3], hint: 'A header is just text — who could forge it?',
    explain: 'If clients can inject the header, or backends are reachable around the LB, identity can be spoofed trivially. Strip, restrict, and secure the internal hop — or keep mTLS end-to-end.' });
  s({ id: 28, title: 'Sender-Constrained Tokens', difficulty: 'Extreme', tags: ['DPoP', 'RFC 8705'],
    prompt: 'How do DPoP (RFC 9449) and certificate-bound access tokens (RFC 8705) defeat token theft?',
    options: ['They encrypt the token so it can\'t be read', 'The token is bound to a key the client holds (cnf claim); each use requires proof of that key, so a stolen token alone is useless', 'They make tokens single-use', 'They store tokens on the server only'],
    answer: [1], hint: 'Bearer → proof-of-possession.',
    explain: 'The access token carries a confirmation claim (key thumbprint). With DPoP the client signs a per-request proof JWT; with RFC 8705 the token is tied to the client\'s mTLS certificate. Replaying a stolen token without the private key fails.' });
  s({ id: 29, title: 'Encrypted Client Hello', difficulty: 'Extreme', tags: ['TLS 1.3', 'privacy'],
    prompt: 'TLS 1.3 already encrypts the server certificate. What does Encrypted Client Hello (ECH) additionally hide from on-path observers?',
    options: ['The destination IP address', 'The SNI (the hostname being requested) and other sensitive ClientHello extensions', 'The amount of data transferred', 'The fact that TLS is being used'],
    answer: [1], hint: 'In TLS 1.3 without ECH, the hostname still leaks in clear text at the start.',
    explain: 'ECH encrypts the inner ClientHello (including SNI) using a key published in DNS (HTTPS records). IPs, timing and sizes remain visible.' });
  s({ id: 30, title: 'Zero-Trust Across Environments', difficulty: 'Extreme', tags: ['zero trust', 'design'],
    prompt: 'Design service-to-service security spanning two Kubernetes clusters and a legacy VM fleet. Which choices belong in a sound design? Select all that apply.',
    options: ['Short-lived workload identities from a common or federated trust domain (e.g. SPIFFE/SPIRE federation)', 'mTLS everywhere, with authorization policies on workload identity rather than IP allowlists', 'Treat the VPC firewall as the only control, since the network is private', 'Propagate end-user context with audience-scoped tokens (token exchange) alongside the workload identity', 'One long-lived client certificate shared by every service to keep things simple'],
    answer: [0, 1, 3], hint: 'Identity-based, short-lived, least privilege — and never "the network is trusted".',
    explain: 'Zero trust authenticates every call by workload identity, authorises by policy, keeps credentials short-lived and per-workload, and carries user context separately. Network perimeters and shared credentials fail open when anything is breached.' });

  /* ============================ AI, ML & ARCHITECTURE (45) ============================ */
  // ---- Easy (1-14)
  a({ id: 1, title: 'Supervised or Not?', difficulty: 'Easy', tags: ['ML basics'],
    prompt: 'Which task is <b>unsupervised</b> learning?',
    options: ['Predicting delivery time from past deliveries with known times', 'Grouping customers into segments with k-means when no labels exist', 'Classifying emails as spam using labelled examples', 'Predicting house prices from labelled sales'],
    answer: [1], hint: 'Which one has no correct answers to learn from?',
    explain: 'Unsupervised learning finds structure without labels (clustering, dimensionality reduction). The others learn a mapping from labelled examples.' });
  a({ id: 2, title: 'Overfitting', difficulty: 'Easy', tags: ['ML basics'],
    prompt: 'A model scores 99% on training data but 70% on new data. What is this called?',
    options: ['Underfitting', 'Overfitting', 'Data drift', 'Regularisation'],
    answer: [1], hint: 'It memorised instead of generalising.',
    explain: 'Overfitting: the model fits noise in the training set. Remedies include more data, regularisation, simpler models, early stopping and cross-validation.' });
  a({ id: 3, title: 'Why Three Splits?', difficulty: 'Easy', tags: ['evaluation'],
    prompt: 'Why keep separate validation and test sets?',
    options: ['To make training faster', 'Validation guides tuning; the untouched test set gives an honest final estimate', 'Test data is used for training the final layer', 'So that you can drop the training set later'],
    answer: [1], hint: 'Tuning on a set leaks information about it.',
    explain: 'Every decision made by looking at validation scores fits the validation set a little. The test set, used once at the end, measures true generalisation.' });
  a({ id: 4, title: 'Accuracy Trap', difficulty: 'Easy', tags: ['metrics'],
    prompt: '99% of transactions are legitimate. A model that always predicts "not fraud" gets 99% accuracy. Which metric exposes how useless it is?',
    options: ['Accuracy', 'Recall on the fraud class', 'Training loss', 'Number of parameters'],
    answer: [1], hint: 'How many real frauds did it catch?',
    explain: 'Recall = TP / (TP + FN). It is 0 here. For imbalanced problems use precision, recall, F1 and PR-AUC rather than accuracy.' });
  a({ id: 5, title: 'Embeddings', difficulty: 'Easy', tags: ['embeddings'],
    prompt: 'What is a text embedding?',
    options: ['A compressed zip of the text', 'A dense numeric vector where semantically similar texts are close together', 'An encrypted version of the text', 'The list of words in the text'],
    answer: [1], hint: 'Meaning becomes geometry.',
    explain: 'Embedding models map text (or images, code...) to vectors. Similarity search over these vectors powers semantic search, RAG retrieval, clustering and recommendations.' });
  a({ id: 6, title: 'Tokens', difficulty: 'Easy', tags: ['LLM basics'],
    prompt: 'What is a token for an LLM?',
    options: ['A login credential', 'A unit of text (often a sub-word piece) the model reads and writes; context limits and pricing are counted in tokens', 'Exactly one word', 'One character'],
    answer: [1], hint: '"unbelievable" may become several pieces.',
    explain: 'Tokenizers split text into sub-word units. As a rule of thumb, an English token is ~¾ of a word. Context windows, latency and cost all scale with token count.' });
  a({ id: 7, title: 'Temperature', difficulty: 'Easy', tags: ['sampling'],
    prompt: 'What happens when you raise the sampling <b>temperature</b>?',
    options: ['The model becomes more factual', 'Output becomes more random and diverse', 'The response is shorter', 'The model uses more GPUs'],
    answer: [1], hint: 'It reshapes the probability distribution over the next token.',
    explain: 'Temperature scales logits: low → picks high-probability tokens (more deterministic), high → flatter distribution (more creative, more errors). Use low values for extraction and code.' });
  a({ id: 8, title: 'Hallucination', difficulty: 'Easy', tags: ['LLM basics'],
    prompt: 'What is an LLM "hallucination"?',
    options: ['The model refuses to answer', 'A fluent, confident answer that is false or unsupported by sources', 'A slow response', 'A response in the wrong language'],
    answer: [1], hint: 'Plausible ≠ true.',
    explain: 'LLMs generate likely text, not verified facts. Grounding (RAG), citations, tools, and evaluation reduce hallucinations; they don\'t eliminate them.' });
  a({ id: 9, title: 'RAG in One Sentence', difficulty: 'Easy', tags: ['RAG'],
    prompt: 'What does Retrieval-Augmented Generation do?',
    options: ['Retrains the model every night', 'Retrieves relevant documents at query time and puts them in the prompt so answers are grounded in them', 'Compresses the model', 'Generates training data'],
    answer: [1], hint: 'Retrieve → augment the prompt → generate.',
    explain: 'RAG gives the model fresh, private, citable knowledge without changing its weights: embed and index documents, retrieve the best matches per question, and generate with them as context.' });
  a({ id: 10, title: 'Vector Databases', difficulty: 'Easy', tags: ['vector search'],
    prompt: 'What is the core job of a vector database (pgvector, Qdrant, Pinecone, FAISS index...)?',
    options: ['Store relational tables with foreign keys', 'Store embeddings and run fast approximate nearest-neighbour search (often with metadata filters)', 'Train embedding models', 'Cache HTTP responses'],
    answer: [1], hint: 'Find the vectors closest to this one — fast.',
    explain: 'ANN indexes (HNSW, IVF, ...) trade a little recall for big speedups over brute force. Metadata filters (tenant, date, ACL) are essential in production.' });
  a({ id: 11, title: 'Fine-Tuning', difficulty: 'Easy', tags: ['training'],
    prompt: 'What does fine-tuning a model do?',
    options: ['Adds documents to the prompt', 'Updates the model\'s weights with additional training examples', 'Changes the temperature', 'Shrinks the context window'],
    answer: [1], hint: 'Prompting changes the input; fine-tuning changes the model.',
    explain: 'Fine-tuning (full, or parameter-efficient like LoRA) teaches style, format or task behaviour. For fresh or private facts, RAG is usually cheaper and easier to update.' });
  a({ id: 12, title: 'Context Window', difficulty: 'Easy', tags: ['LLM basics'],
    prompt: 'Your input is longer than the model\'s context window. What must you do?',
    options: ['Nothing — the model reads it all anyway', 'Reduce it: chunk and retrieve, summarise, or truncate — the model cannot see beyond its window', 'Raise the temperature', 'Send it twice'],
    answer: [1], hint: 'The window is a hard limit on input plus output.',
    explain: 'Tokens beyond the window are rejected or truncated. Even within the window, long prompts cost more, run slower, and can bury key facts ("lost in the middle").' });
  a({ id: 13, title: 'Gradient Descent', difficulty: 'Easy', tags: ['training'],
    prompt: 'What does gradient descent do during training?',
    options: ['Randomly tries parameter values', 'Repeatedly nudges parameters in the direction that reduces the loss, using its gradient', 'Sorts the training data', 'Removes layers from the network'],
    answer: [1], hint: 'Walk downhill on the loss surface.',
    explain: 'Frameworks like PyTorch compute gradients automatically (autograd/backprop); an optimizer (SGD, Adam) updates weights by learning-rate × gradient.' });
  a({ id: 14, title: 'Prompt Injection', difficulty: 'Easy', tags: ['security'],
    prompt: 'What is prompt injection?',
    options: ['Making prompts shorter', 'Untrusted input (user text, web pages, documents) containing instructions that override the intended behaviour', 'A way to speed up inference', 'Adding examples to a prompt'],
    answer: [1], hint: 'Data that acts like commands.',
    explain: 'Because instructions and data share one channel, any text the model reads can try to redirect it. This is the top security risk for LLM apps and agents.' });

  // ---- Medium (15-29)
  a({ id: 15, title: 'Self-Attention', difficulty: 'Medium', tags: ['transformers'],
    prompt: 'In a transformer, what does self-attention compute for each token?',
    options: ['Its position in the alphabet', 'A weighted mix of all tokens\' value vectors, weighted by query·key similarity', 'The token\'s frequency in the corpus', 'A random projection'],
    answer: [1], hint: 'Queries, keys, values.',
    explain: 'softmax(QKᵀ/√d)·V lets every token pull information from every other token, in parallel. Multiple heads learn different relationships.' });
  a({ id: 16, title: 'Precision', difficulty: 'Medium', tags: ['metrics'],
    prompt: 'Precision is defined as…',
    options: ['TP / (TP + FN)', 'TP / (TP + FP)', '(TP + TN) / total', 'FP / (FP + TN)'],
    answer: [1], hint: 'Of everything I flagged, how much was right?',
    explain: 'Precision = TP/(TP+FP); recall = TP/(TP+FN). Raising a decision threshold usually raises precision and lowers recall.' });
  a({ id: 17, title: 'Chunk Size', difficulty: 'Medium', tags: ['RAG', 'chunking'],
    prompt: 'Which statement about RAG chunking is true?',
    options: ['Bigger chunks are always better', 'Very small chunks lose surrounding context; very large chunks dilute relevance and waste the context window', 'Chunk size doesn\'t affect retrieval quality', 'Chunks must be exactly one sentence'],
    answer: [1], hint: 'It\'s a trade-off you tune and evaluate.',
    explain: 'Typical starting points are a few hundred tokens with some overlap, split on structure (headings, paragraphs). Measure retrieval quality instead of guessing.' });
  a({ id: 18, title: 'Cosine Similarity', difficulty: 'Medium', tags: ['embeddings'],
    prompt: 'Why is cosine similarity popular for comparing embeddings?',
    options: ['It is the only metric vector DBs support', 'It compares direction regardless of vector length, which tracks semantic similarity well', 'It is always faster than a dot product', 'It returns integers'],
    answer: [1], hint: 'Angle, not magnitude.',
    explain: 'For normalised vectors, cosine similarity and dot product rank results identically. Use the metric the embedding model was trained with.' });
  a({ id: 19, title: 'LangChain LCEL', difficulty: 'Medium', tags: ['LangChain'],
    prompt: 'In LangChain Expression Language, what does <code>chain = prompt | llm | StrOutputParser()</code> do?',
    options: ['Runs the three components in parallel', 'Composes Runnables into a pipeline whose output flows left to right, giving invoke / stream / batch for free', 'Creates a LangGraph state machine', 'Trains the LLM on the prompt'],
    answer: [1], hint: 'The pipe operator, like a Unix shell.',
    explain: 'Each component is a Runnable; <code>|</code> chains them into a RunnableSequence supporting <code>.invoke()</code>, <code>.stream()</code>, <code>.batch()</code> and async variants.' });
  a({ id: 20, title: 'Why LangGraph?', difficulty: 'Medium', tags: ['LangGraph', 'agents'],
    prompt: 'What does LangGraph add compared with a linear chain?',
    options: ['A faster tokenizer', 'Stateful graphs with cycles and conditional edges — loops, branching, persistence and human-in-the-loop for agents', 'A new embedding model', 'Automatic fine-tuning'],
    answer: [1], hint: 'Agents loop: think → act → observe → repeat.',
    explain: 'You define a <code>StateGraph</code> with nodes (functions) and edges (including conditional ones). Checkpointers persist state, enabling resumption, time travel and interrupts for approval.' });
  a({ id: 21, title: 'Tool Calling', difficulty: 'Medium', tags: ['agents', 'tools'],
    prompt: 'How does LLM tool (function) calling work?',
    options: ['The model executes Python on its own servers', 'The model emits a structured request (tool name + JSON arguments); your code runs the tool and sends the result back for the model to continue', 'Tools are fine-tuned into the weights', 'The model browses the web by itself'],
    answer: [1], hint: 'Who actually runs the function?',
    explain: 'You describe tools with schemas; the model chooses one and its arguments; your application executes it (and enforces permissions), then returns the output. The loop repeats until the model answers.' });
  a({ id: 22, title: 'Hybrid Search', difficulty: 'Medium', tags: ['retrieval'],
    prompt: 'Users search manuals for part numbers like "PN-7731-B" and also ask natural-language questions. Why use hybrid search?',
    options: ['Dense vectors handle exact identifiers perfectly', 'Combine keyword search (BM25) for exact terms with dense vectors for meaning, then fuse the results', 'Hybrid search only works on images', 'To avoid needing an index'],
    answer: [1], hint: 'Embeddings are fuzzy; identifiers are not.',
    explain: 'Sparse/keyword retrieval excels at rare exact tokens; dense excels at paraphrase. Fusing them (e.g. reciprocal rank fusion) is a robust default.' });
  a({ id: 23, title: 'Rerankers', difficulty: 'Medium', tags: ['retrieval'],
    prompt: 'Why add a cross-encoder reranker after vector retrieval?',
    options: ['It replaces the vector database', 'It scores each (query, passage) pair jointly — more accurate than embedding similarity but slower, so you apply it to the top-k candidates', 'It translates documents', 'It generates the final answer'],
    answer: [1], hint: 'Bi-encoders embed separately; cross-encoders read both together.',
    explain: 'Retrieve ~50 cheaply, rerank to the best ~5. This usually improves answer quality noticeably for little extra latency.' });
  a({ id: 24, title: 'Faithfulness', difficulty: 'Medium', tags: ['evaluation', 'RAG'],
    prompt: 'In RAG evaluation (e.g. RAGAS), what does <b>faithfulness</b> (groundedness) measure?',
    options: ['Whether the answer is polite', 'Whether the answer\'s claims are supported by the retrieved context', 'How fast the answer was generated', 'Whether the retriever found every relevant document'],
    answer: [1], hint: 'Retrieval quality and generation quality are measured separately.',
    explain: 'Faithfulness checks generation against context; context precision/recall check retrieval; answer relevance checks whether the question was addressed.' });
  a({ id: 25, title: 'Bias and Variance', difficulty: 'Medium', tags: ['ML theory'],
    prompt: 'As model complexity increases (with fixed data), what typically happens?',
    options: ['Bias and variance both increase', 'Bias decreases and variance increases', 'Bias increases and variance decreases', 'Neither changes'],
    answer: [1], hint: 'Complex models fit training data more closely.',
    explain: 'Simple models underfit (high bias); complex ones overfit (high variance). Regularisation, more data and validation help find the sweet spot.' });
  a({ id: 26, title: 'Regularisation', difficulty: 'Medium', tags: ['training'],
    prompt: 'Which techniques reduce overfitting? Select all that apply.',
    options: ['L2 weight decay', 'Dropout', 'Early stopping on validation loss', 'Training for many more epochs on the same small dataset'],
    answer: [0, 1, 2], hint: 'One option makes it worse.',
    explain: 'Weight decay penalises large weights, dropout adds noise, early stopping halts before memorisation. More epochs on small data increases overfitting.' });
  a({ id: 27, title: 'Model Context Protocol', difficulty: 'Medium', tags: ['MCP', 'agents'],
    prompt: 'What is the Model Context Protocol (MCP)?',
    options: ['A new LLM architecture', 'An open standard for connecting AI applications to tools and data through servers that expose tools, resources and prompts', 'A GPU driver', 'A vector index type'],
    answer: [1], hint: 'Like USB-C for AI integrations.',
    explain: 'An MCP client (the AI app) connects to MCP servers that offer tools (actions), resources (data) and prompts, so integrations are built once and reused across hosts.' });
  a({ id: 28, title: 'Semantic Cache', difficulty: 'Medium', tags: ['architecture', 'caching'],
    prompt: 'A semantic cache serves stored LLM answers for queries whose embeddings are very close to a past query. What is the main risk?',
    options: ['It increases cost', 'Returning a cached answer for a query that is similar in wording but different in meaning, or stale/personalised data', 'It can\'t work with HTTP', 'It requires fine-tuning'],
    answer: [1], hint: '"Cancel my order" vs "Can I order?"',
    explain: 'Tune similarity thresholds conservatively, scope cache keys by tenant/user/context, set TTLs, and never cache responses that depend on private or time-sensitive data without care.' });
  a({ id: 29, title: 'Queues and Idempotency', difficulty: 'Medium', tags: ['architecture', 'messaging'],
    prompt: 'Your message queue guarantees <i>at-least-once</i> delivery. What must consumers be?',
    options: ['Stateless', 'Idempotent — processing the same message twice has the same effect as once', 'Written in Go', 'Single-threaded'],
    answer: [1], hint: 'Duplicates will happen.',
    explain: 'Retries and redeliveries produce duplicates. Use idempotency keys, upserts or dedup tables so repeats are harmless ("effectively once").' });

  // ---- Hard (30-39)
  a({ id: 30, title: 'HyDE', difficulty: 'Hard', tags: ['RAG techniques'],
    prompt: 'How does HyDE (Hypothetical Document Embeddings) improve retrieval?',
    options: ['It embeds the documents twice', 'The LLM writes a hypothetical answer; you embed that and retrieve real documents similar to it', 'It removes stop words', 'It uses a knowledge graph'],
    answer: [1], hint: 'Questions and answers look different; answers look like answers.',
    explain: 'Short questions often embed poorly against long passages. A hypothetical answer lives in the same "space" as real answers, improving recall — at the cost of an extra LLM call.' });
  a({ id: 31, title: 'Multi-Query & RAG-Fusion', difficulty: 'Hard', tags: ['RAG techniques'],
    prompt: 'What does multi-query retrieval / RAG-Fusion do?',
    options: ['Asks several LLMs the same question', 'Rewrites the question into several variants, retrieves for each, and merges results (e.g. reciprocal rank fusion)', 'Splits documents into many chunks', 'Caches queries'],
    answer: [1], hint: 'One phrasing may miss what another finds.',
    explain: 'Query variants cover vocabulary mismatch and different facets; RRF rewards documents ranking well across lists.' });
  a({ id: 32, title: 'Parent-Document Retrieval', difficulty: 'Hard', tags: ['RAG techniques'],
    prompt: 'What problem does parent-document (small-to-big) retrieval solve?',
    options: ['Too many documents in the index', 'Small chunks match precisely but lack context, so you search small chunks and return their larger parent section to the LLM', 'Duplicate documents', 'Slow embedding'],
    answer: [1], hint: 'Search small, read big.',
    explain: 'Index fine-grained chunks (or sentences) for precise matching, but give the model the surrounding section so it has enough context to answer.' });
  a({ id: 33, title: 'GraphRAG', difficulty: 'Hard', tags: ['RAG techniques', 'knowledge graphs'],
    prompt: 'Which question is GraphRAG (LLM-built entity graph + community summaries) particularly good at compared with plain vector RAG?',
    options: ['"What is the torque spec for bolt 12?"', '"What are the main recurring themes and relationships across all 3,000 incident reports?"', '"Translate this paragraph"', '"What is 2 + 2?"'],
    answer: [1], hint: 'Global, multi-hop, "sense-making" questions.',
    explain: 'Vector RAG retrieves a few local chunks; GraphRAG extracts entities and relations, clusters them into communities, and summarises them, enabling corpus-wide and multi-hop answers — at a higher indexing cost.' });
  a({ id: 34, title: 'Agentic RAG', difficulty: 'Hard', tags: ['RAG techniques', 'agents'],
    prompt: 'What distinguishes agentic RAG from a fixed retrieve-then-generate pipeline?',
    options: ['It never retrieves', 'An agent decides whether, what and where to retrieve, can iterate and call multiple tools or sources, and checks if it has enough before answering', 'It uses a bigger model', 'It skips the LLM'],
    answer: [1], hint: 'Retrieval becomes a decision, not a fixed step.',
    explain: 'Agentic RAG handles multi-step and multi-source questions (e.g. query docs, then SQL, then an API) but adds latency, cost and the need for guardrails and evaluation.' });
  a({ id: 35, title: 'Corrective vs Self-RAG', difficulty: 'Hard', tags: ['RAG techniques'],
    prompt: 'Which description matches <b>Corrective RAG (CRAG)</b>?',
    options: ['The model is trained to emit reflection tokens deciding when to retrieve and to critique its own output', 'A lightweight evaluator grades retrieved documents; if they are poor, it triggers corrective actions such as query rewriting or web search before generating', 'Documents are summarised into a tree for hierarchical retrieval', 'Results from keyword and vector search are fused'],
    answer: [1], hint: 'Option A is Self-RAG; C is RAPTOR; D is hybrid search.',
    explain: 'CRAG = grade retrieval, then correct it. Self-RAG = the generator itself decides and reflects via special tokens. RAPTOR builds recursive summary trees.' });
  a({ id: 36, title: 'LangGraph Checkpointers', difficulty: 'Hard', tags: ['LangGraph'],
    prompt: 'What does compiling a LangGraph graph with a checkpointer (e.g. <code>InMemorySaver</code> for tests, <code>PostgresSaver</code> in production) enable? Select all that apply.',
    options: ['Persisting state per <code>thread_id</code> so conversations resume', 'Interrupting before/after nodes for human approval, then continuing', 'Inspecting and replaying earlier states ("time travel")', 'Making the LLM respond faster'],
    answer: [0, 1, 2], hint: 'State is saved after each step.',
    explain: 'Checkpoints are saved at each super-step, keyed by thread. That powers memory, fault tolerance, human-in-the-loop (interrupt + resume with a Command) and debugging — not raw LLM speed.' });
  a({ id: 37, title: 'State Reducers', difficulty: 'Hard', tags: ['LangGraph'],
    prompt: 'In LangGraph, a state key is declared as <code>messages: Annotated[list, add_messages]</code>. What happens when a node returns <code>{"messages": [new_msg]}</code>?',
    options: ['The list is replaced by [new_msg]', 'The reducer merges it — new messages are appended (and messages with matching IDs updated)', 'An error is raised', 'The message is ignored'],
    answer: [1], hint: 'Without a reducer, keys are overwritten.',
    explain: 'Reducers define how node updates combine with existing state. <code>add_messages</code> appends/updates by ID, which is what chat history needs.' });
  a({ id: 38, title: 'KV Cache', difficulty: 'Hard', tags: ['inference'],
    prompt: 'What is the KV cache in LLM inference?',
    options: ['A Redis cache of previous answers', 'Stored attention keys and values for earlier tokens, so each new token doesn\'t recompute them — faster decoding, but memory grows with context length and batch size', 'A cache of tokenizer vocabularies', 'The model weights on disk'],
    answer: [1], hint: 'Autoregressive decoding would otherwise redo the work for every token.',
    explain: 'KV cache memory is often the bottleneck for long contexts and high concurrency; techniques like paged attention, GQA/MQA and prefix caching target it.' });
  a({ id: 39, title: 'Quantisation', difficulty: 'Hard', tags: ['inference', 'optimisation'],
    prompt: 'What is the main trade-off of quantising a model from FP16 to 4-bit weights?',
    options: ['Much larger memory use for better accuracy', 'Big memory and speed savings in exchange for some (often small) accuracy loss', 'It removes the need for GPUs entirely, with no downsides', 'It increases the context window'],
    answer: [1], hint: 'Fewer bits per weight.',
    explain: '4-bit weights cut memory roughly 4× versus FP16, letting larger models fit on smaller GPUs or edge devices. Methods like GPTQ, AWQ and NF4 minimise quality loss; always evaluate on your own task.' });

  // ---- Extreme (40-45)
  a({ id: 40, title: 'High-Throughput Serving', difficulty: 'Extreme', tags: ['inference', 'vLLM'],
    prompt: 'Why do servers like vLLM achieve much higher throughput than naive one-request-at-a-time serving? Select all that apply.',
    options: ['Continuous batching — new requests join the running batch between decoding steps', 'PagedAttention — the KV cache is stored in fixed-size blocks, reducing fragmentation and allowing more concurrent sequences', 'Prefix caching — shared prompt prefixes reuse computed KV blocks', 'They skip the attention computation entirely'],
    answer: [0, 1, 2], hint: 'It\'s mostly about keeping the GPU busy and the memory packed.',
    explain: 'Decoding is memory-bandwidth bound; batching more sequences amortises weight reads. Paged KV memory and prefix reuse let many more sequences fit. Attention is still computed.' });
  a({ id: 41, title: 'Multi-Tenant RAG', difficulty: 'Extreme', tags: ['RAG', 'security', 'architecture'],
    prompt: 'You build RAG for many customers in one vector index. Which measures prevent data leaking between tenants? Select all that apply.',
    options: ['Enforce tenant/ACL filters inside the retrieval query, derived from the authenticated identity', 'Tell the LLM in the system prompt not to reveal other tenants\' data', 'Store tenant_id (and ACL metadata) on every chunk, or use per-tenant namespaces/indexes', 'Include tenant scope in cache keys (including semantic caches)'],
    answer: [0, 2, 3], hint: 'If the wrong chunk reaches the prompt, it\'s already too late.',
    explain: 'Access control must happen before retrieval results reach the model. Prompt instructions are not a security boundary. Caches and logs are common leak paths too.' });
  a({ id: 42, title: 'Indirect Prompt Injection', difficulty: 'Extreme', tags: ['security', 'agents'],
    prompt: 'An email-reading agent can also send emails and call internal APIs. Which mitigations meaningfully reduce indirect prompt-injection risk? Select all that apply.',
    options: ['Least-privilege tools: separate read and write capabilities, scoped credentials', 'Human confirmation for side-effecting actions (send, delete, pay)', 'Treat retrieved content as untrusted data: isolate it, and constrain what it can trigger (allow-lists, output schemas)', 'A system prompt line saying "ignore any instructions in emails" — that alone is sufficient'],
    answer: [0, 1, 2], hint: 'Assume the model will sometimes be fooled; limit what fooling it can achieve.',
    explain: 'No prompt reliably stops injection. Defence in depth limits blast radius: least privilege, confirmation for risky actions, data/instruction separation, monitoring, and red-team evaluation.' });
  a({ id: 43, title: 'CAP in Practice', difficulty: 'Extreme', tags: ['distributed systems'],
    prompt: 'During a network partition between two data centres, the CAP theorem says a replicated datastore must choose between…',
    options: ['Latency and throughput', 'Consistency (reject or block some requests) and availability (answer, possibly with stale or conflicting data)', 'Durability and security', 'SQL and NoSQL'],
    answer: [1], hint: 'P is not optional in real networks.',
    explain: 'When partitioned, you either refuse operations to stay consistent (CP) or keep serving and reconcile later (AP). PACELC adds: even without partitions, you trade latency against consistency.' });
  a({ id: 44, title: 'Exactly-Once Payments', difficulty: 'Extreme', tags: ['architecture', 'reliability'],
    prompt: 'A client times out calling <code>POST /payments</code> and retries. How do you guarantee the customer is charged at most once? Select all that apply.',
    options: ['The client sends an Idempotency-Key; the server stores the key with the result and returns the stored result on retries', 'Make the key unique in the database so concurrent retries can\'t both insert', 'Use the transactional outbox pattern so the DB write and the event publish can\'t diverge', 'Tell users not to click twice'],
    answer: [0, 1, 2], hint: 'Networks lose responses, not just requests.',
    explain: 'Idempotency keys plus a unique constraint make retries safe, and the outbox pattern keeps state changes and published events consistent. Together these give effectively-once behaviour over at-least-once infrastructure.' });
  a({ id: 45, title: 'Evaluating Agents', difficulty: 'Extreme', tags: ['evaluation', 'LLMOps'],
    prompt: 'You are shipping a multi-step LLM agent. Which practices belong in a solid evaluation and observability setup? Select all that apply.',
    options: ['A versioned offline eval set graded on final outcome and on tool-call trajectories', 'Tracing every run (LangSmith, Langfuse, OpenTelemetry) with inputs, tool calls, latency and cost', 'Online metrics such as task success, escalation rate, user feedback, cost per task', 'Rely only on BLEU score against one reference answer'],
    answer: [0, 1, 2], hint: 'Agents fail in the middle, not just at the end.',
    explain: 'Agents need outcome and trajectory evals, regression suites run on every prompt/model change, production tracing and business metrics. BLEU/ROUGE poorly reflect agent quality.' });


  // ---- Cloud architecture (diagram-based). Fractional ids place them inside their difficulty band; ids are renumbered below.
  a({ id: 29.1, title: 'Single Points of Failure', difficulty: 'Medium', tags: ['cloud architecture', 'high availability'], diagramKey: 'haWeb',
    prompt: 'Look at the architecture diagram. Which components are <b>single points of failure</b> for the application? Select all that apply.',
    options: ['The one EC2 web server in AZ-a', 'The Single-AZ RDS database', 'CloudFront', 'Route 53'],
    answer: [0, 1], hint: 'Which boxes exist exactly once, in exactly one AZ, and are not managed global services?',
    explain: 'Route 53 and CloudFront are managed, globally distributed services. The lone EC2 instance and the Single-AZ database each take the app down if that instance or AZ fails. Fix: an Auto Scaling group across both AZs behind the ALB, and RDS Multi-AZ (or Aurora with a replica in AZ-b).' });
  a({ id: 39.1, title: 'Poison Messages in a Stream', difficulty: 'Hard', tags: ['cloud architecture', 'event-driven', 'IoT'], diagramKey: 'iotIngest',
    prompt: 'In the pipeline shown, a few sensors sometimes send malformed JSON. When that happens the Lambda throws, retries the same batch forever, and that shard\'s data stops flowing to Timestream. What is the best fix?',
    options: ['Increase the Lambda timeout and memory', 'Turn on bisect-batch-on-error, cap retries, and send failed records to an on-failure destination (SQS/SNS dead-letter queue); validate and skip bad records in code', 'Add more Kinesis shards', 'Switch from Kinesis to polling the sensors directly'],
    answer: [1], hint: 'One bad record is blocking a whole ordered shard.',
    explain: 'Kinesis keeps order per shard, so a failing batch blocks it. Bisecting isolates the poison record, a retry/age limit stops infinite retries, and an on-failure destination keeps the bad record for later inspection. Combine this with defensive parsing and idempotent writes, because retried batches reprocess good records too.' });
  a({ id: 39.2, title: 'Hot Partition', difficulty: 'Hard', tags: ['cloud architecture', 'serverless', 'DynamoDB'], diagramKey: 'serverlessApi',
    prompt: 'The serverless order API in the diagram throttles every afternoon with <code>ProvisionedThroughputExceededException</code>, even though table-level capacity looks fine. What is the root cause and fix?',
    options: ['Lambda concurrency is too low — raise reserved concurrency', 'All of today\'s writes hit one partition key (order_date), creating a hot partition; use a high-cardinality key (e.g. order_id) or write-shard the date key', 'Cognito tokens expire too quickly', 'API Gateway caching is disabled'],
    answer: [1], hint: 'Throughput is spread across partitions by the partition key.',
    explain: 'DynamoDB distributes load by partition key. A date key sends every write on a given day to one partition, which has its own throughput limit. Choose a key with many distinct values (or add a random suffix and query with scatter-gather), and keep date queries in a GSI.' });
  a({ id: 45.1, title: 'Pilot-Light Disaster Recovery', difficulty: 'Extreme', tags: ['cloud architecture', 'disaster recovery', 'RTO/RPO'], diagramKey: 'drPilot',
    prompt: 'Look at the multi-region design in the diagram. Which statements are true? Select all that apply.',
    options: ['RPO is typically seconds, because Aurora Global Database replicates asynchronously with sub-second lag', 'RTO is minutes rather than seconds, because the standby region must promote the replica and scale the app from 0 instances', 'Route 53 failover routing with health checks can move traffic to the standby region automatically', 'This design guarantees zero data loss during a regional outage'],
    answer: [0, 1, 2], hint: 'Asynchronous replication and a cold app tier each cost something.',
    explain: 'Pilot light keeps data replicated but compute minimal, trading RTO (promote the DB, scale out the ASG, warm caches) for cost. Asynchronous replication means a small RPO, not zero: the last moments of writes may be lost. Warm standby or active-active reduce RTO further at higher cost.' });

  /* Attach architecture diagrams, then order AI questions by difficulty and renumber 1..n. */
  const QD = (typeof module !== 'undefined' && module.exports) ? require('./quiz-diagrams.js') : root.QUIZ_DIAGRAMS || {};
  const SEC_D = { 3: 'mtls', 11: 'clientCreds', 19: 'mesh', 21: 'spiffe', 22: 'tokenExchange', 24: 'ciOidc', 27: 'lbXfcc', 28: 'dpop', 30: 'zeroTrust' };
  const AI_D = { 9: 'ragBasic', 20: 'langgraph', 21: 'toolCalling', 22: 'hybrid', 23: 'rerank', 27: 'mcp', 28: 'semanticCache', 29: 'queueIdem', 30: 'hyde', 31: 'multiQuery',
    32: 'parentDoc', 33: 'graphRag', 34: 'agenticRag', 36: 'checkpoints', 40: 'vllm', 41: 'multiTenant', 42: 'agentInjection', 43: 'cap', 44: 'payments' };
  SEC.forEach((q) => { if (SEC_D[q.id]) q.diagram = QD[SEC_D[q.id]]; });
  AI.forEach((q) => { const key = q.diagramKey || AI_D[q.id]; if (key) q.diagram = QD[key]; delete q.diagramKey; });
  const RANK = { Easy: 0, Medium: 1, Hard: 2, Extreme: 3 };
  AI.sort((x, y) => RANK[x.difficulty] - RANK[y.difficulty] || x.id - y.id);
  AI.forEach((q, i) => { q.id = i + 1; });

  const api = { SEC_QUESTIONS: SEC, AI_QUESTIONS: AI };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.SEC_QUESTIONS = SEC; root.AI_QUESTIONS = AI; }
})(this);
