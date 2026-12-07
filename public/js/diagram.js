/*
 * Tiny SVG architecture-diagram renderer (no dependencies).
 * spec = {
 *   nodes:  [{ id, label, sub?, kind, c?, r? }]     c/r = grid column/row (fractions allowed). Omit to auto-layout.
 *   edges:  [{ a, b, label?, dash?, flow?, both?, color? }]
 *   groups: [{ label, c1, r1, c2, r2, tone? }]      dashed zones (VPC, AZ, cluster...)
 *   caption?: string
 * }
 */
(function (root) {
  const KINDS = {
    client: ['👤', '#fde7f0', '#e9a3bf'], device: ['📟', '#fde7f0', '#e9a3bf'], user: ['👤', '#fde7f0', '#e9a3bf'],
    service: ['⚙️', '#ece8ff', '#b3a6f2'], container: ['📦', '#ece8ff', '#b3a6f2'], function: ['λ', '#ece8ff', '#b3a6f2'],
    gateway: ['🚪', '#dbeeff', '#93c3ee'], lb: ['⚖️', '#dbeeff', '#93c3ee'], cdn: ['🌐', '#dbeeff', '#93c3ee'], dns: ['🧭', '#dbeeff', '#93c3ee'],
    db: ['🗄️', '#dcf5e7', '#8fd3ad'], storage: ['🪣', '#dcf5e7', '#8fd3ad'], volume: ['💾', '#dcf5e7', '#8fd3ad'], vector: ['🧭', '#dcf5e7', '#8fd3ad'],
    cache: ['⚡', '#fff4cf', '#ecd27a'], queue: ['📬', '#fff4cf', '#ecd27a'], stream: ['🌊', '#fff4cf', '#ecd27a'],
    llm: ['🧠', '#ffe9d1', '#f2bd85'], agent: ['🤖', '#ffe9d1', '#f2bd85'], tool: ['🛠️', '#ffe9d1', '#f2bd85'], model: ['🧠', '#ffe9d1', '#f2bd85'],
    security: ['🔐', '#ffe0e5', '#f0a3b1'], idp: ['🪪', '#ffe0e5', '#f0a3b1'], ca: ['📜', '#ffe0e5', '#f0a3b1'],
    network: ['🔀', '#eef1f5', '#b9c2cf'], external: ['☁️', '#eef1f5', '#b9c2cf'], monitor: ['📈', '#eef1f5', '#b9c2cf'],
    var: ['🔧', '#f6f2fd', '#cbbff0'], output: ['📤', '#f6f2fd', '#cbbff0'], module: ['🧩', '#dbeeff', '#93c3ee'], data: ['🔎', '#eef1f5', '#b9c2cf'],
    stage: ['🏗️', '#ece8ff', '#b3a6f2'], image: ['🖼️', '#dcf5e7', '#8fd3ad'], doc: ['📄', '#f6f2fd', '#cbbff0'],
  };
  const CW = 178, CH = 100, BW = 140, BH = 56, PAD = 14;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const trunc = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));

  /** Layered left-to-right layout for nodes missing c/r. */
  function autoLayout(spec) {
    const nodes = spec.nodes, byId = new Map(nodes.map((n) => [n.id, n]));
    if (nodes.every((n) => n.c != null && n.r != null)) return;
    const rank = new Map(nodes.map((n) => [n.id, 0]));
    const edges = (spec.edges || []).filter((e) => byId.has(e.a) && byId.has(e.b) && e.a !== e.b && !e.noRank);
    for (let i = 0; i < nodes.length; i++) {          // Bellman-Ford style longest path, bounded (tolerates cycles)
      let changed = false;
      for (const e of edges) if (rank.get(e.b) < rank.get(e.a) + 1 && rank.get(e.a) + 1 < nodes.length) { rank.set(e.b, rank.get(e.a) + 1); changed = true; }
      if (!changed) break;
    }
    const cols = new Map();
    nodes.forEach((n) => { const r = n.rank != null ? n.rank : rank.get(n.id); if (!cols.has(r)) cols.set(r, []); cols.get(r).push(n); });
    const maxRows = Math.max(...[...cols.values()].map((c) => c.length));
    [...cols.keys()].sort((a, b) => a - b).forEach((r, ci) => {
      const col = cols.get(r);
      const offset = (maxRows - col.length) / 2;
      col.forEach((n, i) => { n.c = ci; n.r = offset + i; });
    });
  }

  let cw = CW;
  function center(n) { return [n.c * cw + cw / 2 + PAD, n.r * CH + CH / 2 + PAD]; }
  function clip(from, to) {             // point where the segment from->to leaves the box around `from`
    const [x1, y1] = from, [x2, y2] = to;
    const dx = x2 - x1, dy = y2 - y1;
    if (!dx && !dy) return from;
    const sx = dx ? (BW / 2 + 3) / Math.abs(dx) : Infinity, sy = dy ? (BH / 2 + 3) / Math.abs(dy) : Infinity;
    const s = Math.min(sx, sy);
    return [x1 + dx * s, y1 + dy * s];
  }

  function render(specIn) {
    if (!specIn || !specIn.nodes || !specIn.nodes.length) return '';
    const spec = { ...specIn, nodes: specIn.nodes.map((n) => ({ ...n })) };
    const auto = spec.nodes.some((n) => n.c == null || n.r == null);
    autoLayout(spec);
    cw = spec.cw || (auto && (spec.edges || []).some((e) => e.label) ? 250 : CW);
    const byId = new Map(spec.nodes.map((n) => [n.id, n]));
    const maxC = Math.max(...spec.nodes.map((n) => n.c), ...(spec.groups || []).map((g) => g.c2));
    const maxR = Math.max(...spec.nodes.map((n) => n.r), ...(spec.groups || []).map((g) => g.r2));
    const W = (maxC + 1) * cw + PAD * 2, H = (maxR + 1) * CH + PAD * 2;
    let svg = `<svg class="arch" viewBox="0 0 ${W} ${H}" width="100%" role="img" xmlns="http://www.w3.org/2000/svg">
      <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#8a7fd0"/></marker></defs>`;
    for (const g of spec.groups || []) {
      const x = g.c1 * cw + PAD + 6, y = g.r1 * CH + PAD + 2, w = (g.c2 - g.c1 + 1) * cw - 12, h = (g.r2 - g.r1 + 1) * CH - 4;
      svg += `<rect class="zone ${g.tone || ''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/><text class="zone-label" x="${x + 10}" y="${y + 15}">${esc(g.label)}</text>`;
    }
    for (const e of spec.edges || []) {
      const A = byId.get(e.a), B = byId.get(e.b);
      if (!A || !B) continue;
      const ca = center(A), cb = center(B);
      const p1 = clip(ca, cb), p2 = clip(cb, ca);
      const cls = ['edge', e.dash ? 'dash' : '', e.flow ? 'flow' : '', e.color ? 'c-' + e.color : ''].join(' ');
      svg += `<line class="${cls}" x1="${p1[0].toFixed(1)}" y1="${p1[1].toFixed(1)}" x2="${p2[0].toFixed(1)}" y2="${p2[1].toFixed(1)}" marker-end="url(#ah)"${e.both ? ' marker-start="url(#ah)"' : ''}/>`;
      if (e.label) {
        const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
        const t = trunc(e.label, 30), w = t.length * 6.1 + 10;
        svg += `<rect class="elabel-bg" x="${(mx - w / 2).toFixed(1)}" y="${(my - 9).toFixed(1)}" width="${w.toFixed(1)}" height="17" rx="6"/><text class="elabel" x="${mx.toFixed(1)}" y="${(my + 4).toFixed(1)}">${esc(t)}</text>`;
      }
    }
    for (const n of spec.nodes) {
      const [cx, cy] = center(n);
      const [icon, fill, stroke] = KINDS[n.kind] || KINDS.service;
      const x = cx - BW / 2, y = cy - BH / 2;
      svg += `<g class="node"><title>${esc(n.label)}${n.sub ? ' — ' + esc(n.sub) : ''}</title>
        <rect x="${x}" y="${y}" width="${BW}" height="${BH}" rx="12" fill="${fill}" stroke="${stroke}"/>
        <text class="nicon" x="${x + 16}" y="${cy + 6}">${icon}</text>
        <text class="nlabel" x="${x + 32}" y="${n.sub ? cy - 3 : cy + 4}">${esc(trunc(n.label, 16))}</text>
        ${n.sub ? `<text class="nsub" x="${x + 32}" y="${cy + 12}">${esc(trunc(n.sub, 19))}</text>` : ''}</g>`;
    }
    svg += '</svg>';
    return `<figure class="diagram">${svg}${spec.caption ? `<figcaption>${esc(spec.caption)}</figcaption>` : ''}</figure>`;
  }

  const api = { render, KINDS, autoLayout };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Diagram = api;
})(this);
