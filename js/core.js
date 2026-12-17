/* Visio ISQAPAVE — núcleo: utilitários, estado, documento, histórico */
'use strict';
const VI = window.VI = {};
VI.APP = 'VisioISQAPAVE';
VI.VERSION = 2;
VI.UPM = 4;               // unidades de desenho por milímetro
VI.PT = 0.3528 * 4;       // unidades por ponto tipográfico
const $ = VI.$ = id => document.getElementById(id);

VI.uid = (p = 's') => p + Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 7);
VI.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
VI.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
VI.copy = v => JSON.parse(JSON.stringify(v));
VI.r2 = v => Math.round(v * 100) / 100;
VI.isHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
VI.mixHex = (a, b, t) => {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
VI.rgbToHex = c => {
  const m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  return m ? '#' + [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join('') : (VI.isHex(c) ? c : null);
};
VI.toPt = u => VI.r2(u / VI.PT);
VI.fromPt = p => p * VI.PT;
VI.toMm = u => VI.r2(u / VI.UPM);

/* ---------- Papel ---------- */
VI.PAPERS = { A5: [210, 148], A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594], Letter: [279.4, 215.9], Legal: [355.6, 215.9], Tabloid: [431.8, 279.4] };
VI.pageSize = (pg = VI.page()) => {
  let w, h;
  if (pg.size === 'custom') { w = pg.cw || 297; h = pg.ch || 210; return { w: w * VI.UPM, h: h * VI.UPM, mmW: w, mmH: h }; }
  const d = VI.PAPERS[pg.size] || VI.PAPERS.A4;
  [w, h] = pg.orient === 'portrait' ? [d[1], d[0]] : [d[0], d[1]];
  return { w: w * VI.UPM, h: h * VI.UPM, mmW: w, mmH: h };
};

/* ---------- Temas ---------- */
VI.THEMES = {
  isqapave: { name: 'ISQAPAVE', fill: '#e3f3e8', fill2: '#2e9e57', stroke: '#2b8a4e', text: '#14251b', line: '#55635b', accent: '#d63c35' },
  office: { name: 'Azul', fill: '#dce8f7', fill2: '#2f6fb5', stroke: '#2f6fb5', text: '#13233a', line: '#4d5b70', accent: '#2f6fb5' },
  cinza: { name: 'Cinzento', fill: '#eef0f2', fill2: '#7b8794', stroke: '#5f6b77', text: '#1f262d', line: '#5f6b77', accent: '#5f6b77' },
  laranja: { name: 'Laranja', fill: '#fdebd8', fill2: '#e0802b', stroke: '#c96a17', text: '#3a2210', line: '#7d5b43', accent: '#e0802b' },
  violeta: { name: 'Violeta', fill: '#ece4f7', fill2: '#7b55b8', stroke: '#6b47a8', text: '#24183a', line: '#5c5170', accent: '#7b55b8' },
  noite: { name: 'Noite', fill: '#22323f', fill2: '#0f1c26', stroke: '#9fb9cc', text: '#f1f6fa', line: '#8aa0b2', accent: '#f0b44c' },
  papel: { name: 'Preto e branco', fill: '#ffffff', fill2: '#cccccc', stroke: '#111111', text: '#111111', line: '#111111', accent: '#111111' },
};

/* ---------- Estado ---------- */
VI.state = {
  doc: null, pageIndex: 0,
  sel: new Set(),           // ids de formas e conectores
  view: { x: 60, y: 40, z: 1 },
  tool: 'pointer', hover: null, drag: null, editing: null,
  clipboard: null, painter: null, pasteCount: 0,
  opts: { rulers: true, grid: true, snap: true, guides: true, ports: false, autoconnect: true, shapes: true, format: true, mini: false },
  history: [], future: [], dirty: false,
};
const S = VI.state;

VI.newPage = (name, base) => ({
  id: VI.uid('p'), name: name || 'Página-1',
  size: base?.size || 'A4', orient: base?.orient || 'landscape', cw: base?.cw, ch: base?.ch,
  bg: '#ffffff', connStyle: base?.connStyle || 'orth', shapes: [], conns: [],
});
VI.newDoc = (title = 'Desenho1') => ({
  app: VI.APP, version: VI.VERSION, id: VI.uid('d'), title,
  created: new Date().toISOString(), updated: new Date().toISOString(),
  theme: 'isqapave', pages: [VI.newPage('Página-1')], assets: {},
});
VI.doc = () => S.doc;
S.doc = VI.newDoc();
VI.page = () => S.doc.pages[S.pageIndex] || S.doc.pages[0];
VI.shapes = () => VI.page().shapes;
VI.conns = () => VI.page().conns;
VI.byId = id => VI.page().shapes.find(s => s.id === id) || null;
VI.connById = id => VI.page().conns.find(c => c.id === id) || null;
VI.selShapes = () => VI.page().shapes.filter(s => S.sel.has(s.id));
VI.selConns = () => VI.page().conns.filter(c => S.sel.has(c.id));
VI.theme = () => VI.THEMES[S.doc?.theme] || VI.THEMES.isqapave;
VI.asset = src => (src && src.startsWith('asset:')) ? (S.doc.assets[src.slice(6)] || '') : (src || '');
VI.addAsset = dataUrl => {
  for (const [k, v] of Object.entries(S.doc.assets)) if (v === dataUrl) return 'asset:' + k;
  const id = VI.uid('a'); S.doc.assets[id] = dataUrl; return 'asset:' + id;
};

/* ---------- Eventos ---------- */
const listeners = {};
VI.on = (ev, fn) => (listeners[ev] ??= []).push(fn);
VI.emit = (ev, ...a) => (listeners[ev] || []).forEach(fn => fn(...a));

/* ---------- Histórico ---------- */
const snap = () => JSON.stringify({ title: S.doc.title, theme: S.doc.theme, pages: S.doc.pages, pageIndex: S.pageIndex });
VI.commit = () => {
  S.history.push(snap());
  if (S.history.length > 120) S.history.shift();
  S.future = [];
  S.dirty = true;
};
const restore = json => {
  const o = JSON.parse(json);
  Object.assign(S.doc, { title: o.title, theme: o.theme, pages: o.pages });
  S.pageIndex = VI.clamp(o.pageIndex, 0, S.doc.pages.length - 1);
  S.sel.clear();
};
VI.undo = () => { if (!S.history.length) return; VI.finishEdit?.(true); S.future.push(snap()); restore(S.history.pop()); VI.changed(true); VI.toast('Desfeito'); };
VI.redo = () => { if (!S.future.length) return; S.history.push(snap()); restore(S.future.pop()); VI.changed(true); VI.toast('Refeito'); };

/* Notifica alteração: re-render e gravação automática */
VI.changed = (structural = false, part = null) => {
  S.dirty = true;
  S.doc.updated = new Date().toISOString();
  VI.requestRender(structural ? null : part);
  VI.emit('change', structural);
};
VI.selectionChanged = () => { VI.requestOverlay(); VI.emit('selection'); };

VI.setSelection = ids => { S.sel = new Set(ids); VI.selectionChanged(); };
VI.clearSelection = () => { if (S.sel.size) { S.sel.clear(); VI.selectionChanged(); } };

/* Expande a seleção a grupos inteiros */
VI.groupOf = s => s.group ? VI.shapes().filter(x => x.group === s.group) : [s];

VI.toast = (msg, ms = 3200) => {
  const t = $('toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(VI.toast.t); VI.toast.t = setTimeout(() => t.classList.remove('show'), ms);
};

/* Página activa */
VI.switchPage = i => {
  VI.finishEdit?.(true);
  S.pageIndex = VI.clamp(i, 0, S.doc.pages.length - 1);
  S.sel.clear(); S.hover = null;
  VI.requestRender(); VI.emit('page');
  requestAnimationFrame(() => VI.zoomFit());
};
