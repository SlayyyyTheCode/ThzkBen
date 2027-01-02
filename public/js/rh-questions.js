/*
 * Red Hat / OpenShift & Ansible — concept quiz for the Customer Success Engineer /
 * Solution Architect technical interview. Same shape as quizzes.js:
 *   { id, title, difficulty, tags, prompt, options, answer:[indexes], hint, explain }
 * answer with >1 index => "select all that apply". Questions are authored with
 * arbitrary ids, then sorted by difficulty and renumbered 1..n at the bottom.
 */
(function (root) {
  const RH = [];
  const q = (o) => RH.push(Object.assign({ tags: [] }, o));

  /* ============================ OPENSHIFT / KUBERNETES CORE ============================ */
  q({ id: 101, title: 'What OpenShift Is', difficulty: 'Easy', tags: ['OpenShift', 'positioning'],
    prompt: 'In one sentence to a customer exec, what is Red Hat OpenShift?',
    options: [
      'A public cloud that competes with AWS and Azure',
      'An enterprise Kubernetes platform (a hardened, supported Kubernetes distribution plus developer, security and operations tooling) that runs on-prem, in any cloud, or at the edge',
      'A replacement for RHEL',
      'A CI/CD tool like Jenkins'],
    answer: [1], hint: 'Kubernetes is the engine; OpenShift is the whole car plus the warranty.',
    explain: 'OpenShift is Red Hat\'s enterprise Kubernetes platform: upstream Kubernetes plus an opinionated, supported stack (integrated registry, routes, RBAC/SCC, OAuth, monitoring, logging, CI/CD, operators) that runs consistently across on-prem, every major cloud, and edge. That "same platform everywhere" story is the open hybrid cloud pitch.' });

  q({ id: 102, title: 'Pod vs Container', difficulty: 'Easy', tags: ['Kubernetes', 'core objects'],
    prompt: 'What is a Pod in Kubernetes?',
    options: [
      'Another word for a container',
      'The smallest deployable unit — one or more containers that share a network namespace (one IP) and can share storage, scheduled together on one node',
      'A physical server in the cluster',
      'A namespace for a team'],
    answer: [1], hint: 'Usually one app container, sometimes a helper sidecar beside it.',
    explain: 'A Pod wraps one or more co-located containers that share an IP, port space and optional volumes, and are always scheduled onto the same node. You rarely create Pods directly — a Deployment manages them so they self-heal and scale.' });

  q({ id: 103, title: 'The Reconciliation Loop', difficulty: 'Easy', tags: ['Kubernetes', 'control loop'],
    prompt: 'Kubernetes is described as "declarative". What does that mean in practice?',
    options: [
      'You run imperative commands step by step to change the cluster',
      'You declare the desired state (e.g. "3 replicas of this image"); controllers continuously reconcile actual state toward it, recreating anything that drifts or dies',
      'It only works if you write YAML by hand',
      'The cluster state is read-only'],
    answer: [1], hint: 'Kill a pod and another appears — nobody told it to.',
    explain: 'You submit desired state to the API server; controllers watch and drive reality toward that state in a loop. This is why pods self-heal and why GitOps works — Git becomes the single source of desired state.' });

  q({ id: 104, title: 'Deployment vs Pod vs Service', difficulty: 'Easy', tags: ['Kubernetes', 'core objects'],
    prompt: 'Match the intent: you want 3 identical, self-healing, rolling-upgradeable replicas reachable at one stable internal address. Which objects do you need?',
    options: [
      'A Deployment (manages the ReplicaSet/Pods) and a Service (stable virtual IP + DNS load-balancing across the pods)',
      'Three Pods and nothing else',
      'A Route only',
      'A StatefulSet and an Ingress only'],
    answer: [0], hint: 'One object owns the pods, another gives them a front door inside the cluster.',
    explain: 'The Deployment declares replicas and handles rolling updates and self-healing. A Service gives those ephemeral pods one stable ClusterIP and DNS name, load-balancing to healthy pods via label selectors. External access is then layered on with a Route (OpenShift) or Ingress.' });

  q({ id: 105, title: 'Routes vs Ingress', difficulty: 'Medium', tags: ['OpenShift', 'networking'],
    prompt: 'How does an OpenShift Route relate to a Kubernetes Ingress?',
    options: [
      'They are unrelated; Routes are for storage',
      'Route is OpenShift\'s native north-south HTTP(S) object (predates Ingress) with built-in TLS termination modes (edge/passthrough/re-encrypt); OpenShift also supports standard Ingress, which it implements via Routes under the hood',
      'Ingress is proprietary to OpenShift',
      'Routes only work for internal traffic'],
    answer: [1], hint: 'Both expose a Service to the outside; one is Red Hat\'s, one is upstream.',
    explain: 'Routes are OpenShift\'s long-standing way to expose a Service externally through the router (HAProxy/Ingress Controller), with edge, passthrough and re-encrypt TLS. Standard Kubernetes Ingress objects are supported too and are reconciled into Routes, so portable manifests still work.' });

  q({ id: 106, title: 'Why Not Just Vanilla Kubernetes?', difficulty: 'Medium', tags: ['OpenShift', 'positioning'],
    prompt: 'A customer asks "we already run upstream Kubernetes — why pay for OpenShift?" Which are legitimate differentiators? Select all that apply.',
    options: [
      'An integrated, supported stack: installer/upgrades, monitoring, logging, registry, CI/CD, service mesh, all life-cycled together and backed by one support contract',
      'Security defaults out of the box: SCC, non-root by default, OAuth/OIDC integration, an admission/compliance story',
      'A single consistent platform across on-prem, clouds and edge, with a 10-year-ish lifecycle and certified operator ecosystem',
      'OpenShift makes Kubernetes run faster by rewriting the scheduler in Rust'],
    answer: [0, 1, 2], hint: 'The value is curation, security defaults, lifecycle and support — not a secret faster core.',
    explain: 'OpenShift is still certified-conformant Kubernetes; the value is the curated, security-hardened, fully life-cycled stack plus enterprise support and a consistent experience everywhere. It does not replace the Kubernetes scheduler with a faster proprietary one — the differentiation is operational, not raw core performance.' });

  q({ id: 107, title: 'Projects and Namespaces', difficulty: 'Easy', tags: ['OpenShift', 'multi-tenancy'],
    prompt: 'In OpenShift, what is a Project?',
    options: [
      'A Git repository',
      'A Kubernetes Namespace with additional annotations and default RBAC/quota, used as the unit of multi-tenancy and isolation',
      'A physical cluster',
      'A type of Pod'],
    answer: [1], hint: 'It is the tenant boundary teams get.',
    explain: 'A Project is a Namespace plus OpenShift metadata and sane default RBAC. It is the primary soft multi-tenancy boundary — you scope quotas, limit ranges, network policy and role bindings to it so teams share a cluster safely.' });

  q({ id: 108, title: 'Soft vs Hard Multi-Tenancy', difficulty: 'Hard', tags: ['OpenShift', 'multi-tenancy', 'architecture'],
    prompt: 'A regulated customer wants "strong isolation between tenants". Which statements are accurate? Select all that apply.',
    options: [
      'Namespaces give soft multi-tenancy: RBAC, quotas and NetworkPolicy, but a shared control plane and (by default) shared kernel/nodes',
      'For hard isolation you add controls: dedicated node pools (taints/affinity), NetworkPolicy default-deny, strict SCC, and possibly separate clusters per tenant',
      'A single Namespace per tenant alone is sufficient for strict regulatory isolation with no further controls',
      'Separate clusters (or RHACM-managed fleets) are the strongest isolation when compliance demands it'],
    answer: [0, 1, 3], hint: 'Namespaces isolate logically; the kernel and control plane are still shared.',
    explain: 'Namespaces are logical isolation. True separation layers on network default-deny, node isolation, tight SCC/RBAC, and for the strictest cases, separate clusters managed centrally by Red Hat Advanced Cluster Management. Claiming a bare namespace meets strict regulatory isolation is the trap.' });

  q({ id: 109, title: 'Security Context Constraints', difficulty: 'Medium', tags: ['OpenShift', 'security', 'SCC'],
    prompt: 'What are Security Context Constraints (SCCs) in OpenShift?',
    options: [
      'Firewall rules between pods',
      'An OpenShift admission mechanism controlling what a pod may do — run as root, use host namespaces/ports, mount host paths, which capabilities and UID ranges are allowed',
      'A billing quota',
      'The same thing as a NetworkPolicy'],
    answer: [1], hint: 'They gate privilege. The default stops your container running as root.',
    explain: 'SCCs are OpenShift\'s privilege-admission control (the conceptual predecessor to upstream Pod Security Standards). The default restricted-v2 SCC blocks root, host access and dangerous capabilities, which is why images that assume UID 0 often fail on OpenShift until fixed or granted a looser SCC.' });

  q({ id: 110, title: 'Image Runs as Root — Now What?', difficulty: 'Hard', tags: ['OpenShift', 'security', 'SCC', 'troubleshooting'],
    prompt: 'A customer\'s container works on their laptop but crashes on OpenShift with a permission-denied writing to /var. Best first explanation and fix?',
    options: [
      'OpenShift is broken; open a support case',
      'The restricted SCC runs the container as a random non-root UID, so the image\'s assumption of root/UID 0 and fixed paths fails; fix the image to be non-root-friendly (group-writable paths, arbitrary UID), or grant a looser SCC only if justified',
      'Disable all SCCs cluster-wide',
      'Give the pod privileged: true'],
    answer: [1], hint: 'Security default, not a bug. Fix the image before loosening the platform.',
    explain: 'restricted-v2 injects an arbitrary high UID in the namespace\'s range and forbids root. The correct enterprise answer is to make the image comply (OpenShift guidelines: support arbitrary UIDs, use group 0 ownership, writable dirs), reserving privileged SCC grants for genuine exceptions with a ServiceAccount binding — never cluster-wide privilege.' });

  q({ id: 111, title: 'ResourceQuota and LimitRange', difficulty: 'Medium', tags: ['OpenShift', 'multi-tenancy', 'capacity'],
    prompt: 'Why combine a ResourceQuota with a LimitRange on a tenant Project? Select all that apply.',
    options: [
      'ResourceQuota caps the total CPU/memory/object count the whole namespace may consume',
      'LimitRange sets default and max requests/limits per pod/container, so a single workload can\'t grab everything or run with no limits',
      'Together they stop noisy-neighbour and runaway workloads while keeping scheduling predictable',
      'They encrypt traffic between pods'],
    answer: [0, 1, 2], hint: 'One is the namespace budget; the other is the per-pod rule.',
    explain: 'ResourceQuota is the namespace-wide budget; LimitRange governs per-object defaults and ceilings. Used together they enforce fair sharing and prevent unbounded pods — core to safe multi-tenant capacity planning. Neither has anything to do with encryption.' });

  q({ id: 112, title: 'Requests vs Limits', difficulty: 'Medium', tags: ['Kubernetes', 'scheduling', 'capacity'],
    prompt: 'What is the practical difference between a container\'s resource request and its limit?',
    options: [
      'They are the same number',
      'Request is what the scheduler reserves (used for placement and QoS); limit is the hard ceiling — exceeding a memory limit gets the container OOM-killed, exceeding a CPU limit gets it throttled',
      'Limit is used for scheduling; request is ignored',
      'Both only apply to GPUs'],
    answer: [1], hint: 'One decides where it lands, one decides when it gets punished.',
    explain: 'Requests drive scheduling and QoS class; limits enforce runtime ceilings. CPU over-limit is throttled (slow), memory over-limit is OOM-killed (gone). Setting request==limit gives Guaranteed QoS and predictable behaviour — important when sizing ML/inference pods.' });

  /* ============================ STORAGE & NETWORKING ============================ */
  q({ id: 120, title: 'PV, PVC, StorageClass', difficulty: 'Medium', tags: ['storage', 'Kubernetes'],
    prompt: 'Map the persistent-storage objects correctly.',
    options: [
      'PVC is the physical disk; PV is the request; StorageClass is a pod',
      'A PersistentVolumeClaim is the workload\'s request for storage; a StorageClass defines a tier/provisioner and dynamically provisions a PersistentVolume (the actual backing volume) to satisfy the claim',
      'StorageClass stores secrets',
      'PVs are created only manually, never dynamically'],
    answer: [1], hint: 'App asks (PVC) → class provisions (SC) → volume appears (PV).',
    explain: 'The pod references a PVC; a StorageClass with a CSI provisioner dynamically creates the PV that binds to it. This decouples apps from the underlying storage vendor — the app just names a class like "fast-rwo" or "shared-rwx".' });

  q({ id: 121, title: 'Access Modes for ML Data', difficulty: 'Hard', tags: ['storage', 'OpenShift AI', 'architecture'],
    prompt: 'A data-science team needs many notebook pods and a training job to read/write the same dataset volume simultaneously. Which access mode and storage choice fits?',
    options: [
      'ReadWriteOnce (RWO) block storage — it supports many writers across nodes',
      'ReadWriteMany (RWX) file storage (e.g. CephFS via OpenShift Data Foundation, or NFS) — RWX allows concurrent mounts across multiple nodes',
      'ReadOnlyMany only; writes are impossible in Kubernetes',
      'Any StorageClass works identically for shared access'],
    answer: [1], hint: 'RWO is single-node; shared concurrent writers need RWX.',
    explain: 'RWO block volumes mount read-write on one node at a time — fine for a database, wrong for shared datasets. Concurrent multi-pod read/write needs RWX file storage (CephFS/ODF or NFS). Picking the right access mode is a classic storage-design question for ML platforms.' });

  q({ id: 122, title: 'OpenShift Data Foundation', difficulty: 'Medium', tags: ['storage', 'ODF'],
    prompt: 'What does OpenShift Data Foundation (ODF) provide?',
    options: [
      'Only a container registry',
      'Software-defined storage (Ceph-based) delivering block, file (RWX) and S3-compatible object storage inside the cluster, with an operator for Day-2 — useful on-prem/edge where no cloud storage exists',
      'A replacement for etcd',
      'A monitoring dashboard only'],
    answer: [1], hint: 'Ceph, packaged as an operator, giving you block + file + object.',
    explain: 'ODF is Ceph delivered as an OpenShift operator, providing block, RWX file, and S3 object storage (great for model/artifact buckets) within the cluster. It is the common answer for persistent storage on bare metal, disconnected, or edge where cloud-native storage classes aren\'t available.' });

  q({ id: 123, title: 'OVN-Kubernetes and NetworkPolicy', difficulty: 'Hard', tags: ['networking', 'security'],
    prompt: 'On a default OpenShift cluster using the OVN-Kubernetes CNI, which are true? Select all that apply.',
    options: [
      'By default pods can talk to any other pod across namespaces (flat network) until you add NetworkPolicy',
      'A default-deny NetworkPolicy plus explicit allow rules implements micro-segmentation / zero-trust east-west traffic',
      'OVN-Kubernetes also enables features like egress IPs, egress firewall and (with extra config) network isolation',
      'NetworkPolicy encrypts pod-to-pod traffic by itself'],
    answer: [0, 1, 2], hint: 'Policy controls who may connect, not whether it\'s encrypted.',
    explain: 'The pod network is flat by default; NetworkPolicy is how you move to default-deny and explicit allows (micro-segmentation). OVN-Kubernetes adds egress IP/firewall and more. Encryption in transit is a separate concern (service mesh mTLS, IPsec for the cluster network) — policy governs connectivity, not confidentiality.' });

  q({ id: 124, title: 'Egress Control for Compliance', difficulty: 'Hard', tags: ['networking', 'security', 'regulated'],
    prompt: 'A bank requires that only one namespace may reach an external payment API, from a known source IP. Which OpenShift capabilities deliver this?',
    options: [
      'EgressFirewall to restrict which external destinations the namespace may reach, plus EgressIP to pin that namespace\'s outbound traffic to a fixed, allow-listed IP',
      'A Route with edge TLS',
      'A larger ResourceQuota',
      'Deleting the default Service'],
    answer: [0], hint: 'Two levers: where you may go, and what IP you appear to come from.',
    explain: 'EgressFirewall limits allowed external destinations per namespace; EgressIP makes that namespace\'s egress appear from a specific, firewall-allow-listed address. Together they satisfy "only these workloads, only to there, from this IP" — a frequent regulated-deployment requirement.' });

  /* ============================ OPERATORS & DAY-2 ============================ */
  q({ id: 130, title: 'The Operator Pattern', difficulty: 'Medium', tags: ['operators', 'OpenShift'],
    prompt: 'What problem do Kubernetes Operators solve?',
    options: [
      'They replace container images',
      'They encode human operational knowledge (install, configure, upgrade, backup, failover) for a specific app as a controller + Custom Resource, automating Day-2 instead of just Day-1 deploy',
      'They are only for running databases',
      'They are a billing construct'],
    answer: [1], hint: 'Think "an SRE for one app, shipped as software".',
    explain: 'An Operator pairs a Custom Resource Definition with a controller that reconciles that resource, automating the full life cycle of an app — the thing a skilled operator would do by hand. OpenShift itself and most add-ons (GitOps, Pipelines, OpenShift AI, ODF) are delivered as Operators.' });

  q({ id: 131, title: 'OLM and OperatorHub', difficulty: 'Medium', tags: ['operators', 'OLM'],
    prompt: 'What does the Operator Lifecycle Manager (OLM) do on OpenShift?',
    options: [
      'Runs your application code',
      'Installs, versions, updates and manages dependencies for Operators from catalogs (OperatorHub), with channels and approval (automatic/manual) for upgrades',
      'Replaces the kubelet',
      'Stores container images'],
    answer: [1], hint: 'It is the package manager + upgrade manager for operators.',
    explain: 'OLM manages the operators themselves: discovery via OperatorHub catalogs, install into namespaces, subscription channels, and controlled upgrades. For disconnected clusters you mirror the catalog; manual approval channels give change-controlled upgrades in regulated environments.' });

  q({ id: 132, title: 'CRD vs CR', difficulty: 'Easy', tags: ['operators', 'Kubernetes'],
    prompt: 'What is the difference between a CustomResourceDefinition (CRD) and a Custom Resource (CR)?',
    options: [
      'They are the same',
      'A CRD defines a new API type (the schema); a CR is an instance of that type that users create — the Operator watches CRs and reconciles them',
      'A CR defines the schema; a CRD is the instance',
      'Both are built-in Kubernetes types'],
    answer: [1], hint: 'Definition is the class; the resource is the object.',
    explain: 'The CRD extends the Kubernetes API with a new kind and its schema; a CR is a concrete instance (e.g. kind: InferenceService). The operator\'s controller watches CRs of that kind and drives reality to match — the extensibility mechanism the whole ecosystem is built on.' });

  /* ============================ OPENSHIFT AI (RHOAI) ============================ */
  q({ id: 140, title: 'What OpenShift AI Is', difficulty: 'Easy', tags: ['OpenShift AI', 'MLOps'],
    prompt: 'What is Red Hat OpenShift AI (RHOAI)?',
    options: [
      'A hosted chatbot product',
      'An MLOps platform layered on OpenShift: Jupyter workbenches, pipelines, model serving (KServe), a model registry, GPU support and partner ISV integrations, for building, training, serving and monitoring AI/ML models',
      'A new programming language',
      'A replacement for PyTorch'],
    answer: [1], hint: 'It productises the whole model life cycle on top of OpenShift.',
    explain: 'RHOAI (formerly Red Hat OpenShift Data Science) is an operator-delivered MLOps layer on OpenShift: notebooks/workbenches, data-science pipelines, KServe-based serving incl. vLLM for LLMs, model registry, experiment tracking and GPU scheduling, plus certified ISV tools (NVIDIA, Starburst, etc.).' });

  q({ id: 141, title: 'Workbenches', difficulty: 'Easy', tags: ['OpenShift AI', 'notebooks'],
    prompt: 'In OpenShift AI, what is a "workbench"?',
    options: [
      'A physical GPU server',
      'A containerised development environment (e.g. a Jupyter notebook image with PyTorch/TensorFlow/CUDA) running as a pod, with attached storage and optional GPU, for a data scientist to experiment in',
      'The production model endpoint',
      'A Git branch'],
    answer: [1], hint: 'It is the data scientist\'s notebook pod.',
    explain: 'A workbench is a notebook server pod from a chosen image (minimal, PyTorch, TensorFlow, CUDA, etc.) with a PVC for the user\'s work and optional accelerators. It gives reproducible, isolated dev environments without each scientist managing their own laptop toolchain.' });

  q({ id: 142, title: 'KServe, ModelMesh & Deployment Modes', difficulty: 'Hard', tags: ['OpenShift AI', 'model serving', 'KServe'],
    prompt: 'Which statements reflect the <b>current</b> direction of OpenShift AI model serving? Select all that apply.',
    options: [
      'Single-model serving (KServe) is the strategic platform; each model gets its own InferenceService with dedicated resources/autoscaling — the choice for large models/LLMs via runtimes like vLLM',
      'The ModelMesh multi-model platform is deprecated (since RHOAI 2.19) and removed in the 3.x line — "many small models" use cases should migrate to KServe',
      'KServe runs in two modes — Serverless (Knative-based) and RawDeployment (plain Kubernetes) — and Red Hat has deprecated the Serverless mode in favour of RawDeployment',
      'ModelMesh is the recommended default for new large-model deployments'],
    answer: [0, 1, 2], hint: 'KServe is where it\'s going; both ModelMesh and the Knative-Serverless mode are on the way out.',
    explain: 'The real-world trajectory: KServe single-model is strategic; ModelMesh (multi-model) is deprecated from 2.19 and dropped in 3.x; and within KServe the Knative-based Serverless mode is deprecated (2.25) in favour of RawDeployment. For an interview, lead with KServe + vLLM and show you know ModelMesh is legacy — recommending ModelMesh for a new large model is the dated/wrong answer.' });

  q({ id: 143, title: 'Why vLLM for LLM Serving', difficulty: 'Hard', tags: ['OpenShift AI', 'model serving', 'vLLM', 'inference'],
    prompt: 'OpenShift AI ships vLLM as a KServe ServingRuntime for LLMs. What does vLLM give you that a naive serving loop does not? Select all that apply.',
    options: [
      'PagedAttention for efficient KV-cache memory use, allowing higher throughput and longer contexts per GPU',
      'Continuous (in-flight) batching so many requests share each forward pass, raising GPU utilisation',
      'An OpenAI-compatible API surface, making client integration straightforward',
      'It eliminates the need for a GPU entirely'],
    answer: [0, 1, 2], hint: 'Memory paging + request batching + a familiar API — not magic that removes the GPU.',
    explain: 'vLLM\'s PagedAttention manages the KV cache like virtual memory (less waste, longer contexts), continuous batching keeps the GPU busy across concurrent requests, and it exposes an OpenAI-style API. It makes GPU inference far more efficient but still needs accelerators.' });

  q({ id: 144, title: 'InferenceService', difficulty: 'Medium', tags: ['OpenShift AI', 'KServe', 'serving'],
    prompt: 'In KServe, what is an InferenceService (ISVC)?',
    options: [
      'A Jupyter notebook',
      'The Custom Resource describing a deployed model endpoint — model location (e.g. S3/PVC), runtime, resources/accelerators and autoscaling — which the KServe controller turns into running serving pods and a route',
      'A storage class',
      'A CI pipeline'],
    answer: [1], hint: 'It is the CR you apply to get a model endpoint.',
    explain: 'An InferenceService is the declarative spec for a served model: where the artifacts live, which ServingRuntime (e.g. vLLM), resource/GPU requests and scaling. KServe reconciles it into serving pods, networking and (optionally) scale-to-zero — the GitOps-friendly unit of model deployment.' });

  q({ id: 145, title: 'Model Registry', difficulty: 'Medium', tags: ['OpenShift AI', 'MLOps', 'governance'],
    prompt: 'What role does a model registry play in an MLOps architecture?',
    options: [
      'It serves inference requests',
      'It is the system of record for model versions and metadata — lineage, stage (dev/staging/prod), metrics and the artifact location — so promotion, rollback and audit are governed, not ad-hoc',
      'It stores container images only',
      'It trains the model'],
    answer: [1], hint: 'Governance and provenance, not serving.',
    explain: 'A model registry versions models with lineage, metrics and promotion stages, giving you auditable "which model is in prod and why" answers and clean rollback. In regulated AI deployments this provenance is a compliance requirement, not a nicety.' });

  q({ id: 146, title: 'Data-Science Pipelines', difficulty: 'Medium', tags: ['OpenShift AI', 'MLOps', 'pipelines'],
    prompt: 'OpenShift AI data-science pipelines (built on Kubeflow Pipelines / Argo Workflows) exist to do what?',
    options: [
      'Replace Git',
      'Define repeatable, versioned ML workflows as DAGs — data prep → train → evaluate → register → deploy — so experiments are reproducible and promotable instead of run-by-hand in a notebook',
      'Serve models to users',
      'Manage GPUs'],
    answer: [1], hint: 'Turn the notebook spaghetti into a reproducible DAG.',
    explain: 'Pipelines encode the ML workflow as a reproducible, parameterised DAG with tracked runs and artifacts, moving teams from "it worked in my notebook" to automated, auditable retraining and deployment — the backbone of MLOps lifecycle management the JD calls out.' });

  q({ id: 147, title: 'Distributed Training', difficulty: 'Extreme', tags: ['OpenShift AI', 'training', 'GPU', 'Ray'],
    prompt: 'A customer must fine-tune a model too big for one GPU across many GPUs/nodes on OpenShift AI. Which components/approaches are relevant? Select all that apply.',
    options: [
      'The distributed workloads stack (CodeFlare + KubeRay) to run Ray clusters and queue/scale training jobs',
      'Kueue for job queuing and fair-share scheduling of GPU capacity across teams',
      'Multi-node, multi-GPU training with frameworks (PyTorch DDP/FSDP, DeepSpeed) on Ray or the Training Operator',
      'Running it in a single Jupyter cell on one CPU pod'],
    answer: [0, 1, 2], hint: 'Ray/CodeFlare to distribute, Kueue to queue and share fairly.',
    explain: 'RHOAI\'s distributed workloads use CodeFlare + KubeRay (Ray clusters) and Kueue for gang/fair-share scheduling, running PyTorch FSDP/DeepSpeed across nodes. This is the architecture answer for "model won\'t fit on one GPU" — definitely not a single CPU notebook cell.' });

  q({ id: 148, title: 'Autoscaling Inference & Scale-to-Zero', difficulty: 'Hard', tags: ['OpenShift AI', 'serving', 'cost'],
    prompt: 'A customer wants GPU inference endpoints that cost nothing when idle but handle bursts. How do you reason about it?',
    options: [
      'A fixed Deployment of 10 replicas running 24/7',
      'Scale-to-zero for spiky/low-traffic models (free the GPU when idle) accepting cold-start latency, and keep min-replicas>0 for latency-SLA models; just know the mechanism is shifting',
      'Scale-to-zero on every model with no exceptions, ignoring latency',
      'Remove all limits and let it burst freely'],
    answer: [1], hint: 'Scale-to-zero saves money but adds cold starts — reserve it for the right models.',
    explain: 'The trade-off is the point: scale-to-zero frees GPUs for bursty/rare models at the cost of cold starts (model reload + GPU warm-up), while latency-SLA models keep min-replicas≥1. Currency note: scale-to-zero came from KServe\'s Knative-based Serverless mode, which Red Hat has deprecated (RHOAI 2.25) in favour of RawDeployment; on RawDeployment you drive autoscaling with HPA or KEDA (KEDA can scale to zero on a custom metric). Show the reasoning AND that you know the mode is changing.' });

  q({ id: 149, title: 'Distributed Inference (llm-d)', difficulty: 'Extreme', tags: ['OpenShift AI', 'serving', 'vLLM', 'llm-d'],
    prompt: 'A model is too large or too busy to serve from a single GPU/node and needs high-throughput, multi-node inference. What does OpenShift AI\'s llm-d give you? Select all that apply.',
    options: [
      'A Kubernetes-native distributed LLM serving stack (vLLM + KServe) that spreads a model across multiple GPUs/nodes',
      'Inference-aware request routing (an endpoint picker, e.g. KV-cache-aware) and prefill/decode disaggregation to raise throughput and GPU utilisation',
      'A Gateway API data path for LLM traffic (via Red Hat Connectivity Link)',
      'A way to run large models on a single CPU with no GPU'],
    answer: [0, 1, 2], hint: 'Distributed vLLM across nodes, with smart routing — not a CPU trick.',
    explain: 'llm-d is Red Hat\'s Kubernetes-native distributed inference stack (vLLM + the KServe LLMInferenceService controller + an endpoint-picker router + a Gateway API path). It targets models too big or too busy for one GPU/node: multi-node serving, KV-cache-aware routing and prefill/decode disaggregation. It still needs accelerators — it is not a CPU workaround. This is the current-generation answer to "scale LLM inference beyond one box."' });

  /* ============================ GPUs & INFRASTRUCTURE ============================ */
  q({ id: 150, title: 'NVIDIA GPU Operator', difficulty: 'Medium', tags: ['GPU', 'operators', 'infrastructure'],
    prompt: 'What does the NVIDIA GPU Operator (with Node Feature Discovery) automate on OpenShift?',
    options: [
      'Nothing; you install drivers by SSHing to each node',
      'The full GPU software stack on GPU nodes — driver, container toolkit, device plugin, DCGM monitoring and labels — so pods can request nvidia.com/gpu without manual node setup',
      'It trains models',
      'It is only for AMD GPUs'],
    answer: [1], hint: 'It makes GPUs schedulable without hand-installing drivers per node.',
    explain: 'NFD labels nodes with their hardware; the GPU Operator then deploys the driver, container toolkit, device plugin and DCGM exporter automatically, exposing nvidia.com/gpu as a schedulable resource. This is how OpenShift turns raw GPU nodes into a self-service accelerator pool.' });

  q({ id: 151, title: 'GPU Sharing: MIG vs Time-Slicing', difficulty: 'Extreme', tags: ['GPU', 'infrastructure', 'architecture'],
    prompt: 'Many small inference/notebook workloads must share expensive GPUs. Compare MIG and time-slicing correctly. Select all that apply.',
    options: [
      'MIG (Multi-Instance GPU, on A100/H100-class cards) partitions one GPU into hardware-isolated instances with dedicated memory/compute — strong isolation, predictable QoS',
      'Time-slicing lets multiple pods share a GPU by interleaving in time with no hard memory isolation — higher density but noisy-neighbour risk',
      'MIG gives memory/fault isolation suited to multi-tenant or regulated sharing; time-slicing suits trusted, bursty dev workloads',
      'Both give identical isolation guarantees'],
    answer: [0, 1, 2], hint: 'Hardware partitions (isolated) vs time interleaving (shared, no isolation).',
    explain: 'MIG carves a GPU into isolated slices with their own memory and compute (good QoS/security for multi-tenant). Time-slicing oversubscribes a GPU in time with no memory isolation — cheap density for trusted dev/bursty use but with contention risk. Knowing when each is appropriate is a GPU-clustering design question straight from the JD.' });

  q({ id: 152, title: 'Scheduling GPU Workloads', difficulty: 'Hard', tags: ['GPU', 'scheduling'],
    prompt: 'How do you ensure only GPU workloads land on (costly) GPU nodes, and non-GPU pods stay off them?',
    options: [
      'Hope the scheduler figures it out',
      'Taint the GPU nodes and add matching tolerations + nodeSelector/affinity on GPU pods, so only tolerating pods schedule there while they still request nvidia.com/gpu',
      'Delete all non-GPU pods',
      'Give every pod a GPU request'],
    answer: [1], hint: 'Taints repel; tolerations + affinity attract the right pods.',
    explain: 'Taint GPU nodes (e.g. nvidia.com/gpu=present:NoSchedule) so ordinary pods are repelled; GPU workloads carry the matching toleration plus a nodeSelector/affinity and the GPU resource request. This keeps scarce accelerators reserved for the workloads that need them.' });

  q({ id: 153, title: 'OpenShift Virtualization', difficulty: 'Medium', tags: ['virtualization', 'infrastructure', 'modernization'],
    prompt: 'Where does OpenShift Virtualization (KubeVirt) fit a modernization story?',
    options: [
      'It replaces containers with VMs permanently',
      'It runs VMs as pods on the same OpenShift cluster, so legacy VM workloads and containers share one platform/operations model — useful for migrating off traditional hypervisors incrementally',
      'It is only for Windows',
      'It is a storage product'],
    answer: [1], hint: 'VMs and containers, one platform — a migration bridge.',
    explain: 'OpenShift Virtualization (KubeVirt) runs full VMs alongside containers under one control plane, RBAC and network. It lets customers consolidate a hypervisor estate onto OpenShift and modernise VM-by-VM rather than big-bang rewrite — a common infrastructure-modernization conversation, especially post-VMware pricing changes.' });

  /* ============================ ANSIBLE AUTOMATION PLATFORM ============================ */
  q({ id: 160, title: 'Ansible Core Idea', difficulty: 'Easy', tags: ['Ansible', 'fundamentals'],
    prompt: 'What makes Ansible "agentless" and why does that matter?',
    options: [
      'It installs a daemon on every host',
      'It connects over SSH (or WinRM/APIs) and pushes tasks, so there is nothing to pre-install on managed nodes — lower footprint and easier to get approved in locked-down environments',
      'It only manages the control node',
      'It requires Kubernetes'],
    answer: [1], hint: 'No agent to install on the targets.',
    explain: 'Ansible pushes modules over SSH/WinRM/network APIs and runs them transiently, so managed nodes need no permanent agent. That minimal footprint is a real selling point in security-sensitive estates where installing agents everywhere is hard to approve.' });

  q({ id: 161, title: 'Idempotency', difficulty: 'Easy', tags: ['Ansible', 'fundamentals'],
    prompt: 'Ansible emphasises idempotent tasks. What does idempotent mean here?',
    options: [
      'Tasks run faster the second time',
      'Running the same playbook repeatedly converges to the same desired state and makes no change if the system already matches — safe to re-run',
      'Tasks can only run once',
      'It encrypts the playbook'],
    answer: [1], hint: 'Re-run it and nothing changes if it\'s already correct.',
    explain: 'An idempotent task declares desired state and only acts when reality differs ("changed" vs "ok"). This makes playbooks safe to re-run and is why Ansible fits continuous enforcement, not just one-shot scripting. Shell commands break idempotency unless guarded.' });

  q({ id: 162, title: 'Playbooks, Roles, Collections', difficulty: 'Medium', tags: ['Ansible', 'structure'],
    prompt: 'Order these from smallest reusable unit to distribution package: task, role, collection, playbook.',
    options: [
      'A playbook orchestrates plays of tasks; a role bundles tasks/handlers/vars/templates for reuse; a collection packages and distributes roles + modules/plugins (via Automation Hub/Galaxy)',
      'A collection is a single task inside a role',
      'Roles contain collections which contain playbooks',
      'They are all synonyms'],
    answer: [0], hint: 'tasks → role → collection; playbook ties roles together.',
    explain: 'Tasks are the atoms; roles package reusable sets (tasks, handlers, templates, defaults); collections are the shipping format bundling roles plus modules/plugins, distributed through Automation Hub or Galaxy; a playbook is the top-level orchestration that applies roles to inventory groups.' });

  q({ id: 163, title: 'Automation Controller', difficulty: 'Medium', tags: ['Ansible', 'AAP', 'architecture'],
    prompt: 'In Ansible Automation Platform, what does the automation controller (formerly Tower/AWX) add over plain CLI Ansible? Select all that apply.',
    options: [
      'RBAC, a web UI/API, and job templates so running automation is governed and self-service',
      'Centralised credential storage (vault/secret integration) so secrets aren\'t scattered in files',
      'Scheduling, workflows, logging/audit and surveys for non-expert users',
      'It rewrites your playbooks in Python automatically'],
    answer: [0, 1, 2], hint: 'It turns "runs on my laptop" into a governed enterprise service.',
    explain: 'The controller is the enterprise control plane: RBAC, API/UI, job templates and workflows, managed credentials, scheduling, and an audit trail. It converts ad-hoc CLI runs into governed, self-service automation — it does not transpile your playbooks.' });

  q({ id: 164, title: 'Execution Environments', difficulty: 'Hard', tags: ['Ansible', 'AAP', 'execution environments'],
    prompt: 'AAP 2 replaced the old "bubblewrap/venv" model with Execution Environments. What are they and why?',
    options: [
      'Physical servers dedicated to Ansible',
      'Container images bundling a specific ansible-core, Python, collections and dependencies, so jobs run in a consistent, portable, versioned runtime — solving "works on this controller but not that one"',
      'A new YAML syntax',
      'A type of inventory'],
    answer: [1], hint: 'Containerise the Ansible runtime itself.',
    explain: 'Execution Environments are container images (built with ansible-builder) pinning ansible-core, Python, collections and libraries. They make automation runtimes reproducible and portable across control nodes and environments — the same "it runs the same everywhere" value containers bring to apps, applied to Ansible itself.' });

  q({ id: 165, title: 'Private Automation Hub', difficulty: 'Medium', tags: ['Ansible', 'AAP', 'supply chain'],
    prompt: 'Why would a regulated enterprise run a private Automation Hub?',
    options: [
      'To get faster internet',
      'To host curated, approved, signed collections and Execution Environments internally — controlling the automation supply chain and enabling disconnected/air-gapped use instead of pulling from public Galaxy',
      'To store application container images only',
      'It is required to write any playbook'],
    answer: [1], hint: 'A vetted internal source of collections/EEs, incl. air-gapped.',
    explain: 'Private Automation Hub is the on-prem registry for vetted, signed collections and EEs, giving change control and signature verification over what automation content is allowed, and enabling air-gapped operation where public Galaxy is unreachable — a supply-chain and compliance control.' });

  q({ id: 166, title: 'Event-Driven Ansible', difficulty: 'Hard', tags: ['Ansible', 'AAP', 'EDA', 'automation'],
    prompt: 'What does Event-Driven Ansible (EDA) enable, and how does it work?',
    options: [
      'It schedules playbooks on a fixed cron only',
      'Rulebooks listen to event sources (alerts, webhooks, Kafka, monitoring) and trigger playbooks automatically when conditions match — closing the loop from detection to remediation without a human',
      'It replaces the controller',
      'It only sends email'],
    answer: [1], hint: 'if <event> then <playbook> — automated remediation.',
    explain: 'EDA uses rulebooks (sources → conditions → actions) to react to events — a Prometheus alert, a ticket, a Kafka message — by running a playbook. It enables self-healing/auto-remediation, e.g. "disk filling → run cleanup playbook", the modern "closed-loop automation" story enterprises want.' });

  q({ id: 167, title: 'Ansible for Day-2 at Scale', difficulty: 'Medium', tags: ['Ansible', 'use cases'],
    prompt: 'Which are strong, realistic enterprise use cases for Ansible Automation Platform? Select all that apply.',
    options: [
      'Fleet-wide OS patching and CIS/STIG security remediation on a schedule',
      'Network device configuration across multi-vendor gear (Cisco, Arista, Juniper) from one inventory',
      'Provisioning and configuring cloud/VM infrastructure and app deployment as part of CI/CD',
      'Serving a deep-learning model to end users'],
    answer: [0, 1, 2], hint: 'Config/patching/network/provisioning — not model serving.',
    explain: 'AAP excels at config management, patching, compliance remediation, multi-vendor network automation, and provisioning/deploy in pipelines. Serving a model to users is OpenShift AI/KServe territory, not Ansible — knowing the right tool for each job is the point.' });

  q({ id: 168, title: 'Ansible + OpenShift', difficulty: 'Medium', tags: ['Ansible', 'OpenShift', 'integration'],
    prompt: 'How do Ansible and OpenShift complement each other rather than compete?',
    options: [
      'They do the same thing; pick one',
      'Ansible automates what is outside/around the cluster (bare-metal/VM provisioning, OS/network config, Day-2 of external systems) and can drive the cluster via the kubernetes.core collection; OpenShift reconciles in-cluster app state declaratively',
      'OpenShift makes Ansible obsolete',
      'Ansible manages pods instead of the scheduler'],
    answer: [1], hint: 'Ansible for the world around and into the cluster; Kubernetes controllers inside it.',
    explain: 'Kubernetes/OpenShift continuously reconciles in-cluster desired state. Ansible automates the surrounding estate (provision hosts, configure OS/network/firewalls, integrate legacy systems) and can also apply manifests via kubernetes.core. In a real blueprint they stack: Ansible stands the platform up and manages its edges; GitOps manages what runs inside.' });

  /* ============================ GITOPS, CI/CD & OBSERVABILITY ============================ */
  q({ id: 180, title: 'GitOps Definition', difficulty: 'Easy', tags: ['GitOps', 'ArgoCD'],
    prompt: 'What is GitOps?',
    options: [
      'Storing code in Git',
      'Using Git as the single source of truth for declarative infrastructure/app state, with a controller (e.g. Argo CD) continuously syncing the cluster to match Git and flagging/correcting drift',
      'A Git hosting service',
      'Manual kubectl apply by an admin'],
    answer: [1], hint: 'Git is desired state; a controller makes the cluster match it.',
    explain: 'GitOps makes Git the declarative source of truth; an agent (Argo CD / OpenShift GitOps) reconciles live state to the repo, so deployments are auditable (git history = change log), reproducible, and drift is detected or auto-healed. Rollback is a git revert.' });

  q({ id: 181, title: 'OpenShift GitOps = Argo CD', difficulty: 'Medium', tags: ['GitOps', 'ArgoCD', 'OpenShift'],
    prompt: 'Which statements about Argo CD (shipped as OpenShift GitOps) are correct? Select all that apply.',
    options: [
      'An Application CR points at a repo/path and a target cluster/namespace, and Argo CD syncs it',
      'It shows sync status and drift (OutOfSync), and can auto-sync, self-heal and prune removed resources',
      'The "app-of-apps" pattern bootstraps many applications from one root Application for fleet-scale config',
      'It compiles your containers'],
    answer: [0, 1, 2], hint: 'It syncs/heals/prunes from Git — it doesn\'t build images.',
    explain: 'Argo CD\'s Application CR binds Git source to a destination; it continuously reports OutOfSync, can auto-heal and prune, and app-of-apps composes many apps from a root for scale. Building images is CI\'s job (Tekton/OpenShift Pipelines) — GitOps is the CD/deploy half.' });

  q({ id: 182, title: 'CI vs CD Split', difficulty: 'Medium', tags: ['CI/CD', 'Tekton', 'GitOps'],
    prompt: 'In a modern OpenShift pipeline, how do OpenShift Pipelines (Tekton) and OpenShift GitOps (Argo CD) divide the work?',
    options: [
      'Tekton does everything including deploy; Argo is unused',
      'Tekton (CI) builds, tests and pushes the image and bumps the manifest/tag in Git; Argo CD (CD) detects the Git change and deploys it to the cluster',
      'Argo CD builds images; Tekton stores Git',
      'They both deploy independently, causing conflicts'],
    answer: [1], hint: 'CI writes to Git; CD reads from Git.',
    explain: 'Tekton runs Kubernetes-native CI (build/test/scan/push, then update the deployment manifest in Git). Argo CD watches Git and performs the deploy. The clean hand-off at Git keeps CD pull-based and auditable — the reference pattern Red Hat architects whiteboard constantly.' });

  q({ id: 183, title: 'Cluster Monitoring Stack', difficulty: 'Medium', tags: ['observability', 'Prometheus', 'OpenShift'],
    prompt: 'What is built into OpenShift for monitoring out of the box?',
    options: [
      'Nothing; you must install Datadog',
      'A Prometheus-based monitoring stack (Prometheus + Thanos for long-term/HA, Alertmanager for alerts) for cluster and, when enabled, user-workload metrics, with built-in dashboards',
      'Only logs, no metrics',
      'A single Grafana pod with no data source'],
    answer: [1], hint: 'Prometheus + Alertmanager + Thanos, bundled and operator-managed.',
    explain: 'OpenShift ships an operator-managed Prometheus stack: cluster monitoring plus optional user-workload monitoring, Thanos for HA/long-term storage, Alertmanager for routing. Customers can expose these metrics to their own Grafana or the console dashboards — you rarely start from zero.' });

  q({ id: 184, title: 'Metrics, Logs, Traces', difficulty: 'Medium', tags: ['observability', 'OpenTelemetry'],
    prompt: 'The "three pillars" of observability — and the OpenShift/CNCF tools for each — are best matched as:',
    options: [
      'Metrics→Prometheus/Grafana; Logs→Loki (OpenShift Logging); Traces→OpenTelemetry + Tempo/Jaeger',
      'Metrics→Loki; Logs→Prometheus; Traces→Grafana',
      'All three come from a single Prometheus query',
      'Traces→etcd; Logs→Thanos; Metrics→Tekton'],
    answer: [0], hint: 'Numbers vs text lines vs request spans.',
    explain: 'Metrics (Prometheus/Grafana) tell you something is wrong and trend it; logs (Loki-based OpenShift Logging) give the detailed events; distributed traces (OpenTelemetry → Tempo/Jaeger) show a request\'s path across services. OpenShift bundles managed operators for all three.' });

  q({ id: 185, title: 'OpenTelemetry\'s Value', difficulty: 'Hard', tags: ['observability', 'OpenTelemetry', 'architecture'],
    prompt: 'Why standardise on OpenTelemetry (OTel) rather than vendor agents everywhere?',
    options: [
      'It is the only tool that can collect metrics',
      'OTel is a vendor-neutral standard (SDKs + Collector) for instrumenting and exporting metrics/logs/traces, so you instrument once and can switch backends without re-instrumenting — avoiding lock-in',
      'It replaces Kubernetes',
      'It only works with Java'],
    answer: [1], hint: 'Instrument once, send anywhere — no backend lock-in.',
    explain: 'OpenTelemetry decouples instrumentation from the backend: common SDKs and a Collector pipeline mean you can route telemetry to Tempo, Prometheus, or any APM and swap vendors later without touching app code. That portability is the architectural argument the JD\'s observability bullet is after.' });

  /* ============================ SECURE, REGULATED & MULTI-CLUSTER ============================ */
  q({ id: 200, title: 'Disconnected / Air-Gapped Install', difficulty: 'Extreme', tags: ['regulated', 'air-gapped', 'architecture'],
    prompt: 'You must install and run OpenShift in a fully air-gapped (no internet) secure facility. Which are core to the design? Select all that apply.',
    options: [
      'A mirror registry (e.g. mirror-registry/Quay) holding mirrored release images, operator catalogs and sample images, populated via oc-mirror v2 from a connected host',
      'ImageDigestMirrorSet (IDMS) / ImageTagMirrorSet so the cluster pulls from the internal mirror instead of the internet (these replace the legacy ImageContentSourcePolicy)',
      'An internal time source, DNS, and a mirrored Private Automation Hub for Ansible content',
      'Leaving nodes with open outbound internet "just in case"'],
    answer: [0, 1, 2], hint: 'Mirror everything inside; redirect pulls to the mirror; no outbound internet.',
    explain: 'Air-gapped installs mirror release payload, operator catalogs and images with oc-mirror v2 into an internal registry, then redirect pulls via ImageDigestMirrorSet/ImageTagMirrorSet (which replaced the older ICSP), and supply internal DNS/NTP and a private hub for Ansible. The whole point is zero outbound internet — leaving it open defeats the control.' });

  q({ id: 201, title: 'Image Trust & Signing', difficulty: 'Hard', tags: ['security', 'supply chain', 'Quay'],
    prompt: 'How do you ensure only trusted, scanned images run in a regulated cluster? Select all that apply.',
    options: [
      'Use Quay as the registry with vulnerability scanning (Clair) and image signing',
      'Enforce signature verification / allowed registries via policy (sigstore/cosign, admission policies) so unsigned or untrusted-registry images are rejected',
      'Integrate scanning into CI so vulnerable images never get promoted',
      'Allow any image from Docker Hub as long as it is popular'],
    answer: [0, 1, 2], hint: 'Scan, sign, verify at admission, and gate in CI.',
    explain: 'Quay + Clair scans and signs; admission-time signature/registry policy rejects anything unsigned or from disallowed sources; CI gates block vulnerable images from promotion. "Popular on Docker Hub" is not a trust control — provenance and signing are.' });

  q({ id: 202, title: 'Advanced Cluster Security (ACS)', difficulty: 'Hard', tags: ['security', 'ACS', 'StackRox'],
    prompt: 'What does Red Hat Advanced Cluster Security (ACS / StackRox) provide?',
    options: [
      'Only a container registry',
      'Kubernetes-native security across the lifecycle: vulnerability management, config/CIS compliance checks, network-policy recommendations, admission control and runtime threat detection across clusters',
      'A replacement for etcd',
      'GPU scheduling'],
    answer: [1], hint: 'Security posture + runtime threat detection for Kubernetes, fleet-wide.',
    explain: 'ACS secures build/deploy/runtime: image and deployment risk, CIS/compliance, network-policy generation, admission enforcement and runtime detection/response — centrally across clusters. It\'s the answer to "how do we continuously secure and prove compliance of our Kubernetes estate?"' });

  q({ id: 203, title: 'Compliance Operator', difficulty: 'Medium', tags: ['security', 'compliance', 'regulated'],
    prompt: 'A customer must demonstrate CIS / PCI-DSS / NIST compliance on their clusters continuously. Which OpenShift capability fits?',
    options: [
      'Manually screenshot settings each quarter',
      'The Compliance Operator — scans nodes/cluster against profiles (CIS, PCI-DSS, NIST 800-53, etc.) using OpenSCAP, reports pass/fail and can auto-remediate many findings',
      'Delete audit logs to pass',
      'ResourceQuota'],
    answer: [1], hint: 'Automated, scheduled scans against named compliance profiles.',
    explain: 'The Compliance Operator runs OpenSCAP-based scans against recognised profiles on a schedule, producing auditable pass/fail results and remediations. That turns compliance from a periodic manual scramble into continuous, evidence-producing control — central to regulated-deployment conversations.' });

  q({ id: 204, title: 'RBAC vs SCC vs NetworkPolicy', difficulty: 'Hard', tags: ['security', 'OpenShift', 'boundaries'],
    prompt: 'Match each control to what it governs.',
    options: [
      'RBAC = who can do what to the Kubernetes API; SCC = what a pod is allowed to do at runtime (privilege); NetworkPolicy = which pods may talk to which over the network',
      'RBAC controls the network; SCC controls API access; NetworkPolicy controls privilege',
      'All three control the same thing redundantly',
      'They are all about storage'],
    answer: [0], hint: 'API actions vs runtime privilege vs network connectivity — three different planes.',
    explain: 'They operate on different planes: RBAC authorises API actions by users/ServiceAccounts; SCC constrains what workloads may do at runtime (root, host access, capabilities); NetworkPolicy governs east-west connectivity. A secure design uses all three together — confusing them is a common interview trip-up.' });

  q({ id: 205, title: 'Identity Integration', difficulty: 'Medium', tags: ['security', 'identity', 'OpenShift'],
    prompt: 'How do enterprises typically integrate corporate identity into OpenShift?',
    options: [
      'Share one admin password among the team',
      'Configure an OAuth/OIDC identity provider (LDAP/Active Directory, Keycloak/RHBK, SAML) so users authenticate with corporate SSO, then map groups to RBAC roles',
      'Store users in a ConfigMap',
      'Use the kubeadmin account for everyone'],
    answer: [1], hint: 'Wire the cluster to corporate SSO, then map groups→roles.',
    explain: 'OpenShift\'s OAuth server federates to enterprise IdPs (LDAP/AD, SAML, OIDC, Keycloak/Red Hat build of Keycloak). You then bind IdP groups to RBAC roles for least-privilege, auditable access — never shared admin creds or the bootstrap kubeadmin for daily use.' });

  q({ id: 206, title: 'Secrets, Not in Git', difficulty: 'Hard', tags: ['security', 'GitOps', 'secrets'],
    prompt: 'GitOps wants everything in Git, but plaintext secrets must not be. How do you reconcile this? Select all that apply.',
    options: [
      'Encrypt secrets in Git (e.g. Sealed Secrets) so only the in-cluster controller can decrypt them',
      'Keep secrets in an external manager (Vault/cloud secret store) and pull them in via the External Secrets Operator, storing only references in Git',
      'Commit base64 secrets to Git — base64 is encryption',
      'Use short-lived, injected credentials instead of long-lived secrets where possible'],
    answer: [0, 1, 3], hint: 'Encrypt-in-Git or reference-external — never plaintext/base64.',
    explain: 'Sealed Secrets encrypts so only the cluster can decrypt; External Secrets/Vault keeps the secret outside Git with only a reference committed; short-lived injected creds reduce exposure. base64 is encoding, not encryption — committing it is the classic wrong answer.' });

  q({ id: 207, title: 'RHACM for Fleets', difficulty: 'Hard', tags: ['multi-cluster', 'RHACM', 'architecture'],
    prompt: 'A customer will run dozens of clusters across regions and edge sites. What does Red Hat Advanced Cluster Management (RHACM) give them? Select all that apply.',
    options: [
      'A single pane to provision, observe and govern many clusters',
      'Policy-based governance to enforce config/security consistently across the fleet (and report violations)',
      'GitOps-driven application placement across clusters by labels/rules',
      'It merges all clusters into one giant cluster'],
    answer: [0, 1, 2], hint: 'Manage many clusters consistently — not fuse them into one.',
    explain: 'RHACM centralises lifecycle, observability, policy-based governance and application placement across a fleet, including edge. It keeps clusters separate (isolation/blast-radius) while enforcing consistency — the control plane for "scale to many clusters" and the hybrid/edge story. It does not merge them.' });

  q({ id: 208, title: 'Edge Inference Design', difficulty: 'Extreme', tags: ['edge', 'OpenShift AI', 'architecture', 'regulated'],
    prompt: 'A customer needs local, low-latency, data-sovereign LLM inference at many sites with intermittent connectivity. Which design choices fit? Select all that apply.',
    options: [
      'Run inference locally on small/edge OpenShift footprints (single-node OpenShift or small clusters) with GPUs, serving via KServe/vLLM so data never leaves the site',
      'Use RHACM + GitOps to push consistent model/config to all edge sites and manage them centrally',
      'Quantise/compress models to fit edge GPU/memory budgets',
      'Send all raw data to a central public-cloud API for every request'],
    answer: [0, 1, 2], hint: 'Keep inference (and data) local; manage the fleet centrally; shrink the model to fit.',
    explain: 'Data sovereignty + latency + poor links argue for local inference on SNO/small clusters with KServe/vLLM, models quantised to fit edge accelerators, all driven and governed centrally via RHACM + GitOps. Round-tripping raw data to a central cloud API violates the sovereignty and latency requirements — the trap option.' });

  /* ============================ ARCHITECT / CSE SOFT-TECHNICAL ============================ */
  q({ id: 220, title: 'Discovery Before Design', difficulty: 'Medium', tags: ['architecture', 'CSE', 'methodology'],
    prompt: 'A customer says "we want to run AI on Kubernetes." As the solution architect, what do you do first?',
    options: [
      'Immediately send a 200-page reference architecture',
      'Run discovery: business outcome and success metrics, existing skills/estate, data gravity and sovereignty, latency/SLA, security/compliance constraints, budget and timeline — then map requirements to a right-sized blueprint',
      'Tell them to buy the largest cluster possible',
      'Start writing YAML on the call'],
    answer: [1], hint: 'Requirements and constraints first; architecture serves the outcome.',
    explain: 'CSE/architect work starts with discovery: the business outcome, constraints (data gravity, sovereignty, latency, compliance, skills, budget) and success criteria. The blueprint is then right-sized to those. Leading with a generic mega-design or jumping to YAML signals you skipped the part that makes you a trusted advisor.' });

  q({ id: 221, title: 'Scoping a POC', difficulty: 'Medium', tags: ['architecture', 'CSE', 'POC'],
    prompt: 'What makes a good Proof of Concept for a strategic enterprise deal?',
    options: [
      'Open-ended, no exit criteria, "just explore"',
      'Tightly scoped with agreed success criteria tied to the customer\'s real use case and risks, a fixed timebox, and a clear definition of what "pass" means before delivery teams engage',
      'Deploy everything in the product to show breadth',
      'Run it only on your own laptop'],
    answer: [1], hint: 'Defined success criteria + timebox + their real risk, agreed up front.',
    explain: 'A POC validates feasibility against the customer\'s actual use case and highest-risk assumptions, with success criteria and a timebox agreed beforehand. Scope creep and "show every feature" POCs burn trust and time. The POC de-risks the decision for downstream delivery — that framing is what senior CSE interviewers look for.' });

  q({ id: 222, title: 'Translating to Executives', difficulty: 'Medium', tags: ['communication', 'CSE'],
    prompt: 'You must explain why OpenShift over DIY Kubernetes to a CFO. Best framing?',
    options: [
      'List every Kubernetes CRD and API group',
      'Frame it in business terms: faster time-to-value, reduced operational/security risk, lower total cost of ownership from not staffing a platform team to build/maintain DIY, consistent hybrid operations, and vendor-backed support/SLA',
      'Say "it is just better, trust me"',
      'Explain the OVN-Kubernetes packet flow in detail'],
    answer: [1], hint: 'Speak outcomes, risk and TCO — not CRDs.',
    explain: 'Executives care about outcomes, risk and cost: time-to-value, the cost/risk of staffing a team to build and secure DIY Kubernetes, consistency across cloud/on-prem/edge, and supportability. Deep technical detail is for the engineers; the ability to switch registers to the audience is explicitly in the JD.' });

  q({ id: 223, title: 'The Honest Trade-off', difficulty: 'Hard', tags: ['communication', 'CSE', 'trust'],
    prompt: 'During a workshop, the customer proposes an approach you believe is risky. What is the trusted-advisor move?',
    options: [
      'Agree to keep them happy and let delivery deal with it',
      'Respectfully surface the risk with evidence, lay out the trade-offs and a recommended alternative, and let them make an informed decision — advocacy for the customer\'s success over a short-term yes',
      'Tell them they are wrong and end the meeting',
      'Escalate to their CEO immediately'],
    answer: [1], hint: 'Name the risk with evidence, offer the alternative, let them decide.',
    explain: 'Client advocacy means telling customers what they need to hear, backed by evidence and alternatives, not just what they want to hear. Silent agreement creates failed deployments and lost trust; condescension loses the room. Informed, respectful honesty is the senior behaviour the role rewards.' });

  /* ============================ KUBERNETES / OPENSHIFT TROUBLESHOOTING ============================ */
  q({ id: 230, title: 'The Debug Method', difficulty: 'Medium', tags: ['troubleshooting', 'method'],
    prompt: 'A pod is misbehaving and you don\'t know why. What is the fastest systematic first move on OpenShift?',
    options: [
      'Delete the cluster and reinstall',
      '<code>oc describe pod</code> (read the Events at the bottom) and <code>oc logs</code> (add <code>--previous</code> for a crashed container) — events tell you the scheduling/image/mount layer, logs tell you the app layer',
      'Restart every node',
      'Immediately raise CPU/memory limits and hope'],
    answer: [1], hint: 'describe → Events, logs → app. Narrow which layer first.',
    explain: 'Because failures live in different layers, you narrow before you fix: <code>oc describe pod</code> surfaces Events (scheduling, image pull, volume mount, probes); <code>oc logs --previous</code> shows why a container exited. Only once the layer is known do you act. Guessing (bump limits, restart nodes) wastes the interview — the signal that you debug methodically is what they\'re scoring.' });

  q({ id: 231, title: 'CrashLoopBackOff', difficulty: 'Medium', tags: ['troubleshooting', 'pods'],
    prompt: 'A pod cycles in <code>CrashLoopBackOff</code>. What does that actually mean and how do you find the cause?',
    options: [
      'The image can\'t be pulled',
      'The container starts then exits/crashes repeatedly, so the kubelet backs off and retries with growing delay; read <code>oc logs --previous</code> and check for a bad config/missing secret or a failing liveness probe',
      'The node is out of disk',
      'The Service selector is wrong'],
    answer: [1], hint: 'It started and died — so look at why it exited, not at image pulling.',
    explain: 'CrashLoopBackOff means the container ran and exited non-zero again and again (the "backoff" is the growing retry delay). The cause is almost always inside: a missing env/Secret/ConfigMap, a bad command, an unmet dependency, or a liveness probe killing a slow starter. <code>oc logs --previous</code> shows the last death. Contrast with ImagePullBackOff, where it never started at all.' });

  q({ id: 232, title: 'ImagePullBackOff', difficulty: 'Medium', tags: ['troubleshooting', 'registry', 'air-gapped'],
    prompt: 'Pods are stuck in <code>ImagePullBackOff</code> / <code>ErrImagePull</code>. Which are plausible root causes? Select all that apply.',
    options: [
      'Wrong image name or tag (typo, or the tag doesn\'t exist)',
      'Missing/invalid registry pull secret (private registry auth failed)',
      'In a disconnected cluster, the image isn\'t in the mirror registry or the IDMS mirror mapping is missing',
      'The container started but its liveness probe failed'],
    answer: [0, 1, 2], hint: 'The container never started — the node couldn\'t get the image.',
    explain: 'ImagePullBackOff is a pre-start failure: the node can\'t fetch the image. Usual causes: a bad name/tag, missing/expired pull secret for a private registry, or — in air-gapped clusters — the image not mirrored or no IDMS mapping pointing pulls at the internal registry. A failing liveness probe is a *post*-start symptom (that\'s CrashLoopBackOff), so it\'s the wrong bucket.' });

  q({ id: 233, title: 'Pod Stuck Pending', difficulty: 'Hard', tags: ['troubleshooting', 'scheduling'],
    prompt: 'A pod sits in <code>Pending</code> and never schedules. <code>oc describe pod</code> shows "0/6 nodes are available". What are the usual reasons? Select all that apply.',
    options: [
      'Insufficient allocatable CPU/memory for the pod\'s requests on any node',
      'A nodeSelector/affinity or a GPU request that no node satisfies, or a taint with no matching toleration',
      'Its PVC is unbound, so the pod can\'t be placed',
      'The application threw an exception on startup'],
    answer: [0, 1, 2], hint: 'Pending = the scheduler found nowhere to put it — read the describe Events.',
    explain: 'Pending is a *scheduling* failure, so the fix follows the reason in the Events: no node has room for the requests (scale up / lower requests), no node matches the selector/affinity or tolerates the taint (e.g. a <code>nvidia.com/gpu</code> request with no free GPU node), or an unbound PVC blocks placement. An app exception happens only after scheduling — that\'s CrashLoopBackOff, not Pending.' });

  q({ id: 234, title: 'PVC Stuck Pending', difficulty: 'Hard', tags: ['troubleshooting', 'storage'],
    prompt: 'A PersistentVolumeClaim stays <code>Pending</code> and the pod won\'t start. Most likely causes?',
    options: [
      'The app logged an error',
      'No default/named StorageClass or no working provisioner to create the volume, or the requested access mode (e.g. RWX) isn\'t supported by the backend',
      'The Route is misconfigured',
      'RBAC denies the user API access'],
    answer: [1], hint: 'Nothing provisioned the volume — or the access mode is impossible on that backend.',
    explain: 'A PVC binds when a provisioner creates a matching PV. It hangs when there\'s no (default) StorageClass, the provisioner is broken, or you asked for an access mode the backend can\'t give — classically <b>RWX on block storage that only does RWO</b>. The fix is to name a class that supports the mode (e.g. CephFS/ODF or NFS for RWX), because the access mode, not just capacity, has to be satisfiable.' });

  q({ id: 235, title: 'Service Returns Nothing', difficulty: 'Hard', tags: ['troubleshooting', 'networking'],
    prompt: 'A Service is up but requests time out or get connection-refused, and <code>oc get endpoints</code> shows none. What happened?',
    options: [
      'The cluster is down',
      'The Service\'s label selector doesn\'t match any ready pods (wrong labels, or pods failing readiness), so it has no endpoints to load-balance to',
      'You need a bigger node',
      'DNS is always the cause'],
    answer: [1], hint: 'A Service with no endpoints has nothing behind it — check the selector and pod readiness.',
    explain: 'A Service builds its endpoint list from pods whose labels match its selector AND that pass their readiness probe. No endpoints means either the selector/labels don\'t match or the pods aren\'t Ready. Fix the label mismatch or the readiness failure — because the Service is only a stable front door; if nothing healthy is behind it, traffic has nowhere to go. (A NetworkPolicy default-deny is the next suspect if endpoints exist but calls still fail.)' });

  q({ id: 236, title: 'DNS / Connectivity Fails', difficulty: 'Hard', tags: ['troubleshooting', 'networking', 'DNS'],
    prompt: 'Pod A can\'t reach pod B by its Service name. Endpoints exist and B is healthy. What do you check, in order?',
    options: [
      'Reinstall the cluster',
      'In-cluster DNS name is right (<code>service.namespace.svc</code>), CoreDNS is healthy, then whether a <b>NetworkPolicy</b> default-deny is blocking A→B, then the EgressFirewall if B is external',
      'Add more CPU to pod A',
      'Change the StorageClass'],
    answer: [1], hint: 'Name resolution first, then policy. Most "DNS" issues are actually NetworkPolicy.',
    explain: 'Work the layers: confirm the DNS name and that CoreDNS resolves it, then — because a flat cluster becomes default-deny once you add policy — check whether a NetworkPolicy blocks the A→B path (the most common "it\'s DNS" that isn\'t). For external targets, the EgressFirewall is the gate. Narrowing layer by layer beats random changes and shows the interviewer a real mental model.' });

  q({ id: 237, title: 'OOMKilled', difficulty: 'Medium', tags: ['troubleshooting', 'capacity'],
    prompt: 'A container keeps getting <code>OOMKilled</code> (exit 137). What is happening and what are the trade-offs in fixing it?',
    options: [
      'The CPU limit is too low; raise CPU',
      'It exceeded its memory limit and the kernel killed it; either raise the memory limit (costs capacity/scheduling room) or fix the leak/right-size the workload (better, but needs investigation)',
      'The image is corrupt',
      'DNS failed'],
    answer: [1], hint: 'Exit 137 = killed for memory, not CPU. CPU over-limit throttles instead.',
    explain: 'OOMKilled means the container hit its memory limit and was killed (exit 137). Note the contrast the interview wants: memory over-limit is fatal (killed), CPU over-limit only throttles (slow). The trade-off: bumping the limit is fast but consumes node capacity and can worsen scheduling/bin-packing, whereas finding the leak or right-sizing is the durable fix. Saying both — and picking based on whether it\'s a leak or genuine growth — is the defensible answer.' });

  /* Order by difficulty tier, then renumber 1..n (same as the AI track). */
  const RANK = { Easy: 0, Medium: 1, Hard: 2, Extreme: 3 };
  RH.sort((x, y) => RANK[x.difficulty] - RANK[y.difficulty] || x.id - y.id);
  RH.forEach((q, i) => { q.id = i + 1; });

  if (typeof module !== 'undefined' && module.exports) module.exports = RH;
  else root.RH_QUESTIONS = RH;
})(this);
