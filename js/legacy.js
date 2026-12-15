/* Conversão de projetos do «Organigrama Studio ISQAPAVE» (versão anterior) */
'use strict';
(() => {
const r4 = v => Math.round(v * 10000) / 10000;
/* rota com pontos absolutos → extremidades com porto relativo + segmento intermédio */
VI.routeToEnds = (route, boxA, boxB) => {
  const port = (pt, b) => {
    let px = (pt.x - b.x) / (b.w || 1), py = (pt.y - b.y) / (b.h || 1);
    const t = .04;
    if (Math.abs(py - 1) < t) py = 1; else if (Math.abs(py) < t) py = 0;
    if (Math.abs(px - 1) < t) px = 1; else if (Math.abs(px) < t) px = 0;
    return [r4(VI.clamp(px, 0, 1)), r4(VI.clamp(py, 0, 1))];
  };
  const pa = port(route[0], boxA), pb = port(route.at(-1), boxB);
  let mid = null;
  if (route.length >= 4) {
    const vertStart = pa[1] === 0 || pa[1] === 1;
    mid = vertStart ? route[1].y : route[1].x;
  }
  return { pa, pb, mid: mid == null ? null : VI.r2(mid) };
};

const paragraphsFromLegacy = n => {
  if (Array.isArray(n.richText) && n.richText.length) {
    return n.richText.map(p => ({ r: p.runs.map(r => {
      const o = { t: r.text };
      if (r.bold) o.b = true;
      if (r.italic) o.i = true;
      if (r.underline) o.u = true;
      if (p.role !== 'title') o.s = roleFont(n, p.role);
      return o;
    }).concat(p.runs.length ? [] : [{ t: '' }]) }));
  }
  const out = [];
  const tb = typeof n.bold === 'boolean' ? n.bold : true;
  for (const role of ['title', 'name', 'notes']) if (n[role]) for (const t of String(n[role]).split('\n')) {
    const r = { t };
    if (role === 'title' ? tb : (typeof n.bold === 'boolean' && n.bold)) r.b = true;
    if (n.italic) r.i = true;
    if (n.underline) r.u = true;
    if (role !== 'title') r.s = roleFont(n, role);
    out.push({ r: [r] });
  }
  return out.length ? out : [{ r: [{ t: '' }] }];
};
const roleFont = (n, role) => role === 'title' ? n.font : role === 'name' ? (n.documentStyle ? Math.max(5, n.font - .4) : Math.max(10, n.font - 2)) : (n.documentStyle ? Math.max(5, n.font - .6) : Math.max(9, n.font - 4));

function convertPage(p, doc) {
  const shapes = [], conns = [], map = new Map();
  for (const n of p.nodes || []) {
    const id = 's_' + n.id;
    map.set(n.id, id);
    let type = n.shape === 'image' ? 'image' : n.shape === 'text' ? 'text' : n.shape === 'ellipse' ? 'ellipse' : n.shape === 'diamond' ? 'diamond' : n.shape === 'note' ? 'note' : n.shape === 'rect' ? 'rect' : (n.documentStyle && !n.header ? 'orgcard' : 'roundrect');
    const s = {
      id, type, x: n.x, y: n.y, w: n.w, h: n.h, rot: 0,
      text: type === 'image' ? [] : paragraphsFromLegacy(n),
      fill: n.shape === 'text' ? 'none' : n.fill || '#ffffff', fill2: '#269467', grad: n.gradient ? 'radial' : 'none',
      stroke: n.shape === 'text' ? 'none' : n.stroke || '#000000', sw: n.shape === 'text' ? 0 : (n.border ?? 1), dash: 'solid', radius: n.radius ?? 5, opacity: 1, shadow: false,
      font: 'Arial', fs: n.font || 12, fc: n.color || '#000000', bold: false, italic: false, underline: false,
      align: n.textAlign || 'center', valign: 'middle', pad: n.documentStyle ? 3 : 8, lh: n.documentStyle ? 1.1 : 1.25, data: {},
      locked: !!n.locked,
    };
    if (n.notes && !n.richText) s.data.Notas = n.notes;
    if (n.header) s.data.Zona = 'Cabeçalho';
    if (n.footer) s.data.Zona = 'Rodapé';
    if (n.shape === 'text') { s.valign = 'top'; s.align = n.textAlign || 'center'; }
    if (type === 'image' && n.src) s.src = VI.addAssetTo(doc, n.src);
    if (n.groupId) s.group = 'g_' + n.groupId;
    shapes.push(s);
  }
  for (const e of p.edges || []) {
    const A = (p.nodes || []).find(n => n.id === e.from), B = (p.nodes || []).find(n => n.id === e.to);
    if (!A || !B) continue;
    const c = {
      id: 'c_' + e.id, a: { s: map.get(e.from), p: null }, b: { s: map.get(e.to), p: null }, route: e.type === 'straight' ? 'straight' : e.type === 'curve' ? 'curve' : 'orth', mid: null,
      stroke: e.color || '#ff0000', sw: e.width ?? 1, dash: e.dashed ? 'dash' : 'solid', as: 'none', ae: e.arrow ? 'triangle' : 'none', asz: 1, label: e.label || '', lp: .5, fs: VI.fromPt(8), fc: '#222222', round: false,
    };
    if (e.type === 'visio' && Array.isArray(e.route) && e.route.length >= 2) {
      const bf = e.baseFrom || A, bt = e.baseTo || B;
      // pontos movidos com as caixas tal como no Organigrama Studio
      const r = VI.routeToEnds(e.route, bf, bt);
      c.a.p = r.pa; c.b.p = r.pb;
      if (r.mid != null) { const dy = A.y - bf.y, dx = A.x - bf.x; c.mid = VI.r2(r.mid + ((r.pa[1] === 0 || r.pa[1] === 1) ? dy : dx)); }
    }
    conns.push(c);
  }
  return { shapes, conns };
}

VI.addAssetTo = (doc, dataUrl) => {
  for (const [k, v] of Object.entries(doc.assets)) if (v === dataUrl) return 'asset:' + k;
  const id = 'a' + Object.keys(doc.assets).length.toString(36) + Math.random().toString(36).slice(2, 6);
  doc.assets[id] = dataUrl; return 'asset:' + id;
};

VI.convertLegacy = raw => {
  if (!raw || raw.app !== 'OrganigramaStudio') throw Error('Não é um projeto do Organigrama Studio');
  const doc = VI.newDoc(raw.title || 'Organigrama');
  doc.pages = [];
  const pages = Array.isArray(raw.pages) && raw.pages.length ? raw.pages : [{ name: 'Página-1', nodes: raw.nodes, edges: raw.edges, paper: raw.paper }];
  for (const p of pages) {
    const pg = VI.newPage(p.name || 'Página');
    pg.size = 'A4'; pg.orient = (p.paper || raw.paper)?.orientation === 'portrait' ? 'portrait' : 'landscape';
    const r = convertPage(p, doc);
    pg.shapes = r.shapes; pg.conns = r.conns;
    doc.pages.push(pg);
  }
  doc.theme = 'isqapave';
  return doc;
};
})();
