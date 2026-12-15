/* Comandos: área de transferência, ordem, alinhar, estilos, esquema automático */
'use strict';
(() => {
const S = VI.state;
VI.CMDS = {};
VI.cmd = (name, arg, ev) => {
  const f = VI.CMDS[name];
  if (!f) { console.warn('Comando desconhecido', name); return; }
  try { return f(arg, ev); } catch (err) { console.error(err); VI.toast('Erro: ' + err.message); }
};
const C = VI.CMDS;
const need = (n = 1, msg) => { const ss = VI.selShapes(); if (ss.length < n) { VI.toast(msg || (n > 1 ? `Selecione pelo menos ${n} formas (Shift + clique)` : 'Selecione uma forma')); return null; } return ss; };
const unlocked = ss => { if (ss.some(s => s.locked)) { VI.toast('Há formas bloqueadas na seleção'); return false; } return true; };

C.undo = () => VI.undo();
C.redo = () => VI.redo();

/* ---------- área de transferência ---------- */
function pack() {
  const sh = VI.selShapes(), ids = new Set(sh.map(s => s.id));
  const cs = VI.conns().filter(c => S.sel.has(c.id) || (c.a.s && c.b.s && ids.has(c.a.s) && ids.has(c.b.s)));
  if (!sh.length && !cs.length) return null;
  const conns = cs.map(c => {
    const k = VI.copy(c), g = VI.connGeom(c);
    for (const e of ['a', 'b']) if (k[e].s && !ids.has(k[e].s)) { const pt = e === 'a' ? g.A : g.B; k[e] = { x: pt.x, y: pt.y }; }
    return k;
  });
  const assets = {};
  sh.forEach(s => { if (s.src?.startsWith('asset:')) assets[s.src.slice(6)] = S.doc.assets[s.src.slice(6)]; });
  return { shapes: VI.copy(sh), conns, assets, page: VI.page().id };
}
function insertPack(p, off) {
  const map = new Map(), gmap = new Map(), out = [];
  for (const [k, v] of Object.entries(p.assets || {})) if (!S.doc.assets[k]) S.doc.assets[k] = v;
  for (const s0 of p.shapes) {
    const s = VI.copy(s0), id = VI.uid('s'); map.set(s0.id, id);
    s.id = id; s.x += off; s.y += off; s.locked = false;
    if (s.group) { if (!gmap.has(s.group)) gmap.set(s.group, VI.uid('g')); s.group = gmap.get(s.group); }
    VI.shapes().push(s); out.push(id);
  }
  for (const c0 of p.conns) {
    const c = VI.copy(c0); c.id = VI.uid('c');
    for (const e of ['a', 'b']) { if (c[e].s) c[e].s = map.get(c[e].s); else { c[e].x += off; c[e].y += off; } }
    if (c.mid != null) c.mid += off;
    VI.conns().push(c); out.push(c.id);
  }
  S.sel = new Set(out);
}
C.copy = () => {
  const p = pack(); if (!p) return VI.toast('Nada selecionado');
  S.clipboard = p; S.pasteCount = 0;
  try { navigator.clipboard?.writeText('VISIQ:' + JSON.stringify(p)).catch(() => { }); } catch { }
  VI.toast(`${p.shapes.length} forma(s) copiada(s)`);
};
C.cut = () => { const p = pack(); if (!p) return; if (!unlocked(VI.selShapes())) return; S.clipboard = p; S.pasteCount = 0; try { navigator.clipboard?.writeText('VISIQ:' + JSON.stringify(p)).catch(() => { }); } catch { } C.delete(); };
C.paste = async () => {
  if (!S.clipboard) {
    try { const t = await navigator.clipboard.readText(); if (t?.startsWith('VISIQ:')) S.clipboard = JSON.parse(t.slice(6)); } catch { }
  }
  if (!S.clipboard) return VI.toast('A área de transferência está vazia');
  VI.commit(); S.pasteCount++;
  insertPack(S.clipboard, S.clipboard.page === VI.page().id ? 20 * S.pasteCount : 20 * (S.pasteCount - 1));
  VI.changed();
};
C.duplicate = () => { const p = pack(); if (!p) return; VI.commit(); insertPack(p, 20); VI.changed(); };
C.delete = () => {
  if (!S.sel.size) return;
  const sh = VI.selShapes(); if (!unlocked(sh)) return;
  VI.commit();
  const ids = new Set(sh.map(s => s.id));
  const pg = VI.page();
  pg.shapes = pg.shapes.filter(s => !ids.has(s.id));
  pg.conns = pg.conns.filter(c => !S.sel.has(c.id) && !ids.has(c.a.s) && !ids.has(c.b.s));
  S.sel.clear(); S.hover = null; VI.changed();
};
C.selectAll = () => { S.sel = new Set([...VI.shapes().map(s => s.id), ...VI.conns().map(c => c.id)]); VI.selectionChanged(); };

/* ---------- grupos, bloqueio, ordem ---------- */
C.group = () => { const ss = need(2); if (!ss) return; VI.commit(); const g = VI.uid('g'); ss.forEach(s => s.group = g); VI.changed(); VI.toast('Formas agrupadas'); };
C.ungroup = () => { const ss = need(1); if (!ss) return; VI.commit(); ss.forEach(s => delete s.group); VI.changed(); VI.toast('Grupo desfeito'); };
C.lock = () => { const ss = need(1); if (!ss) return; VI.commit(); const v = ss.some(s => !s.locked); ss.forEach(s => s.locked = v); VI.changed(); VI.toast(v ? 'Formas bloqueadas' : 'Formas desbloqueadas'); };
const reorder = fn => { const ss = need(1); if (!ss) return; VI.commit(); const pg = VI.page(); pg.shapes = fn(pg.shapes, new Set(ss.map(s => s.id))); VI.changed(); };
C.front = () => reorder((a, ids) => [...a.filter(s => !ids.has(s.id)), ...a.filter(s => ids.has(s.id))]);
C.back = () => reorder((a, ids) => [...a.filter(s => ids.has(s.id)), ...a.filter(s => !ids.has(s.id))]);
C.forward = () => reorder((a, ids) => { a = [...a]; for (let i = a.length - 2; i >= 0; i--) if (ids.has(a[i].id) && !ids.has(a[i + 1].id)) [a[i], a[i + 1]] = [a[i + 1], a[i]]; return a; });
C.backward = () => reorder((a, ids) => { a = [...a]; for (let i = 1; i < a.length; i++) if (ids.has(a[i].id) && !ids.has(a[i - 1].id)) [a[i], a[i - 1]] = [a[i - 1], a[i]]; return a; });

/* ---------- alinhar, distribuir, tamanho ---------- */
C.align = mode => {
  const ss = need(2); if (!ss || !unlocked(ss)) return;
  const B = VI.unionBox(ss); VI.commit();
  ss.forEach(s => {
    const b = VI.bbox(s);
    if (mode === 'left') s.x += B.x - b.x;
    if (mode === 'right') s.x += B.x + B.w - b.x - b.w;
    if (mode === 'centerX') s.x += B.x + B.w / 2 - b.x - b.w / 2;
    if (mode === 'top') s.y += B.y - b.y;
    if (mode === 'bottom') s.y += B.y + B.h - b.y - b.h;
    if (mode === 'middle') s.y += B.y + B.h / 2 - b.y - b.h / 2;
  });
  VI.changed();
};
C.distribute = axis => {
  const ss = need(3, 'Selecione pelo menos 3 formas'); if (!ss || !unlocked(ss)) return;
  const k = axis === 'x' ? 'x' : 'y', d = axis === 'x' ? 'w' : 'h';
  const items = ss.map(s => ({ s, b: VI.bbox(s) })).sort((a, b) => a.b[k] - b.b[k]);
  const start = items[0].b[k], end = items.at(-1).b[k] + items.at(-1).b[d], gap = (end - start - items.reduce((a, o) => a + o.b[d], 0)) / (items.length - 1);
  VI.commit(); let pos = start;
  items.forEach(o => { o.s[k] += pos - o.b[k]; pos += o.b[d] + gap; });
  VI.changed();
};
C.sameSize = mode => {
  const ss = need(2); if (!ss || !unlocked(ss)) return;
  const first = VI.byId([...S.sel].find(id => VI.byId(id))) || ss[0];
  VI.commit(); ss.forEach(s => { if (mode !== 'h') s.w = first.w; if (mode !== 'w') s.h = first.h; }); VI.changed();
};
C.centerPage = () => {
  const ss = VI.selShapes().length ? VI.selShapes() : VI.shapes(); if (!ss.length) return;
  const B = VI.unionBox(ss), ps = VI.pageSize(), dx = (ps.w - B.w) / 2 - B.x, dy = (ps.h - B.h) / 2 - B.y;
  VI.commit(); VI.moveShapes(ss, dx, dy); VI.changed();
};
VI.moveShapes = (ss, dx, dy) => {
  const ids = new Set(ss.map(s => s.id));
  ss.forEach(s => { s.x = VI.r2(s.x + dx); s.y = VI.r2(s.y + dy); });
  VI.conns().forEach(c => {
    const inA = !c.a.s || ids.has(c.a.s), inB = !c.b.s || ids.has(c.b.s);
    if (inA && inB && (c.a.s || c.b.s)) { if (c.mid != null) { const k = VI.connGeom(c).kind; c.mid += ['V', 'VL'].includes(k) ? dy : dx; } }
  });
};
C.fitText = () => {
  const ss = need(1); if (!ss) return; VI.commit();
  ss.forEach(s => { if (VI.def(s).kind === 'icon') return; const n = VI.textNeededHeight(s); if (n > 4) s.h = VI.r2(Math.max(12, n)); });
  VI.changed();
};
C.rotate = a => { const ss = need(1); if (!ss || !unlocked(ss)) return; VI.commit(); ss.forEach(s => s.rot = +a === 0 ? 0 : (((s.rot || 0) + +a) % 360 + 360) % 360); VI.changed(); };
C.flip = d => { const ss = need(1); if (!ss || !unlocked(ss)) return; VI.commit(); ss.forEach(s => { if (d === 'h') s.flipH = !s.flipH; else s.flipV = !s.flipV; }); VI.changed(); };

/* ---------- estilos ---------- */
VI.setProp = (key, val, opts = {}) => {
  const ss = VI.selShapes(), cs = VI.selConns();
  if (!ss.length && !cs.length) return VI.toast('Selecione formas ou conectores');
  if (!opts.noCommit) VI.commit();
  for (const s of ss) {
    if (['bold', 'italic', 'underline', 'fs', 'fc', 'align'].includes(key)) VI.applyTextStyle(s, key, val);
    else if (key === 'fill') { s.fill = val; if (val === 'none') s.grad = 'none'; }
    else if (key === 'stroke' && s.sw === 0 && val !== 'none') { s.stroke = val; s.sw = 1.06; }
    else s[key] = val;
  }
  const cmap = { stroke: 'stroke', sw: 'sw', dash: 'dash', fc: 'fc', fs: 'fs', font: 'font', opacity: 'opacity' };
  for (const c of cs) if (cmap[key]) c[cmap[key]] = val;
  VI.changed();
};
const textToggle = key => {
  if (S.editing && !S.editing.conn) return VI.editCommand(key);
  const ss = need(1); if (!ss) return;
  const v = !ss.every(s => VI.allRuns(s, key));
  VI.setProp(key, v);
};
C.bold = () => textToggle('bold');
C.italic = () => textToggle('italic');
C.underline = () => textToggle('underline');
VI.scaleText = (s, k) => { s.fs = VI.r2(s.fs * k); for (const p of s.text || []) for (const r of p.r) if (r.s) r.s = VI.r2(r.s * k); };
C.fontGrow = () => { const ss = need(1); if (!ss) return; VI.commit(); ss.forEach(s => VI.scaleText(s, 1.12)); VI.selConns().forEach(c => c.fs = (c.fs || VI.fromPt(8)) * 1.12); VI.changed(); };
C.fontShrink = () => { const ss = need(1); if (!ss) return; VI.commit(); ss.forEach(s => VI.scaleText(s, 1 / 1.12)); VI.selConns().forEach(c => c.fs = (c.fs || VI.fromPt(8)) / 1.12); VI.changed(); };
C.alignText = a => { if (S.editing && !S.editing.conn) return VI.editCommand({ left: 'justifyLeft', center: 'justifyCenter', right: 'justifyRight' }[a]); VI.setProp('align', a); };
C.vAlign = a => VI.setProp('valign', a);
C.noFill = () => VI.setProp('fill', 'none');

/* pincel de formatação */
const STYLE_KEYS = ['fill', 'fill2', 'grad', 'stroke', 'sw', 'dash', 'radius', 'opacity', 'shadow', 'font', 'fs', 'fc', 'bold', 'italic', 'underline', 'align', 'valign', 'pad', 'lh', 'accent'];
const CONN_KEYS = ['stroke', 'sw', 'dash', 'as', 'ae', 'asz', 'route', 'fs', 'fc', 'round'];
C.formatPainter = () => {
  if (S.painter) { S.painter = null; VI.emit('painter'); return; }
  const s = VI.selShapes()[0], c = VI.selConns()[0];
  if (!s && !c) return VI.toast('Selecione a forma com o estilo a copiar');
  S.painter = s ? { shape: Object.fromEntries(STYLE_KEYS.map(k => [k, s[k]])) } : { conn: Object.fromEntries(CONN_KEYS.map(k => [k, c[k]])) };
  VI.emit('painter'); VI.toast('Clique numa forma para aplicar o estilo (Esc cancela)');
};
VI.applyPainter = t => {
  const P = S.painter; S.painter = null; VI.emit('painter');
  VI.commit();
  if (t.type && P.shape) { for (const [k, v] of Object.entries(P.shape)) if (v !== undefined && !(t.type === 'image' && ['fill', 'stroke'].includes(k))) { if (['bold', 'italic', 'underline', 'fs', 'fc'].includes(k)) VI.applyTextStyle(t, k, v); else t[k] = v; } }
  else if (!t.type && P.conn) Object.assign(t, P.conn);
  else if (!t.type && P.shape) { t.stroke = P.shape.stroke; t.sw = P.shape.sw; t.dash = P.shape.dash; }
  else if (t.type && P.conn) { t.stroke = P.conn.stroke; t.sw = P.conn.sw; t.dash = P.conn.dash; }
  S.sel = new Set([t.id]); VI.changed();
};

/* ---------- página ---------- */
C.orient = o => { VI.commit(); const pg = VI.page(); if (pg.size === 'custom') [pg.cw, pg.ch] = [pg.ch, pg.cw]; pg.orient = o; VI.changed(); VI.zoomFit(); };
C.pageSize = v => { VI.commit(); VI.page().size = v; VI.changed(); VI.zoomFit(); };

/* escala o desenho inteiro */
VI.scaleDrawing = (k, ox, oy, tx, ty) => {
  const pg = VI.page();
  pg.shapes.forEach(s => { s.x = VI.r2(tx + (s.x - ox) * k); s.y = VI.r2(ty + (s.y - oy) * k); s.w = VI.r2(s.w * k); s.h = VI.r2(s.h * k); s.sw = VI.r2(Math.max(.3, s.sw * k)); VI.scaleText(s, k); if (s.pad) s.pad = VI.r2(s.pad * k); });
  pg.conns.forEach(c => {
    for (const e of ['a', 'b']) if (!c[e].s) { c[e].x = tx + (c[e].x - ox) * k; c[e].y = ty + (c[e].y - oy) * k; }
    if (c.mid != null) { const kind = VI.connGeom(c).kind; c.mid = VI.r2(['V', 'VL'].includes(kind) ? ty + (c.mid - oy) * k : tx + (c.mid - ox) * k); }
    c.sw = VI.r2(Math.max(.3, c.sw * k)); if (c.fs) c.fs = VI.r2(c.fs * k);
  });
};
const drawingBox = () => {
  const items = VI.shapes().map(VI.bbox);
  VI.conns().forEach(c => { const g = VI.connGeom(c); g.pts.forEach(p => items.push({ x: p.x, y: p.y, w: 0, h: 0 })); });
  return items.length ? VI.unionBox(items.map(b => ({ ...b, pts: 1 }))) : null;
};
C.fitDrawing = () => {
  const B = drawingBox(); if (!B) return;
  const ps = VI.pageSize(), m = 8 * VI.UPM, k = Math.min((ps.w - 2 * m) / B.w, (ps.h - 2 * m) / B.h);
  VI.commit();
  VI.scaleDrawing(k, B.x, B.y, (ps.w - B.w * k) / 2, (ps.h - B.h * k) / 2);
  VI.changed(); VI.zoomFit(); VI.toast('Desenho encaixado na página');
};
C.fitPage = () => {
  const B = drawingBox(); if (!B) return;
  const m = 10 * VI.UPM; VI.commit();
  const pg = VI.page();
  VI.scaleDrawing(1, B.x, B.y, m, m);
  pg.size = 'custom'; pg.cw = VI.r2((B.w + 2 * m) / VI.UPM); pg.ch = VI.r2((B.h + 2 * m) / VI.UPM);
  VI.changed(); VI.zoomFit(); VI.toast(`Página ajustada: ${Math.round(pg.cw)} × ${Math.round(pg.ch)} mm`);
};

/* ---------- esquema automático (organigrama / fluxo) ---------- */
const SKIP = new Set(['text', 'title', 'image', 'legend', 'titleBlock', 'note', 'braceL', 'frame']);
C.layoutOrg = style => {
  const G = (+$('layoutGap')?.value || 12) * VI.UPM;
  const onlySel = $('layoutSel')?.checked && VI.selShapes().length > 1;
  const pool = VI.shapes().filter(s => !VI.def(s).container && !SKIP.has(s.type) && !s.locked && (!onlySel || S.sel.has(s.id)));
  const ids = new Set(pool.map(s => s.id));
  const edges = VI.conns().filter(c => c.a.s && c.b.s && c.a.s !== c.b.s && ids.has(c.a.s) && ids.has(c.b.s) && (c.dash || 'solid') === 'solid');
  if (!edges.length) return VI.toast('Ligue primeiro as caixas (superior → subordinado) com conectores');
  const parent = new Map(), kids = new Map();
  for (const e of edges) { if (parent.has(e.b.s)) continue; parent.set(e.b.s, e.a.s); (kids.get(e.a.s) ?? kids.set(e.a.s, []).get(e.a.s)).push(e.b.s); }
  const H = style !== 'flow', compact = style === 'compact';
  const nodes = [...new Set([...parent.keys(), ...kids.keys()])].map(VI.byId);
  // evita ciclos
  const roots = nodes.filter(n => !parent.has(n.id)).sort((a, b) => a.x - b.x || a.y - b.y);
  if (!roots.length) return VI.toast('A hierarquia tem um ciclo — retire uma ligação');
  const getK = n => (kids.get(n.id) || []).map(VI.byId).sort((a, b) => H ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x);
  const seen = new Set(), depth = new Map(), stacked = new Set(), area = new Map();
  const cross = n => H ? n.w : n.h, main = n => H ? n.h : n.w, IND = 18;
  const rowMax = [];
  const measure = (n, d) => {
    if (seen.has(n.id)) return 0; seen.add(n.id); depth.set(n.id, d);
    const ks = getK(n).filter(k => !seen.has(k.id));
    kids.set(n.id, ks.map(k => k.id));
    if (compact && H && ks.length && ks.every(k => !(kids.get(k.id) || []).length)) {
      stacked.add(n.id); ks.forEach(k => { seen.add(k.id); depth.set(k.id, d + 1); });
      rowMax[d] = Math.max(rowMax[d] || 0, main(n));
      const w = Math.max(cross(n), IND + Math.max(...ks.map(cross)));
      area.set(n.id, w); return w;
    }
    rowMax[d] = Math.max(rowMax[d] || 0, main(n));
    const ws = ks.map(k => measure(k, d + 1)), tot = ws.reduce((a, b) => a + b, 0) + G * Math.max(0, ks.length - 1);
    const w = Math.max(cross(n), tot); area.set(n.id, w); return w;
  };
  roots.forEach(r => measure(r, 0));
  const all = [...seen].map(VI.byId);
  const old = VI.unionBox(all);
  const V = G * 1.6, rowPos = [];
  rowPos[0] = H ? old.y : old.x;
  for (let d = 1; d < rowMax.length + 1; d++) rowPos[d] = rowPos[d - 1] + (rowMax[d - 1] || 0) + V;
  VI.commit();
  const set = (n, c, m) => { if (H) { n.x = VI.r2(c); n.y = VI.r2(m); } else { n.y = VI.r2(c); n.x = VI.r2(m); } };
  const place = (n, start) => {
    const d = depth.get(n.id), aw = area.get(n.id), ks = (kids.get(n.id) || []).map(VI.byId);
    if (stacked.has(n.id)) {
      set(n, start + (aw - Math.max(cross(n), IND + Math.max(...ks.map(cross)))) / 2, rowPos[d]);
      let y = n.y + n.h + G * .7;
      ks.forEach(k => { k.x = VI.r2(n.x + IND); k.y = VI.r2(y); y += k.h + G * .45; });
      return;
    }
    if (!ks.length) { set(n, start + (aw - cross(n)) / 2, rowPos[d]); return; }
    const tot = ks.reduce((a, k) => a + area.get(k.id), 0) + G * (ks.length - 1);
    let c = start + (aw - tot) / 2;
    ks.forEach(k => { place(k, c); c += area.get(k.id) + G; });
    const f = ks[0], l = ks.at(-1);
    const mid = H ? (f.x + f.w / 2 + l.x + l.w / 2) / 2 : (f.y + f.h / 2 + l.y + l.h / 2) / 2;
    set(n, mid - cross(n) / 2, rowPos[d]);
  };
  const total = roots.reduce((a, r) => a + area.get(r.id), 0) + G * (roots.length - 1);
  let c = (H ? old.x + old.w / 2 : old.y + old.h / 2) - total / 2;
  roots.forEach(r => { place(r, c); c += area.get(r.id) + G; });
  // ligações
  for (const e of edges) {
    const p = VI.byId(e.a.s), k = VI.byId(e.b.s); if (!p || !k || parent.get(k.id) !== p.id) continue;
    e.route = 'orth';
    if (stacked.has(p.id)) { e.a = { s: p.id, p: [VI.r2(Math.min(.5, (IND / 2) / p.w)), 1] }; e.b = { s: k.id, p: [0, .5] }; e.mid = null; }
    else if (H) { e.a = { s: p.id, p: [.5, 1] }; e.b = { s: k.id, p: [.5, 0] }; e.mid = VI.r2(p.y + p.h + V / 2); }
    else { e.a = { s: p.id, p: [1, .5] }; e.b = { s: k.id, p: [0, .5] }; e.mid = VI.r2(p.x + p.w + V / 2); }
  }
  VI.changed();
  VI.toast(`Esquema aplicado a ${all.length} formas`);
};
})();
