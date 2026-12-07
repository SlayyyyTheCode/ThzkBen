/*
 * Test-Lab simulators for the Docker & Terraform track. Nothing is executed: each simulator
 * parses your file and shows what the real tool would do (build log, compose topology,
 * terraform plan + dependency graph, nginx routing, ...). Pure functions; browser + Node.
 */
(function (root) {
  const isNode = typeof module !== 'undefined' && module.exports;
  const Diagram = isNode ? require('./diagram.js') : root.Diagram;
  const yaml = isNode ? require('../vendor/js-yaml/js-yaml.min.js') : root.jsyaml;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sec = (title, body) => `<div class="sim-sec"><div class="section-label">${title}</div>${body}</div>`;
  const pre = (lines) => `<pre class="sim-log">${lines.map((l) => (typeof l === 'string' ? esc(l) : l.html)).join('\n')}</pre>`;
  const raw = (html) => ({ html });
  const warnList = (ws) => (ws.length ? sec('Review notes', `<ul class="sim-warn">${ws.map((w) => `<li class="${w[0]}">${w[0] === 'ok' ? '✅' : w[0] === 'bad' ? '⚠️' : 'ℹ️'} ${w[1]}</li>`).join('')}</ul>`) : '');
  const table = (head, rows) => `<table class="grid sim-table"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const code = (s) => `<code>${esc(s)}</code>`;
  const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); };
  const SECRET_RE = /(PASSWORD|SECRET|TOKEN|API_KEY|PRIVATE_KEY)/i;

  /* =============================== Dockerfile =============================== */
  function parseDockerfile(text) {
    const joined = String(text).replace(/\\\r?\n/g, ' ');
    const out = [];
    joined.split(/\r?\n/).forEach((line, i) => {
      const t = line.trim();
      if (!t || t.startsWith('#')) return;
      const m = t.match(/^([A-Za-z]+)\s*(.*)$/);
      if (m) out.push({ op: m[1].toUpperCase(), args: m[2].trim(), line: i + 1 });
    });
    return out;
  }
  function simDockerfile(text) {
    const ins = parseDockerfile(text);
    if (!ins.length) return '<div class="placeholder">Write some Dockerfile instructions, then press Simulate.</div>';
    const stages = [];
    let cur = null;
    for (const i of ins) {
      if (i.op === 'FROM') {
        const m = i.args.match(/^(\S+)(?:\s+AS\s+(\S+))?/i) || [];
        cur = { base: m[1] || '?', name: m[2] || `stage-${stages.length}`, steps: [i] };
        stages.push(cur);
      } else if (cur) cur.steps.push(i);
      else { cur = { base: '(missing FROM)', name: 'stage-0', steps: [i] }; stages.push(cur); }
    }
    const log = ['[+] Building (simulated — nothing is executed)'];
    let n = 0;
    stages.forEach((s) => s.steps.forEach((st, k) => {
      n++;
      const tag = `[${s.name} ${k + 1}/${s.steps.length}]`;
      log.push(` => #${n} ${tag} ${st.op} ${st.args}`.slice(0, 160));
      if (st.op === 'RUN' && /pip3?\s+install|npm\s+(ci|install)|go\s+mod\s+download|apt-get\s+install/.test(st.args)) log.push('        … downloading and installing packages');
    }));
    const final = stages[stages.length - 1];
    log.push(` => exporting final stage "${final.name}" to image`);
    log.push(` => writing image sha256:${hash(text)}${hash(text + 'x')}`);

    const last = (op, s = final) => [...s.steps].reverse().find((x) => x.op === op);
    const all = (op, s = final) => s.steps.filter((x) => x.op === op);
    const user = last('USER');
    const cmd = last('CMD'), ep = last('ENTRYPOINT');
    const envs = all('ENV').map((e) => e.args.replace(/(\b\w*(PASSWORD|SECRET|TOKEN|API_KEY)\w*)(\s*=\s*|\s+)(\S+)/gi, (m0, k, _x, sep) => `${k}${sep}••••`));
    const rows = [
      ['Base image', code(final.base)],
      ['Build stages', stages.length > 1 ? `${stages.length} (${stages.map((s) => esc(s.name)).join(' → ')}) — only the last stage ships` : '1'],
      ['Runs as', user ? code(user.args) : '<b class="bad-txt">root</b> (no USER)'],
      ['Working dir', last('WORKDIR') ? code(last('WORKDIR').args) : '/'],
      ['Exposed ports', all('EXPOSE').map((e) => code(e.args)).join(' ') || '—'],
      ['Environment', envs.map(code).join(' ') || '—'],
      ['Starts with', ep ? `ENTRYPOINT ${code(ep.args)}${cmd ? ' + CMD ' + code(cmd.args) : ''}` : cmd ? `CMD ${code(cmd.args)}` : '<span class="bad-txt">nothing (no CMD/ENTRYPOINT)</span>'],
      ['Healthcheck', last('HEALTHCHECK') ? '✅ ' + code(last('HEALTHCHECK').args.slice(0, 80)) : '—'],
      ['Labels', all('LABEL').map((e) => code(e.args.slice(0, 90))).join(' ') || '—'],
    ];
    const w = [];
    stages.forEach((s) => {
      if (s.base !== 'scratch' && !/:[\w.-]+/.test(s.base) && !/@sha256:/.test(s.base) && !stages.some((x) => x.name === s.base)) w.push(['bad', `${code(s.base)} has no tag — you get whatever "latest" is today. Pin a version.`]);
      if (/:latest\b/.test(s.base)) w.push(['bad', `${code(s.base)} uses <b>latest</b>: builds are not reproducible.`]);
    });
    if (!user || /^(root|0)(:|$)/.test(user.args)) w.push(['bad', 'The container runs as <b>root</b>. Add a user and <code>USER</code> it.']); else w.push(['ok', `Runs as non-root user ${code(user.args)}.`]);
    ins.filter((i) => (i.op === 'ENV' || i.op === 'ARG') && SECRET_RE.test(i.args) && !/_FILE\b/.test(i.args)).forEach((i) => w.push(['bad', `Line ${i.line}: a secret in ${i.op} is baked into the image history — anyone with the image can read it.`]));
    const copyAll = final.steps.findIndex((x) => (x.op === 'COPY' || x.op === 'ADD') && /^(--\S+\s+)*\.\s/.test(x.args));
    const install = final.steps.findIndex((x) => x.op === 'RUN' && /pip3?\s+install|npm\s+(ci|install)|go\s+mod\s+download|bundle\s+install/.test(x.args));
    if (copyAll >= 0 && install >= 0) {
      if (install > copyAll) w.push(['bad', `Layer cache: step ${install + 1} installs dependencies <b>after</b> copying all code (step ${copyAll + 1}), so every code change reinstalls everything.`]);
      else w.push(['ok', `Layer cache: dependencies are installed (step ${install + 1}) before the code is copied (step ${copyAll + 1}); code edits rebuild only the last layers.`]);
    }
    if ((cmd && !cmd.args.startsWith('[')) || (ep && !ep.args.startsWith('['))) w.push(['bad', 'Shell-form CMD/ENTRYPOINT: your app runs under <code>/bin/sh -c</code> and won\'t receive SIGTERM on <code>docker stop</code>. Use the JSON exec form.']);
    if (ins.some((i) => i.op === 'RUN' && /^apt-get\s+update\s*$/.test(i.args))) w.push(['bad', '<code>apt-get update</code> in its own layer goes stale in the cache; combine it with install.']);
    if (ins.some((i) => i.op === 'RUN' && /apt-get\s+install/.test(i.args) && !/rm\s+-rf\s+\/var\/lib\/apt\/lists/.test(i.args))) w.push(['info', 'apt lists are left in the layer (+~20 MB). Remove them in the same RUN.']);
    if (stages.length > 1) w.push(['ok', `Multi-stage build: build tools stay in "${esc(stages[0].name)}"; the final image starts from ${code(final.base)}.`]);

    const nodes = stages.map((s, i) => ({ id: 's' + i, label: s.name, sub: s.base, kind: 'stage' }));
    const edges = [];
    stages.forEach((s, i) => s.steps.forEach((st) => {
      const m = st.args.match(/--from=(\S+)/);
      if (st.op === 'COPY' && m) {
        const j = stages.findIndex((x) => x.name === m[1] || String(stages.indexOf(x)) === m[1]);
        if (j >= 0) edges.push({ a: 's' + j, b: 's' + i, label: 'COPY ' + st.args.replace(/--\S+\s*/g, '').split(/\s+/)[0] });
      }
      if (st.op === 'FROM') { const j = stages.findIndex((x) => x.name === s.base); if (j >= 0 && j !== i) edges.push({ a: 's' + j, b: 's' + i, label: 'FROM' }); }
    }));
    nodes.push({ id: 'img', label: 'Final image', sub: user ? 'user ' + user.args : 'runs as root', kind: 'image' });
    edges.push({ a: 's' + (stages.length - 1), b: 'img', label: 'ships', flow: true });
    return sec('🏗️ Build (docker build)', pre(log)) + sec('🖼️ Resulting image', table(['', ''], rows.map((r) => [`<b>${r[0]}</b>`, r[1]]))) +
      sec('🗺️ Stages', Diagram.render({ nodes, edges })) + warnList(w);
  }

  /* =============================== .dockerignore =============================== */
  const TREES = {
    python: [['app.py', 3], ['requirements.txt', 1], ['src/models.py', 6], ['tests/test_app.py', 4], ['.git/objects/pack/pack-1.pack', 48000], ['__pycache__/app.cpython-312.pyc', 9], ['src/__pycache__/models.cpython-312.pyc', 12], ['.env', 1], ['.venv/lib/python3.12/site-packages/flask/app.py', 92000], ['Dockerfile', 1]],
    node: [['package.json', 2], ['package-lock.json', 310], ['server.js', 5], ['src/routes.js', 7], ['node_modules/express/index.js', 210000], ['dist/bundle.js', 900], ['coverage/lcov.info', 3400], ['npm-debug.log', 120], ['.env.local', 1], ['.git/HEAD', 52000], ['Dockerfile', 1]],
  };
  function globToRe(p) {
    let s = p.replace(/^\//, '').replace(/\/$/, '');
    s = s.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '\u0000').replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]').replace(/\u0000/g, '(?:.*/)?');
    return new RegExp('^' + s + '(?:/.*)?$');
  }
  function simDockerignore(text) {
    const pats = String(text).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    const tree = /node_modules|dist|coverage|\.log/.test(text) ? TREES.node : TREES.python;
    let sent = 0, skipped = 0;
    const rows = tree.map(([f, kb]) => {
      let excluded = false, by = '';
      for (const p of pats) {
        const neg = p.startsWith('!');
        if (globToRe(neg ? p.slice(1) : p).test(f)) { excluded = !neg; by = p; }
      }
      excluded ? (skipped += kb) : (sent += kb);
      return [code(f), `${kb.toLocaleString()} KB`, excluded ? `🚫 excluded by ${code(by)}` : '📦 sent to the build'];
    });
    const fmt = (kb) => (kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB');
    const w = [];
    if (rows.some((r) => /\.env/.test(r[0]) && /sent/.test(r[2]))) w.push(['bad', 'A <code>.env</code> file would be sent into the build context — secrets could end up in an image layer.']);
    if (rows.some((r) => /\.git\//.test(r[0]) && /sent/.test(r[2]))) w.push(['bad', '<code>.git</code> is sent: huge context, and history (maybe secrets) can leak into images.']);
    return sec('📁 Build context for a sample project', table(['File', 'Size', 'Result'], rows)) +
      sec('Summary', `<p>Context sent to Docker: <b>${fmt(sent)}</b> · excluded: <b>${fmt(skipped)}</b> (${pats.length} pattern${pats.length === 1 ? '' : 's'}).</p>`) + warnList(w);
  }

  /* =============================== Compose =============================== */
  const asList = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v) : v != null ? [v] : []);
  function portStr(p) { return typeof p === 'object' ? `${p.published || '?'}:${p.target}` : String(p); }
  function simCompose(text) {
    let doc;
    try { doc = yaml.load(text) || {}; } catch (e) { return `<div class="error-box">YAML error: ${esc(e.message)}</div><p class="muted">Indentation must be spaces (2 per level), and list items start with <code>- </code>.</p>`; }
    const services = doc.services && typeof doc.services === 'object' ? doc.services : {};
    const names = Object.keys(services);
    if (!names.length) return '<div class="placeholder">No services yet. Add one under <code>services:</code>.</div>';
    const deps = (s) => { const d = (services[s] || {}).depends_on; return Array.isArray(d) ? d.map((x) => [x, 'started']) : d && typeof d === 'object' ? Object.entries(d).map(([k, v]) => [k, (v && v.condition || 'service_started').replace('service_', '')]) : []; };
    const order = [], seen = new Set();
    const visit = (s, stack = new Set()) => { if (seen.has(s) || stack.has(s) || !services[s]) return; stack.add(s); deps(s).forEach(([d]) => visit(d, stack)); seen.add(s); order.push(s); };
    names.forEach((s) => visit(s));
    const declaredNets = asList(doc.networks), declaredVols = asList(doc.volumes), declaredSecrets = asList(doc.secrets);
    const proj = 'app';
    const log = ['$ docker compose up -d   (simulated)', `[+] Running ${order.length} service${order.length === 1 ? '' : 's'}`];
    (declaredNets.length ? declaredNets : ['default']).forEach((n) => log.push(` ✔ Network ${proj}_${n}            Created`));
    declaredVols.forEach((v) => log.push(` ✔ Volume "${proj}_${v}"         Created`));
    order.forEach((s) => {
      const sv = services[s] || {};
      const prof = asList(sv.profiles);
      if (prof.length) { log.push(` - Container ${proj}-${s}-1   skipped (only with --profile ${prof.join('/')})`); return; }
      const waits = deps(s).map(([d, c]) => `${d} ${c}`).join(', ');
      const reps = sv.deploy && sv.deploy.replicas ? sv.deploy.replicas : 1;
      for (let i = 1; i <= Math.min(reps, 3); i++) log.push(` ✔ Container ${proj}-${s}-${i}   ${sv.healthcheck ? 'Healthy' : 'Started'}${waits ? `   (waited for: ${waits})` : ''}`);
    });
    const rows = names.map((s) => {
      const sv = services[s] || {};
      const src = sv.image ? code(sv.image) : sv.build ? `build ${code(typeof sv.build === 'object' ? `${sv.build.context || '.'}${sv.build.target ? ' → ' + sv.build.target : ''}` : sv.build)}` : '<span class="bad-txt">no image/build</span>';
      return [`<b>${esc(s)}</b>`, src, asList(sv.ports).map((p) => code(portStr(p))).join(' ') || '—',
        asList(sv.volumes).map((v) => code(typeof v === 'object' ? `${v.source}:${v.target}` : v)).join(' ') || '—',
        asList(sv.networks).map(code).join(' ') || (declaredNets.length ? '<span class="bad-txt">none</span>' : 'default')];
    });
    const nodes = [], edges = [];
    const anyPorts = names.some((s) => asList((services[s] || {}).ports).length);
    if (anyPorts) nodes.push({ id: 'host', label: 'Your machine', sub: 'localhost', kind: 'client', rank: 0 });
    names.forEach((s) => {
      const sv = services[s] || {};
      nodes.push({ id: 'svc:' + s, label: s, sub: sv.image || (sv.build ? 'built locally' : ''), kind: 'container' });
      asList(sv.ports).forEach((p) => { const ps = portStr(p).replace(/^["']|["']$/g, ''); const parts = ps.split(':'); edges.push({ a: 'host', b: 'svc:' + s, label: parts.length > 1 ? `:${parts[parts.length - 2]} → :${parts[parts.length - 1]}` : ':' + ps, flow: true }); });
      deps(s).forEach(([d, c]) => edges.push({ a: 'svc:' + s, b: 'svc:' + d, label: `depends_on (${c})`, dash: true }));
      asList(sv.volumes).forEach((v) => {
        const str = typeof v === 'object' ? `${v.source}:${v.target}` : String(v);
        const [srcV, dst] = str.split(':');
        const id = 'vol:' + srcV;
        if (!nodes.some((n) => n.id === id)) nodes.push({ id, label: srcV, sub: /^[./~]/.test(srcV) ? 'bind mount' : 'named volume', kind: /^[./~]/.test(srcV) ? 'doc' : 'volume' });
        edges.push({ a: 'svc:' + s, b: id, label: dst || '' });
      });
      if (declaredNets.length) asList(sv.networks).forEach((n) => {
        const id = 'net:' + n;
        if (!nodes.some((x) => x.id === id)) nodes.push({ id, label: n, sub: 'network', kind: 'network' });
        edges.push({ a: 'svc:' + s, b: id, label: '', dash: true });
      });
      asList(sv.secrets).forEach((sc) => { const id = 'sec:' + sc; if (!nodes.some((x) => x.id === id)) nodes.push({ id, label: sc, sub: 'secret', kind: 'security' }); edges.push({ a: id, b: 'svc:' + s, label: '/run/secrets', dash: true }); });
    });
    const w = [];
    names.forEach((s) => {
      const sv = services[s] || {};
      asList(sv.ports).forEach((p) => { if (/(^|:)(5432|3306|6379|27017|8086)["']?$/.test(portStr(p))) w.push(['bad', `${code(s)} publishes a database port (${code(portStr(p))}) to your machine — usually only the app needs it.`]); });
      const env = sv.environment || {};
      Object.entries(Array.isArray(env) ? Object.fromEntries(env.map((e) => String(e).split('='))) : env).forEach(([k, v]) => { if (SECRET_RE.test(k) && !/_FILE$/.test(k) && v != null && !/^\$\{/.test(String(v))) w.push(['bad', `${code(s)}: ${code(k)} is hard-coded. Use <code>\${VAR}</code> or a secret.`]); });
      if (sv.image && !/:[\w.-]+$/.test(sv.image)) w.push(['bad', `${code(s)} image ${code(sv.image)} has no tag.`]);
      if (sv.privileged) w.push(['bad', `${code(s)} runs privileged.`]);
      deps(s).forEach(([d, c]) => { if (!services[d]) w.push(['bad', `${code(s)} depends on unknown service ${code(d)}.`]); else if (c === 'healthy' && !services[d].healthcheck) w.push(['bad', `${code(s)} waits for ${code(d)} to be healthy, but ${code(d)} has no healthcheck.`]); });
    });
    asList(services && names).forEach(() => {});
    names.forEach((s) => asList((services[s] || {}).volumes).forEach((v) => { const src = String(typeof v === 'object' ? v.source : v).split(':')[0]; if (!/^[./~]/.test(src) && doc.volumes !== undefined && !declaredVols.includes(src)) w.push(['bad', `Named volume ${code(src)} is used but not declared under top-level <code>volumes:</code>.`]); }));
    if (!anyPorts) w.push(['info', 'Nothing is published to your machine; services are reachable only from each other.']);
    if (!declaredNets.length) w.push(['info', 'All services share the default network and reach each other by service name.']);
    return sec('🚀 Startup', pre(log)) + sec('🗺️ Topology', Diagram.render({ nodes, edges })) +
      sec('📋 Services', table(['Service', 'Source', 'Ports (host:container)', 'Volumes', 'Networks'], rows)) + warnList(w);
  }

  /* =============================== Terraform =============================== */
  function parseHcl(text) {
    const src = String(text).replace(/\/\*[\s\S]*?\*\//g, '');
    const blocks = [], attrs = [];
    let i = 0;
    const n = src.length;
    const skipString = (j) => { j++; let d = 0; while (j < n) { const ch = src[j]; if (ch === '\\') { j += 2; continue; } if (ch === '$' && src[j + 1] === '{') { d++; j += 2; continue; } if (ch === '}' && d) { d--; j++; continue; } if (ch === '"' && !d) return j + 1; j++; } return n; };
    const matchBrace = (j) => { let depth = 0; while (j < n) { const ch = src[j]; if (ch === '"') { j = skipString(j); continue; } if (ch === '#' || (ch === '/' && src[j + 1] === '/')) { while (j < n && src[j] !== '\n') j++; continue; }
      if (src.startsWith('<<', j)) { const m = src.slice(j).match(/^<<-?\s*(\w+)\n/); if (m) { const end = src.indexOf('\n' + m[1], j + m[0].length); const e2 = src.slice(end + 1).search(new RegExp('^\\s*' + m[1])); j = end < 0 ? n : end + 1 + Math.max(0, e2) + m[1].length; continue; } }
      if (ch === '{' || ch === '[' || ch === '(') depth++; else if (ch === '}' || ch === ']' || ch === ')') { depth--; if (depth === 0) return j; } j++; } return n; };
    while (i < n) {
      const rest = src.slice(i);
      const ws = rest.match(/^\s+/); if (ws) { i += ws[0].length; continue; }
      if (rest.startsWith('#') || rest.startsWith('//')) { const e = src.indexOf('\n', i); i = e < 0 ? n : e + 1; continue; }
      const bm = rest.match(/^([A-Za-z_][\w-]*)((?:\s+"[^"]*")*)\s*\{/);
      if (bm) {
        const open = i + bm[0].length - 1, close = matchBrace(open);
        blocks.push({ type: bm[1], labels: [...bm[2].matchAll(/"([^"]*)"/g)].map((m) => m[1]), body: src.slice(open + 1, close) });
        i = close + 1; continue;
      }
      const am = rest.match(/^([A-Za-z_][\w-]*)\s*=\s*/);
      if (am) {
        let j = i + am[0].length;
        const startV = j;
        if (/[{[(]/.test(src[j])) j = matchBrace(j) + 1; else if (src[j] === '"') j = skipString(j); else while (j < n && src[j] !== '\n') j++;
        attrs.push({ key: am[1], value: src.slice(startV, j).trim() });
        i = j; continue;
      }
      const e = src.indexOf('\n', i); i = e < 0 ? n : e + 1;
    }
    return { blocks, attrs };
  }
  function bodyItems(body) {         // top-level attributes and nested block names within a block body
    const p = parseHcl(body);
    return { attrs: p.attrs, blocks: p.blocks };
  }
  const KIND_BY_TYPE = [[/apigateway/, 'gateway'], [/s3_bucket/, 'storage'], [/vpc$|subnet|route|internet_gateway|nat_gateway|eip/, 'network'], [/security_group|iam_|kms|openid|policy/, 'security'],
    [/instance|launch_template|ecs_|autoscaling/, 'container'], [/lambda/, 'function'], [/db_instance|dynamodb|rds|aurora/, 'db'], [/apigateway/, 'gateway'], [/cloudwatch|log_group/, 'monitor'], [/archive_file/, 'doc'], [/ami/, 'image']];
  const kindOf = (type) => { for (const [re, k] of KIND_BY_TYPE) if (re.test(type)) return k; return 'service'; };

  function simTerraform(text, file) {
    const { blocks, attrs } = parseHcl(text);
    if (!blocks.length && attrs.length) {          // *.tfvars
      const rows = attrs.map((a) => [code(a.key), code(a.value.slice(0, 80))]);
      const w = attrs.filter((a) => SECRET_RE.test(a.key)).map((a) => ['bad', `${code(a.key)} looks like a secret — tfvars files usually end up in git. Use <code>TF_VAR_${esc(a.key)}</code> or a secret manager.`]);
      return sec(`🔧 Values loaded with -var-file=${esc(file || 'x.tfvars')}`, table(['Variable', 'Value'], rows)) + pre(['$ terraform plan -var-file=' + (file || 'x.tfvars'), '  (these values override variable defaults; anything not set here falls back to defaults or prompts)']) + warnList(w);
    }
    if (!blocks.length) return '<div class="placeholder">No Terraform blocks yet. Start with <code>resource "type" "name" { … }</code>.</div>';
    const resources = blocks.filter((b) => b.type === 'resource' && b.labels.length >= 2);
    const datas = blocks.filter((b) => b.type === 'data' && b.labels.length >= 2);
    const vars = blocks.filter((b) => b.type === 'variable');
    const outs = blocks.filter((b) => b.type === 'output');
    const mods = blocks.filter((b) => b.type === 'module');
    const moved = blocks.filter((b) => b.type === 'moved');
    const tf = blocks.filter((b) => b.type === 'terraform');
    const locals = blocks.filter((b) => b.type === 'locals');
    const addr = (b) => (b.type === 'data' ? `data.${b.labels[0]}.${b.labels[1]}` : b.type === 'module' ? `module.${b.labels[0]}` : b.type === 'variable' ? `var.${b.labels[0]}` : b.type === 'output' ? `output.${b.labels[0]}` : `${b.labels[0]}.${b.labels[1]}`);
    const log = ['$ terraform plan   (simulated — no cloud calls are made)', ''];
    const shown = (a) => { const v = a.value.replace(/\s+/g, ' '); return v.length > 70 ? v.slice(0, 67) + '…' : v; };
    datas.forEach((b) => {
      log.push(raw(`<span class="dim">  # ${esc(addr(b))} will be read during apply</span>`));
      log.push(` <= data "${b.labels[0]}" "${b.labels[1]}" {`);
      bodyItems(b.body).attrs.forEach((a) => log.push(`      + ${a.key} = ${shown(a)}`));
      log.push(`      + id = (known after apply)`, '    }', '');
    });
    resources.forEach((b) => {
      const it = bodyItems(b.body);
      const cnt = it.attrs.find((a) => a.key === 'count'), fe = it.attrs.find((a) => a.key === 'for_each');
      const multi = cnt ? `[*]  (count = ${shown(cnt)})` : fe ? `[each.key]  (for_each = ${shown(fe)})` : '';
      const life = it.blocks.find((x) => x.type === 'lifecycle');
      log.push(raw(`<span class="dim">  # ${esc(addr(b) + multi)} will be created${life && /prevent_destroy\s*=\s*true/.test(life.body) ? '  🛡️ prevent_destroy' : ''}</span>`));
      log.push(raw(`<span class="add">  + resource "${esc(b.labels[0])}" "${esc(b.labels[1])}" {</span>`));
      it.attrs.filter((a) => a.key !== 'count' && a.key !== 'for_each').forEach((a) => log.push(raw(`<span class="add">      + ${esc(a.key)} = ${esc(shown(a))}</span>`)));
      log.push(raw('<span class="add">      + id = (known after apply)</span>'));
      if (/aws_/.test(b.labels[0])) log.push(raw('<span class="add">      + arn = (known after apply)</span>'));
      it.blocks.filter((x) => x.type !== 'lifecycle').forEach((x) => log.push(raw(`<span class="add">      + ${esc(x.type)}${x.labels.length ? ' "' + esc(x.labels.join('" "')) + '"' : ''} { … }</span>`)));
      log.push(raw('<span class="add">    }</span>'), '');
    });
    mods.forEach((b) => {
      const it = bodyItems(b.body);
      const srcA = it.attrs.find((a) => a.key === 'source'), ver = it.attrs.find((a) => a.key === 'version'), fe = it.attrs.find((a) => a.key === 'for_each');
      log.push(raw(`<span class="dim">  # ${esc(addr(b))}${fe ? '[each.key]' : ''} — module from ${esc(srcA ? srcA.value : '?')}${ver ? ' ' + esc(ver.value) : ''}: its resources will be planned after "terraform init" downloads it</span>`), '');
    });
    moved.forEach((b) => { const it = bodyItems(b.body); const f = it.attrs.find((a) => a.key === 'from'), t = it.attrs.find((a) => a.key === 'to'); log.push(raw(`<span class="dim">  # ${esc(f ? f.value : '?')} has moved to ${esc(t ? t.value : '?')} (no destroy / re-create)</span>`), ''); });
    const nAdd = resources.length;
    log.push(raw(`<b>Plan: ${nAdd}${resources.some((b) => /\b(count|for_each)\s*=/.test(b.body)) ? '+' : ''} to add, 0 to change, 0 to destroy.</b>`));
    if (outs.length) {
      log.push('', 'Changes to Outputs:');
      outs.forEach((b) => { const v = bodyItems(b.body).attrs.find((a) => a.key === 'value'); log.push(raw(`<span class="add">  + ${esc(b.labels[0])} = ${/\b(arn|id|url|endpoint)\b/.test(v ? v.value : '') ? '(known after apply)' : esc(v ? shown(v) : '?')}</span>`)); });
    }

    // inputs / settings
    let settings = '';
    if (vars.length) settings += sec('🔧 Input variables', table(['Variable', 'Type', 'Default', 'Notes'], vars.map((b) => {
      const it = bodyItems(b.body); const g = (k) => (it.attrs.find((a) => a.key === k) || {}).value;
      const notes = [g('sensitive') === 'true' ? '🔒 sensitive' : '', it.blocks.some((x) => x.type === 'validation') ? '✅ validated' : ''].filter(Boolean).join(' · ');
      return [code(b.labels[0]), g('type') ? code(g('type').replace(/\s+/g, ' ').slice(0, 50)) : '—', g('default') != null ? code(g('default').replace(/\s+/g, ' ').slice(0, 50)) : '<i>required — terraform will ask</i>', notes];
    })));
    tf.forEach((b) => {
      const it = bodyItems(b.body);
      const rv = it.attrs.find((a) => a.key === 'required_version');
      const be = it.blocks.find((x) => x.type === 'backend');
      const rp = it.blocks.find((x) => x.type === 'required_providers');
      const lines = [];
      if (rv) lines.push(`Terraform version constraint: ${code(rv.value)}`);
      if (rp) bodyItems(rp.body).attrs.forEach((a) => lines.push(`Provider ${code(a.key)}: ${code(a.value.replace(/\s+/g, ' '))}`));
      if (be) { const ba = bodyItems(be.body).attrs; const g = (k) => (ba.find((a) => a.key === k) || {}).value; lines.push(`State backend: <b>${esc(be.labels[0])}</b>${g('bucket') ? ` → ${code(g('bucket'))}/${code(g('key') || '?')}` : ''}${g('encrypt') === 'true' ? ' · encrypted' : ''}${g('dynamodb_table') ? ' · locks in DynamoDB ' + code(g('dynamodb_table')) : g('use_lockfile') === 'true' ? ' · S3 native locking' : ' · <span class="bad-txt">no locking</span>'}`); }
      if (lines.length) settings += sec('⚙️ Settings (terraform init)', `<ul class="sim-list">${lines.map((l) => `<li>${l}</li>`).join('')}</ul>`);
    });

    // dependency graph
    const nodes = [], edges = [];
    const declared = new Map();
    const add = (b, kind, label, sub) => { const id = addr(b); declared.set(id, true); nodes.push({ id, label, sub, kind }); };
    vars.forEach((b) => add(b, 'var', 'var.' + b.labels[0], 'variable'));
    datas.forEach((b) => add(b, 'data', b.labels[1], 'data ' + b.labels[0]));
    resources.forEach((b) => add(b, kindOf(b.labels[0]), b.labels[1], b.labels[0]));
    mods.forEach((b) => add(b, 'module', 'module.' + b.labels[0], 'module'));
    outs.forEach((b) => add(b, 'output', b.labels[0], 'output'));
    const localDefs = {};
    locals.forEach((b) => bodyItems(b.body).attrs.forEach((a) => { localDefs[a.key] = a.value; }));
    const refsIn = (body) => {
      const out = new Set();
      for (const m of body.matchAll(/\bvar\.([\w-]+)/g)) out.add('var.' + m[1]);
      for (const m of body.matchAll(/\bmodule\.([\w-]+)/g)) out.add('module.' + m[1]);
      for (const m of body.matchAll(/\bdata\.([\w]+)\.([\w-]+)/g)) out.add(`data.${m[1]}.${m[2]}`);
      for (const m of body.matchAll(/(?<![.\w])([a-z][a-z0-9]*_[a-z0-9_]+)\.([\w-]+)/g)) out.add(`${m[1]}.${m[2]}`);
      for (const m of body.matchAll(/\blocal\.([\w-]+)/g)) if (localDefs[m[1]]) refsIn(localDefs[m[1]]).forEach((r) => out.add(r));
      return out;
    };
    const RES_RE = /^(data\.)?[a-z][a-z0-9]*_[a-z0-9_]+\.[\w-]+$/;
    [...vars, ...datas, ...resources, ...mods, ...outs].forEach((b) => refsIn(b.body).forEach((r) => {
      if (r === addr(b)) return;
      if (!declared.has(r)) {                         // defined in another file of the same project
        if (!(RES_RE.test(r) || /^(var|module)\./.test(r)) || /^(count|each|path|terraform|self)\./.test(r)) return;
        declared.set(r, true);
        const parts = r.split('.');
        nodes.push({ id: r, label: parts[0] === 'var' || parts[0] === 'module' ? r : parts[parts.length - 1], sub: (parts[0] === 'data' ? 'data ' + parts[1] : parts[0] === 'var' ? 'variable' : parts[0]) + ' · other file', kind: parts[0] === 'var' ? 'var' : parts[0] === 'module' ? 'module' : 'external' });
        edges.push({ a: r, b: addr(b), label: '', dash: true });
        return;
      }
      edges.push({ a: r, b: addr(b), label: '' });
    }));
    const graph = nodes.length > 1 ? sec('🗺️ Dependency graph (what Terraform builds first → last; dashed = defined in another file)', Diagram.render({ nodes: nodes.slice(0, 30), edges })) : '';

    const w = [];
    if (/"ami-[0-9a-f]{8,}"/.test(text)) w.push(['bad', 'Hard-coded AMI id: it differs per region and goes stale. Use a <code>data "aws_ami"</code> lookup.']);
    if (/from_port\s*=\s*22[\s\S]{0,120}"0\.0\.0\.0\/0"/.test(text)) w.push(['bad', 'SSH (22) is open to the whole internet.']);
    if (/"s3:\*"|actions\s*=\s*\[\s*"\*"\s*\]|Action\s*=\s*"\*"/.test(text)) w.push(['bad', 'Wildcard IAM actions — grant only what is needed.']);
    if (resources.some((b) => b.labels[0] === 'aws_s3_bucket') && !resources.some((b) => b.labels[0] === 'aws_s3_bucket_public_access_block') && /\.tf$/.test(file || '') && file === 'main.tf') w.push(['info', 'No <code>aws_s3_bucket_public_access_block</code> in this file — make sure public access is blocked somewhere.']);
    if (/vpc_id\s*=\s*"vpc-/.test(text)) w.push(['bad', 'Hard-coded VPC id: reference the resource (<code>aws_vpc.main.id</code>) or a variable instead.']);
    resources.forEach((b) => { if (/password\s*=\s*"[^"$]/.test(b.body)) w.push(['bad', `${code(addr(b))} has a literal password in code.`]); });
    if (!w.length) w.push(['ok', 'No common anti-patterns spotted.']);
    return sec('📝 Execution plan', pre(log)) + graph + settings + warnList(w);
  }

  /* =============================== nginx =============================== */
  function simNginx(text) {
    const src = String(text).replace(/#.*$/gm, '');
    const upstreams = {};
    for (const m of src.matchAll(/upstream\s+(\S+)\s*\{([^}]*)\}/g)) upstreams[m[1]] = [...m[2].matchAll(/server\s+([^;\s]+)/g)].map((x) => x[1]);
    const servers = [];
    const re = /server\s*\{/g; let m;
    while ((m = re.exec(src))) {
      let d = 1, j = m.index + m[0].length;
      while (j < src.length && d) { if (src[j] === '{') d++; else if (src[j] === '}') d--; j++; }
      const body = src.slice(m.index + m[0].length, j - 1);
      const listens = [...body.matchAll(/listen\s+(\d+)([^;]*);/g)].map((x) => ({ port: +x[1], ssl: /ssl/.test(x[2]) }));
      const locs = [...body.matchAll(/location\s+(=\s*)?(\S+)\s*\{([^}]*)\}/g)].map((x) => ({ path: x[2], exact: !!x[1], body: x[3] }));
      const top = body.replace(/location\s+[^{]+\{[^}]*\}/g, '');
      servers.push({ listens, locs, top, body });
    }
    if (!servers.length) return '<div class="placeholder">No <code>server { }</code> block yet.</div>';
    const act = (b) => { const r = b.match(/return\s+(\d+)\s+([^;]+);/); if (r) return `return ${r[1]} → ${r[2].replace(/\$host/, 'host').replace(/\$request_uri/, '{path}')}`; const p = b.match(/proxy_pass\s+([^;]+);/); if (p) { const name = p[1].replace(/^https?:\/\//, '').replace(/\/.*$/, ''); return `proxy → ${p[1]}${upstreams[name] ? ` (${upstreams[name].join(', ')})` : ''}`; } return 'serve static files'; };
    const reqs = [['http', '/'], ['http', '/api/users/42'], ['https', '/api/users/42'], ['https', '/api/orders/7'], ['https', '/health']];
    const rows = reqs.map(([scheme, path]) => {
      const port = scheme === 'https' ? 443 : 80;
      const s = servers.find((x) => x.listens.some((l) => l.port === port));
      if (!s) return [code(`${scheme}://host${path}`), '<span class="bad-txt">connection refused (nothing listens on ' + port + ')</span>'];
      if (scheme === 'https' && !s.listens.some((l) => l.port === 443 && l.ssl)) return [code(`${scheme}://host${path}`), '<span class="bad-txt">TLS handshake fails (port 443 without ssl)</span>'];
      const topRet = s.top.match(/return\s+(\d+)\s+([^;]+);/);
      if (topRet) return [code(`${scheme}://host${path}`), esc(`${topRet[1]} redirect → ${topRet[2].replace('$host', 'host').replace('$request_uri', path)}`)];
      const loc = s.locs.filter((l) => (l.exact ? path === l.path : path.startsWith(l.path))).sort((a, b) => b.path.length - a.path.length)[0];
      return [code(`${scheme}://host${path}`), loc ? `location ${code(loc.path)} → ${esc(act(loc.body))}` : '404 (no matching location)'];
    });
    const nodes = [{ id: 'c', label: 'Client', kind: 'client' }, { id: 'ng', label: 'nginx', sub: 'ports ' + [...new Set(servers.flatMap((s) => s.listens.map((l) => l.port + (l.ssl ? ' (TLS)' : ''))))].join(', '), kind: 'gateway' }];
    const edges = [{ a: 'c', b: 'ng', label: 'HTTP / HTTPS', flow: true }];
    Object.entries(upstreams).forEach(([name, list]) => {
      nodes.push({ id: 'u:' + name, label: name, sub: 'upstream', kind: 'lb' });
      const loc = servers.flatMap((s) => s.locs).find((l) => new RegExp('proxy_pass\\s+https?://' + name + '\\b').test(l.body));
      edges.push({ a: 'ng', b: 'u:' + name, label: loc ? loc.path : '' });
      list.forEach((sv) => { nodes.push({ id: 's:' + name + sv, label: sv, kind: 'service' }); edges.push({ a: 'u:' + name, b: 's:' + name + sv, label: '' }); });
    });
    servers.flatMap((s) => s.locs).forEach((l) => { const p = l.body.match(/proxy_pass\s+https?:\/\/([^/;:]+)(:\d+)?/); if (p && !upstreams[p[1]]) { const id = 'd:' + p[1]; if (!nodes.some((n) => n.id === id)) nodes.push({ id, label: p[1] + (p[2] || ''), sub: 'direct', kind: 'service' }); edges.push({ a: 'ng', b: id, label: l.path }); } });
    const headers = [...new Set([...src.matchAll(/proxy_set_header\s+(\S+)/g)].map((x) => x[1]))];
    const w = [];
    if (/ssl_protocols[^;]*TLSv1(\.1)?[\s;]/.test(src)) w.push(['bad', 'Legacy TLS 1.0/1.1 enabled.']);
    if (servers.some((s) => s.listens.some((l) => l.ssl)) && !/Strict-Transport-Security/.test(src)) w.push(['info', 'HTTPS without an HSTS header.']);
    if (headers.length) w.push(['ok', `Forwarded headers: ${headers.map(code).join(' ')}`]);
    return sec('🚦 Request routing (simulated requests)', table(['Request', 'What nginx does'], rows)) + sec('🗺️ Topology', Diagram.render({ nodes, edges })) + warnList(w);
  }

  /* =============================== mosquitto =============================== */
  function simMosquitto(text) {
    const d = {};
    String(text).split(/\r?\n/).forEach((l) => { const t = l.trim(); if (!t || t.startsWith('#')) return; const [k, ...v] = t.split(/\s+/); d[k] = v.join(' '); });
    const EXPL = { listener: 'TCP port the broker accepts MQTT connections on', allow_anonymous: 'whether clients may connect without a username/password', password_file: 'file of users and hashed passwords (create with mosquitto_passwd)', persistence: 'keep retained messages and sessions across restarts', persistence_location: 'where persistence data is written', acl_file: 'per-user topic permissions', cafile: 'CA for TLS client verification', certfile: 'server TLS certificate', keyfile: 'server TLS key' };
    const rows = Object.entries(d).map(([k, v]) => [code(k), code(v), esc(EXPL[k] || '')]);
    const anon = d.allow_anonymous !== 'false';
    const sims = [
      ['sensor connects with no credentials', anon ? '✅ CONNACK 0 — accepted <span class="bad-txt">(anyone on the network can publish fake readings)</span>' : '🚫 CONNACK 5 — not authorised'],
      ['sensor01 connects with a valid password', d.password_file ? '✅ CONNACK 0 — accepted' : anon ? '✅ accepted (credentials ignored)' : '🚫 refused — no password_file configured'],
      ['broker restarts', d.persistence === 'true' ? `✅ retained messages restored from ${esc(d.persistence_location || 'default location')}` : '⚠️ retained messages and queued QoS1/2 messages are lost'],
    ];
    return sec('⚙️ Directives', table(['Directive', 'Value', 'Meaning'], rows)) + sec('📡 Simulated clients', table(['Event', 'Result'], sims.map(([a, b]) => [esc(a), b]))) +
      pre([`$ mosquitto -c /mosquitto/config/mosquitto.conf   (simulated)`, `mosquitto version 2.0 starting`, `Opening ipv4 listen socket on port ${d.listener || 1883}.`, anon ? 'Warning: anonymous access is enabled.' : 'Anonymous access disabled; password file loaded.']);
  }

  /* =============================== shell commands =============================== */
  function flags(line) { return line.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || []; }
  function simShell(text) {
    const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    if (!lines.length) return '<div class="placeholder">Write one command per line, then press Simulate.</div>';
    const blocks = lines.map((line) => {
      const t = flags(line), out = [], notes = [];
      const get = (...names) => { for (let i = 0; i < t.length; i++) for (const nm of names) { if (t[i] === nm) return t[i + 1]; if (t[i].startsWith(nm + '=')) return t[i].slice(nm.length + 1); } return null; };
      const has = (...names) => t.some((x) => names.includes(x) || names.some((nm) => x.startsWith(nm + '=')));
      if (/^docker\s+(image\s+)?build\b/.test(line)) {
        const tag = get('-t', '--tag') || '<none>', ctx = t[t.length - 1];
        notes.push(`Builds an image from the Dockerfile in ${code(ctx)} and tags it ${code(tag)}.`);
        const ba = t.map((x, i) => (x === '--build-arg' ? t[i + 1] : x.startsWith('--build-arg=') ? x.slice(12) : null)).filter(Boolean);
        if (ba.length) notes.push(`Build args: ${ba.map(code).join(' ')}.`);
        out.push('[+] Building 18.4s (11/11) FINISHED', ` => [internal] load build context  ${ctx}`, ' => [1/6] FROM …', ' => …', ` => => naming to docker.io/library/${tag}`);
      } else if (/^docker\s+(container\s+)?run\b/.test(line)) {
        if (has('-d', '--detach')) notes.push('Runs in the background (detached).'); else notes.push('Runs in the foreground — your terminal is attached to the container.');
        const name = get('--name'); if (name) notes.push(`Container name: ${code(name)}.`);
        t.forEach((x, i) => { if (x === '-p' || x === '--publish') notes.push(`Publishes host port ${code(t[i + 1].split(':')[0])} → container port ${code(t[i + 1].split(':').slice(-1)[0])}: open http://localhost:${t[i + 1].split(':')[0]}.`); if (/^(-p|--publish)=/.test(x)) { const v = x.split('=')[1]; notes.push(`Publishes ${code(v)}.`); } });
        const ef = get('--env-file'); if (ef) notes.push(`Loads environment variables from ${code(ef)}.`);
        notes.push(`Image: ${code(t[t.length - 1])}.`);
        out.push(has('-d', '--detach') ? hash(line) + hash(line + '1') : '[app logs stream here…]');
      } else if (/^docker\s+(images|image\s+ls)\b/.test(line)) {
        notes.push('Lists local images and their sizes.');
        out.push('REPOSITORY   TAG      IMAGE ID       CREATED         SIZE', `${(t[t.length - 1] !== 'ls' && t[t.length - 1] !== 'images' ? t[t.length - 1] : 'api').padEnd(12)} 1.4.0    ${hash(line).slice(0, 12)}   2 minutes ago   14.2MB`);
      } else if (/^docker\s+(image\s+)?history\b/.test(line)) {
        notes.push('Shows each layer of the image, the instruction that created it, and its size. Use it to spot fat layers.');
        out.push('IMAGE          CREATED BY                                      SIZE', `${hash(line).slice(0, 12)}   ENTRYPOINT ["/app"]                             0B`, '<missing>      COPY /out/app /app # buildkit                   11.8MB', '<missing>      distroless base layers                          2.4MB');
      } else if (/^docker\s+compose\s+up\b/.test(line)) {
        notes.push(`Starts every service in compose.yaml${has('-d', '--detach') ? ' in the background' : ''}${has('--build') ? ', rebuilding images first' : ''}.`);
        const prof = get('--profile'); if (prof) notes.push(`Also starts services in profile ${code(prof)}.`);
        out.push('[+] Running 3/3', ' ✔ Network app_default  Created', ' ✔ Container app-db-1   Healthy', ' ✔ Container app-web-1  Started');
      } else if (/^docker\s+compose\s+logs\b/.test(line)) {
        notes.push(`Shows logs${has('-f', '--follow') ? ' and keeps following new lines (Ctrl+C to stop)' : ''} for ${code(t[t.length - 1])}.`);
        out.push(`${t[t.length - 1]}-1  | INFO  Uvicorn running on http://0.0.0.0:8000`);
      } else if (/^docker\s+compose\s+exec\b/.test(line)) {
        notes.push(`Opens ${code(t[t.length - 1])} inside the running ${code(t[3])} container.`); out.push('/srv $ ');
      } else if (/^docker\s+(container\s+)?stats\b/.test(line)) {
        notes.push(has('--no-stream') ? 'Prints one snapshot of CPU / memory per container.' : 'Streams live CPU / memory (add --no-stream for one snapshot).');
        out.push('NAME            CPU %   MEM USAGE / LIMIT', 'app-inference-1  12.3%   1.1GiB / 4GiB');
      } else if (/^terraform\s+init\b/.test(line)) {
        notes.push('Downloads providers and modules and configures the backend.');
        if (has('-migrate-state')) notes.push('Copies existing state into the newly configured backend.');
        out.push('Initializing the backend...', 'Initializing provider plugins...', '- Installing hashicorp/aws v5.x...', 'Terraform has been successfully initialized!');
      } else if (/^terraform\s+fmt\b/.test(line)) { notes.push(`Rewrites files to canonical style${has('-recursive') ? ', including sub-folders' : ''}.`); out.push('main.tf'); }
      else if (/^terraform\s+validate\b/.test(line)) { notes.push('Checks syntax and internal consistency (no cloud calls).'); out.push('Success! The configuration is valid.'); }
      else if (/^terraform\s+plan\b/.test(line)) {
        notes.push('Shows what would change, without changing anything.');
        const of = get('-out'); if (of) notes.push(`Saves the plan to ${code(of)} so apply executes exactly this plan.`);
        t.forEach((x, i) => { if (x === '-var' || x.startsWith('-var=')) notes.push(`Sets variable ${code((x === '-var' ? t[i + 1] : x.slice(5)).replace(/["']/g, ''))}.`); if (x === '-var-file' || x.startsWith('-var-file=')) notes.push(`Loads variables from ${code(x === '-var-file' ? t[i + 1] : x.slice(10))}.`); });
        out.push('Plan: 3 to add, 0 to change, 0 to destroy.', of ? `Saved the plan to: ${of}` : '');
      } else if (/^terraform\s+apply\b/.test(line)) {
        const planFile = t.length === 3 && !t[2].startsWith('-') ? t[2] : null;
        notes.push(planFile ? `Applies the saved plan ${code(planFile)} with no further prompt.` : 'Plans again and asks for "yes" before changing anything.');
        out.push('aws_s3_bucket.data: Creating...', 'aws_s3_bucket.data: Creation complete after 2s', 'Apply complete! Resources: 3 added, 0 changed, 0 destroyed.');
      } else if (/^terraform\s+state\s+list\b/.test(line)) { notes.push('Lists every resource address tracked in state.'); out.push('aws_instance.web', 'aws_s3_bucket.data'); }
      else if (/^terraform\s+state\s+mv\b/.test(line)) { notes.push(`Renames ${code(t[3])} to ${code(t[4])} in state — the real resource is untouched (no destroy/create).`); out.push(`Move "${t[3]}" to "${t[4]}"`, 'Successfully moved 1 object(s).'); }
      else if (/^terraform\s+force-unlock\b/.test(line)) { notes.push(`Releases lock ${code(t[t.length - 1])}. Only do this if you are sure no other run is active.`); out.push('Terraform state has been successfully unlocked!'); }
      else if (/^terraform\s+workspace\b/.test(line)) { notes.push(`Workspace command: ${code(t.slice(2).join(' '))}.`); out.push(`Switched to workspace "${t[t.length - 1]}".`); }
      else { notes.push('<span class="bad-txt">Unrecognised command</span> — this simulator knows common <code>docker</code>, <code>docker compose</code> and <code>terraform</code> commands.'); }
      return `<div class="sim-cmd"><div class="sim-prompt">$ ${esc(line)}</div><ul class="sim-list">${notes.map((x) => `<li>${x}</li>`).join('')}</ul>${out.filter(Boolean).length ? pre(out.filter(Boolean)) : ''}</div>`;
    });
    return sec('💻 Simulated terminal', blocks.join(''));
  }

  function simulate(unit, text) {
    const f = (unit.file || '').toLowerCase(), lang = unit.lang;
    const banner = '<div class="sim-banner">🧪 Simulation — nothing is executed. This shows what the real tool would do with your file.</div>';
    let body;
    try {
      if (f.endsWith('.dockerignore')) body = simDockerignore(text);
      else if (lang === 'dockerfile') body = simDockerfile(text);
      else if (lang === 'yaml') body = simCompose(text);
      else if (lang === 'hcl') body = simTerraform(text, unit.file);
      else if (lang === 'shell') body = simShell(text);
      else if (/nginx/.test(f)) body = simNginx(text);
      else if (/mosquitto/.test(f)) body = simMosquitto(text);
      else body = '<div class="placeholder">No simulator for this file type.</div>';
    } catch (e) {
      body = `<div class="error-box">The simulator could not understand this file: ${esc(e.message)}</div>`;
    }
    return banner + body;
  }

  const api = { simulate, parseHcl, parseDockerfile };
  if (isNode) module.exports = api;
  else root.Simulators = api;
})(this);
