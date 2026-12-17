/* Interação: rato, teclado, arrastar */
'use strict';
(() => {
const S = VI.state, svg = $('canvas'), work = $('work');
let space = false, lastDown = null;
const TH = 3;
const ROT_SNAP = 5, GRID_SNAP = 10;

VI.WIRE = () => ({ ae: 'none', as: 'none', stroke: '#111111', sw: VI.r2(VI.fromPt(.75)), route: 'orth' });
VI.makeConn = (a, b, o = {}) => ({
  id: VI.uid('c'), a, b, route: null, mid: null, stroke: VI.theme().line, sw: VI.r2(VI.fromPt(1)), dash: 'solid',
  as: 'none', ae: 'triangle', asz: 1, label: '', lp: .5, fs: VI.fromPt(8), fc: '#222222', round: false, ...o,
});

const isOrg = s => /^org/.test(s.type);
const tolW = () => 5 / S.view.z;

/* ---------- alvo para ligar ---------- */
function findTarget(p, exclude) {
  const s = VI.shapeAt(p.x, p.y, 6 / S.view.z, exclude);
  if (!s) return null;
  // símbolos elétricos: liga sempre ao terminal mais próximo
  const port = VI.nearestPort(s, p.x, p.y, VI.isElec(s) ? Infinity : 11 / S.view.z);
  return { shape: s, port };
}
const endFromTarget = (t, p) => t ? { s: t.shape.id, p: t.port ? t.port.p : null } : { x: VI.r2(p.x), y: VI.r2(p.y) };

/* ---------- caixa / alvos de alinhamento ---------- */
function snapTargets(excludeIds) {
  const ps = VI.pageSize(), boxes = VI.shapes().filter(s => !excludeIds.has(s.id)).map(VI.bbox);
  boxes.push({ x: 0, y: 0, w: ps.w, h: ps.h, page: true });
  return boxes;
}
function snapMove(D, dx, dy, alt) {
  const b = D.box, guides = [];
  let nx = b.x + dx, ny = b.y + dy, sx = false, sy = false;
  if (S.opts.guides && !alt) {
    const thr = 8 / S.view.z;
    let best = null;
    for (const t of D.targets) {
      const tx = t.page ? [t.x + t.w / 2] : [t.x, t.x + t.w / 2, t.x + t.w];
      for (const [i, m] of [nx, nx + b.w / 2, nx + b.w].entries()) for (const v of tx) {
        const d = v - m; if (Math.abs(d) < thr && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, v, t, i };
      }
    }
    if (best) { nx += best.d; sx = true; const y1 = Math.min(ny, best.t.y), y2 = Math.max(ny + b.h, best.t.y + best.t.h); guides.push([best.v, y1 - 10, best.v, y2 + 10]); }
    best = null;
    for (const t of D.targets) {
      const ty = t.page ? [t.y + t.h / 2] : [t.y, t.y + t.h / 2, t.y + t.h];
      for (const m of [ny, ny + b.h / 2, ny + b.h]) for (const v of ty) {
        const d = v - m; if (Math.abs(d) < thr && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, v, t };
      }
    }
    if (best) { ny += best.d; sy = true; const x1 = Math.min(nx, best.t.x), x2 = Math.max(nx + b.w, best.t.x + best.t.w); guides.push([x1 - 10, best.v, x2 + 10, best.v]); }
  }
  if (S.opts.snap && !alt) {
    // passos da grelha contados a partir da posição inicial: caixas fora da grelha (ex.: importadas de PDF) não saltam
    if (!sx) nx = b.x + Math.round((nx - b.x) / GRID_SNAP) * GRID_SNAP;
    if (!sy) ny = b.y + Math.round((ny - b.y) / GRID_SNAP) * GRID_SNAP;
  }
  D.guides = guides;
  return { dx: nx - b.x, dy: ny - b.y };
}

/* ---------- iniciar arrastos ---------- */
function startMove(e, p, clickId) {
  const sel = VI.selShapes().filter(s => !s.locked);
  const ids = new Set(sel.map(s => s.id));
  // conteúdo dos contentores acompanha
  for (const c of sel.filter(s => VI.def(s).container)) {
    const cb = VI.bbox(c);
    VI.shapes().forEach(s => { if (!ids.has(s.id) && !s.locked && s !== c) { const b = VI.bbox(s); if (b.x >= cb.x - 1 && b.y >= cb.y - 1 && b.x + b.w <= cb.x + cb.w + 1 && b.y + b.h <= cb.y + cb.h + 1) ids.add(s.id); } });
  }
  const items = VI.shapes().filter(s => ids.has(s.id));
  const freeConns = VI.selConns().filter(c => !c.a.s && !c.b.s);
  const mids = VI.conns().filter(c => c.mid != null && (c.a.s ? ids.has(c.a.s) : true) && (c.b.s ? ids.has(c.b.s) : true) && (c.a.s || c.b.s)).map(c => ({ c, m: c.mid, axis: VI.midAxis(VI.connGeom(c).kind) }));
  if (!items.length && !freeConns.length) return;
  const box = VI.unionBox(items.length ? items : freeConns.map(c => ({ pts: 1, x: Math.min(c.a.x, c.b.x), y: Math.min(c.a.y, c.b.y), w: Math.abs(c.a.x - c.b.x), h: Math.abs(c.a.y - c.b.y) })));
  S.drag = {
    kind: 'move', sx: e.clientX, sy: e.clientY, p0: p, clickId, commitOnMove: true,
    items: items.map(s => ({ s, x: s.x, y: s.y })), conns: freeConns.map(c => ({ c, a: { ...c.a }, b: { ...c.b } })), mids,
    box, targets: snapTargets(ids),
  };
}

function startResize(e, p, h) {
  const sel = VI.selShapes().filter(s => !s.locked); if (!sel.length) return;
  S.drag = { kind: 'resize', h, sx: e.clientX, sy: e.clientY, p0: p, commitOnMove: true, single: sel.length === 1, items: sel.map(s => ({ s, x: s.x, y: s.y, w: s.w, h: s.h, rot: s.rot || 0 })), box: VI.unionBox(sel) };
}

function startNewConn(e, p, from, fromPort, fromArrow) {
  const a = from ? { s: from.id, p: fromPort ? fromPort.p : null } : { x: p.x, y: p.y };
  const ae = from && isOrg(from) ? 'none' : 'triangle';
  const conn = VI.makeConn(a, { x: p.x, y: p.y }, VI.isElec(from) ? VI.WIRE() : { ae });
  S.drag = { kind: 'newconn', sx: e.clientX, sy: e.clientY, p0: p, conn, from, fromArrow, exclude: new Set(from ? [from.id] : []) };
}

function handleDown(h, e, p) {
  const [kind, arg] = h.split(':');
  if (kind === 'rs') return startResize(e, p, arg);
  if (kind === 'rot') { const s = VI.selShapes()[0]; if (!s) return; const c = VI.center(s); S.drag = { kind: 'rotate', s, c, a0: Math.atan2(p.y - c.y, p.x - c.x), r0: s.rot || 0, sx: e.clientX, sy: e.clientY, commitOnMove: true }; return; }
  if (kind === 'ep') { const c = VI.selConns()[0]; if (!c) return; S.drag = { kind: 'endpoint', c, end: arg, orig: { ...c[arg] }, sx: e.clientX, sy: e.clientY, commitOnMove: true, exclude: new Set() }; return; }
  if (kind === 'mid') { const c = VI.selConns()[0]; if (!c) return; const g = VI.connGeom(c); S.drag = { kind: 'mid', c, axis: VI.midAxis(g.kind), sx: e.clientX, sy: e.clientY, commitOnMove: true }; return; }
  if (kind === 'ac') { const s = S.hover; if (!s) return; startNewConn(e, p, s, null, { s, dir: +arg }); return; }
  if (kind === 'pt') { const s = S.hover; if (!s) return; const port = VI.portsOf(s)[+arg]; startNewConn(e, p, s, { p: port }); return; }
}

/* ---------- pointerdown ---------- */
svg.addEventListener('pointerdown', e => {
  VI.hideMenus?.();
  if (e.button === 2) return;
  const p = VI.screenToWorld(e.clientX, e.clientY);
  if (S.editing) VI.finishEdit(true);
  svg.focus({ preventScroll: true });
  if (e.button === 1 || space || S.tool === 'pan') { e.preventDefault(); S.drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: S.view.x, vy: S.view.y, moved: true }; svg.classList.add('panning'); return; }
  const h = e.target.closest?.('[data-h]');
  if (S.sim?.on && !h && VI.simDown(e, p)) return;
  if (h) { e.preventDefault(); handleDown(h.dataset.h, e, p); return; }
  const tol = tolW();
  if (S.painter) {
    const t = VI.connAt(p.x, p.y, tol) || VI.shapeAt(p.x, p.y, tol);
    if (t) VI.applyPainter(t); return;
  }
  if (S.tool === 'connector') {
    const s = VI.shapeAt(p.x, p.y, 6 / S.view.z);
    startNewConn(e, p, s, s ? VI.nearestPort(s, p.x, p.y, VI.isElec(s) ? Infinity : 11 / S.view.z) : null); return;
  }
  if (S.tool === 'text') {
    const s = VI.shapeAt(p.x, p.y, tol);
    if (s) { VI.beginEdit(s.id); return; }
    VI.commit();
    const t = VI.makeShape('text', p.x, p.y - 14, 160, 30); t.text = [{ r: [{ t: '' }] }]; t.align = 'left'; t.autoH = true;
    VI.shapes().push(t); VI.changed(); VI.beginEdit(t.id); return;
  }
  const conn = VI.connAt(p.x, p.y, tol);
  const shp = VI.shapeAt(p.x, p.y, tol);
  // duplo clique detetado aqui: o redesenho entre cliques impede o evento nativo
  const now = performance.now(), hitId = (conn && (!shp || !VI.pointInShape(shp, p.x, p.y, -3 / S.view.z)) ? conn : shp)?.id;
  if (hitId && lastDown && lastDown.id === hitId && now - lastDown.t < 500 && Math.hypot(e.clientX - lastDown.x, e.clientY - lastDown.y) < 8 && !e.shiftKey) {
    lastDown = null; e.preventDefault();
    if (VI.byId(hitId)) VI.beginEdit(hitId); else VI.beginLabelEdit(hitId);
    return;
  }
  lastDown = hitId ? { id: hitId, t: now, x: e.clientX, y: e.clientY } : null;
  // forma de topo ganha a um conector que passa por baixo apenas se o clique for no seu interior
  const pick = conn && (!shp || VI.page().shapes.indexOf(shp) < 0 || !VI.pointInShape(shp, p.x, p.y, -3 / S.view.z) || VI.def(shp).container) ? conn : shp ? shp : conn;
  if (pick && pick === conn && conn) {
    if (e.shiftKey || e.ctrlKey) { S.sel.has(conn.id) ? S.sel.delete(conn.id) : S.sel.add(conn.id); VI.selectionChanged(); return; }
    if (!S.sel.has(conn.id)) S.sel = new Set([conn.id]);
    VI.selectionChanged();
    if (!conn.a.s && !conn.b.s) startMove(e, p, conn.id);
    return;
  }
  if (shp) {
    const grp = VI.groupOf(shp).map(s => s.id);
    if (e.shiftKey || e.ctrlKey) { const rm = S.sel.has(shp.id); grp.forEach(id => rm ? S.sel.delete(id) : S.sel.add(id)); VI.selectionChanged(); return; }
    const already = S.sel.has(shp.id);
    if (!already) S.sel = new Set(grp);
    VI.selectionChanged();
    startMove(e, p, already ? shp.id : null);
    return;
  }
  if (!e.shiftKey) S.sel.clear();
  S.drag = { kind: 'marquee', sx: e.clientX, sy: e.clientY, p0: p, prior: new Set(S.sel), rect: { x: p.x, y: p.y, w: 0, h: 0 } };
  VI.selectionChanged();
});

/* ---------- pointermove ---------- */
let lastHover = null, rulerRaf = 0;
window.addEventListener('pointermove', e => {
  const inCanvas = e.target === svg || svg.contains(e.target);
  const p = VI.screenToWorld(e.clientX, e.clientY);
  if (inCanvas || S.drag) { S.pointer = p; if (!rulerRaf) rulerRaf = requestAnimationFrame(() => { rulerRaf = 0; VI.emit('pointer', S.pointer); }); }
  const D = S.drag;
  if (!D) {
    if (!inCanvas) { if (S.hover) { S.hover = null; VI.renderOverlay(); } return; }
    if (S.sim?.on) svg.classList.toggle('sim-click', !!VI.simHit(p.x, p.y));
    let hv = S.hover;
    const tol = tolW();
    const keep = hv && VI.shapes().includes(hv) && (() => { const b = VI.bbox(hv), g = 30 / S.view.z; return p.x > b.x - g && p.x < b.x + b.w + g && p.y > b.y - g && p.y < b.y + b.h + g + (VI.def(hv).kind === 'icon' ? 22 : 0); })();
    const under = VI.shapeAt(p.x, p.y, tol);
    if (under) hv = under; else if (!keep) hv = null;
    if (e.target.closest?.('[data-h^="ac"],[data-h^="pt"]')) hv = S.hover;
    if (hv !== lastHover) { S.hover = hv; lastHover = hv; VI.renderOverlay(); }
    return;
  }
  if (!D.moved) { if (Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < TH) return; D.moved = true; if (D.commitOnMove) { if (D.kind === 'newconn') { /* compromisso no fim */ } else VI.commit(); } }
  const alt = e.altKey;
  switch (D.kind) {
    case 'pan': S.view.x = D.vx + e.clientX - D.sx; S.view.y = D.vy + e.clientY - D.sy; VI.requestView(false, true); return;
    case 'move': {
      const r = snapMove(D, p.x - D.p0.x, p.y - D.p0.y, alt);
      D.items.forEach(o => { o.s.x = VI.r2(o.x + r.dx); o.s.y = VI.r2(o.y + r.dy); });
      D.conns.forEach(o => { o.c.a = { ...o.a, x: o.a.x + r.dx, y: o.a.y + r.dy }; o.c.b = { ...o.b, x: o.b.x + r.dx, y: o.b.y + r.dy }; });
      D.mids.forEach(o => { o.c.mid = VI.r2(o.m + (o.axis === 'y' ? r.dy : r.dx)); });
      break;
    }
    case 'resize': doResize(D, p, e.shiftKey, alt); break;
    case 'rotate': {
      let a = D.r0 + (Math.atan2(p.y - D.c.y, p.x - D.c.x) - D.a0) * 180 / Math.PI;
      a = e.shiftKey ? Math.round(a / 15) * 15 : Math.round(a / ROT_SNAP) * ROT_SNAP;
      D.s.rot = ((a % 360) + 360) % 360; break;
    }
    case 'marquee': {
      const r = { x: Math.min(p.x, D.p0.x), y: Math.min(p.y, D.p0.y), w: Math.abs(p.x - D.p0.x), h: Math.abs(p.y - D.p0.y) }; D.rect = r;
      const inside = b => b.x >= r.x && b.y >= r.y && b.x + b.w <= r.x + r.w && b.y + b.h <= r.y + r.h;
      S.sel = new Set(D.prior);
      VI.shapes().forEach(s => { if (inside(VI.bbox(s))) VI.groupOf(s).forEach(g => S.sel.add(g.id)); });
      VI.conns().forEach(c => { const g = VI.connGeom(c); if (inside({ x: Math.min(g.A.x, g.B.x), y: Math.min(g.A.y, g.B.y), w: Math.abs(g.A.x - g.B.x), h: Math.abs(g.A.y - g.B.y) })) S.sel.add(c.id); });
      VI.requestOverlay(); VI.emit('selection'); return;
    }
    case 'newconn': {
      const t = findTarget(p, D.exclude); D.target = t; S.hover = t ? t.shape : null;
      D.conn.b = endFromTarget(t, p);
      VI.requestOverlay(); return;
    }
    case 'endpoint': {
      const other = D.c[D.end === 'a' ? 'b' : 'a'];
      const t = findTarget(p, new Set(other.s ? [other.s] : [])); D.target = t; S.hover = t ? t.shape : null;
      D.c[D.end] = endFromTarget(t, p); break;
    }
    case 'mid': D.c.mid = VI.r2(D.axis === 'y' ? p.y : p.x); break;
  }
  VI.requestRender(partOf(D));
});

/* formas e ligações afetadas por um arrasto (para redesenhar só essas) */
function partOf(D) {
  if (D._part) return D._part;
  let sids = [], cids = [];
  if (D.kind === 'move' || D.kind === 'resize') sids = D.items.map(o => o.s.id);
  else if (D.kind === 'rotate') sids = [D.s.id];
  else if (D.kind === 'mid' || D.kind === 'endpoint') return (D._part = { c: [D.c.id] });
  else return null;
  const ids = new Set(sids);
  VI.conns().forEach(c => { if ((c.a.s && ids.has(c.a.s)) || (c.b.s && ids.has(c.b.s))) cids.push(c.id); });
  (D.conns || []).forEach(o => cids.push(o.c.id));
  (D.mids || []).forEach(o => cids.push(o.c.id));
  return (D._part = D.kind === 'move' || D.kind === 'rotate' ? { m: sids, c: [...new Set(cids)] } : { s: sids, c: [...new Set(cids)] });
}

function doResize(D, p, shift, alt) {
  const hx = D.h.includes('e') ? 1 : D.h.includes('w') ? -1 : 0, hy = D.h.includes('s') ? 1 : D.h.includes('n') ? -1 : 0;
  const snap = v => (S.opts.snap && !alt) ? Math.round(v / GRID_SNAP) * GRID_SNAP : v;
  if (D.single) {
    const o = D.items[0], s = o.s, keep = shift || VI.def(s).aspect;
    const c0 = { x: o.x + o.w / 2, y: o.y + o.h / 2 };
    let pp = p;
    if (!o.rot) pp = { x: snap(p.x), y: snap(p.y) };
    const lp = VI.rotVec({ x: pp.x - c0.x, y: pp.y - c0.y }, -o.rot);
    let l = -o.w / 2, r = o.w / 2, t = -o.h / 2, b = o.h / 2;
    if (hx === 1) r = Math.max(l + 8, lp.x); if (hx === -1) l = Math.min(r - 8, lp.x);
    if (hy === 1) b = Math.max(t + 8, lp.y); if (hy === -1) t = Math.min(b - 8, lp.y);
    let nw = r - l, nh = b - t;
    if (keep) {
      const ratio = o.w / o.h;
      if (hx && hy) { if (nw / nh > ratio) nw = nh * ratio; else nh = nw / ratio; }
      else if (hx) nh = nw / ratio; else nw = nh * ratio;
      if (hx === -1) l = r - nw; else if (hx === 1) r = l + nw; else { l = -nw / 2; r = nw / 2; }
      if (hy === -1) t = b - nh; else if (hy === 1) b = t + nh; else { t = -nh / 2; b = nh / 2; }
    }
    const off = VI.rotVec({ x: (l + r) / 2, y: (t + b) / 2 }, o.rot);
    s.w = VI.r2(nw); s.h = VI.r2(nh); s.x = VI.r2(c0.x + off.x - nw / 2); s.y = VI.r2(c0.y + off.y - nh / 2);
    return;
  }
  const B = D.box; let l = B.x, r = B.x + B.w, t = B.y, b = B.y + B.h;
  if (hx === 1) r = Math.max(l + 10, snap(p.x)); if (hx === -1) l = Math.min(r - 10, snap(p.x));
  if (hy === 1) b = Math.max(t + 10, snap(p.y)); if (hy === -1) t = Math.min(b - 10, snap(p.y));
  let sx = (r - l) / B.w, sy = (b - t) / B.h;
  if (shift) { const k = hx && hy ? Math.min(sx, sy) : hx ? sx : sy; sx = sy = k; if (hx === -1) l = r - B.w * k; if (hy === -1) t = b - B.h * k; }
  D.items.forEach(o => { o.s.x = VI.r2(l + (o.x - B.x) * sx); o.s.y = VI.r2(t + (o.y - B.y) * sy); o.s.w = VI.r2(o.w * sx); o.s.h = VI.r2(o.h * sy); });
}

/* ---------- pointerup ---------- */
window.addEventListener('pointerup', e => {
  const D = S.drag; if (!D) return;
  S.drag = null; svg.classList.remove('panning');
  if (D.kind === 'pan') VI.flushView();
  if (D.kind === 'newconn') {
    const c = D.conn, list = VI.page().conns;
    if (D.moved) {
      const g = VI.connGeom(Object.assign({}, c));
      const len = Math.hypot(g.B.x - g.A.x, g.B.y - g.A.y);
      if (len > 6 || c.b.s) {
        // ligação entre formas organigrama: sem seta
        const bs = c.b.s ? VI.byId(c.b.s) : null;
        if (bs && D.from && isOrg(D.from) && isOrg(bs)) c.ae = 'none';
        if (!VI.isElec(D.from) && VI.isElec(bs)) Object.assign(c, VI.WIRE());
        VI.commit(); list.push(c); S.sel = new Set([c.id]); VI.changed();
      }
    } else if (D.fromArrow) VI.autoConnect(D.fromArrow.s, D.fromArrow.dir);
    S.hover = null; VI.requestRender(); VI.emit('selection');
    return;
  }
  if (D.kind === 'move' && !D.moved && D.clickId && !e.shiftKey) {
    const s = VI.byId(D.clickId);
    if (s && S.sel.size > 1) { S.sel = new Set(VI.groupOf(s).map(x => x.id)); }
    else if (s && S.sel.size === 1 && !s.locked && s.type !== 'image' && S.tool === 'pointer') { lastDown = null; VI.beginEdit(s.id); return; }
  }
  if (D.moved && D.kind !== 'pan' && D.kind !== 'marquee') VI.changed(false, partOf(D));
  VI.requestOverlay(); VI.emit('selection');
});

/* ---------- ligação automática ---------- */
VI.autoConnect = (s, dir) => {
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir];
  const c = VI.center(s), gap = isOrg(s) ? 40 : 60;
  // forma existente nessa direção?
  let best = null, bd = 900;
  for (const o of VI.shapes()) {
    if (o === s || VI.def(o).container || o.type === 'text' || o.type === 'title' || o.type === 'image') continue;
    const oc = VI.center(o), vx = oc.x - c.x, vy = oc.y - c.y, along = vx * D[0] + vy * D[1], across = Math.abs(vx * D[1] - vy * D[0]);
    const half = D[0] ? s.h / 2 : s.w / 2;
    if (along > 0 && across < half && along < bd) { bd = along; best = o; }
  }
  const already = best && VI.conns().some(k => (k.a.s === s.id && k.b.s === best.id) || (k.b.s === s.id && k.a.s === best.id));
  VI.commit();
  let target = best && !already ? best : null;
  if (!target) {
    const n = VI.copy(s); n.id = VI.uid('s'); delete n.group; n.data = {};
    n.text = (VI.def(s).text ? VI.def(s).text() : [{ r: [{ t: '' }] }]);
    n.x = s.x + D[0] * (s.w + gap); n.y = s.y + D[1] * (s.h + gap);
    if (dir === 2) { // em baixo: ao lado dos subordinados existentes
      const kids = VI.conns().filter(k => k.a.s === s.id && k.b.s).map(k => VI.byId(k.b.s)).filter(k => k && k.y > s.y + s.h);
      if (kids.length) { const r = kids.reduce((m, k) => k.x + k.w > m.x + m.w ? k : m); n.x = r.x + r.w + 24; n.y = r.y; }
    }
    VI.shapes().push(n); target = n;
  }
  const conn = VI.makeConn({ s: s.id, p: null }, { s: target.id, p: null }, { ae: isOrg(s) ? 'none' : 'triangle' });
  if (isOrg(s) && dir === 2) conn.mid = VI.r2(s.y + s.h + gap / 2);
  VI.conns().push(conn);
  S.sel = new Set([target.id]); S.hover = null;
  VI.changed();
};

/* ---------- duplo clique ---------- */
svg.addEventListener('dblclick', e => {
  if (S.editing) return;
  const p = VI.screenToWorld(e.clientX, e.clientY), tol = tolW();
  const shp = VI.shapeAt(p.x, p.y, tol), conn = VI.connAt(p.x, p.y, tol);
  if (conn && (!shp || !VI.pointInShape(shp, p.x, p.y, -3 / S.view.z))) return VI.beginLabelEdit(conn.id);
  if (shp) return VI.beginEdit(shp.id);
  if (S.tool === 'pointer') { // duplo clique no vazio: caixa de texto
    VI.commit();
    const t = VI.makeShape('text', p.x - 80, p.y - 15, 160, 30); t.text = [{ r: [{ t: '' }] }]; t.autoH = true;
    VI.shapes().push(t); VI.changed(); VI.beginEdit(t.id);
  }
});

/* ---------- roda ---------- */
work.addEventListener('wheel', e => {
  if (e.target.closest?.('#minimap')) return;
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) { const b = VI.canvasRect(); VI.zoomAt(S.view.z * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0022)), e.clientX - b.left, e.clientY - b.top, true); return; }
  const k = e.deltaMode ? 30 : 1;
  S.view.x -= (e.shiftKey ? e.deltaY : e.deltaX) * k; S.view.y -= (e.shiftKey ? 0 : e.deltaY) * k;
  VI.requestView(false, true);
}, { passive: false });

/* ---------- menu de contexto ---------- */
svg.addEventListener('contextmenu', e => {
  e.preventDefault();
  if (S.editing) VI.finishEdit(true);
  const p = VI.screenToWorld(e.clientX, e.clientY), tol = tolW();
  const conn = VI.connAt(p.x, p.y, tol), shp = VI.shapeAt(p.x, p.y, tol);
  const t = conn && (!shp || !VI.pointInShape(shp, p.x, p.y, -3 / S.view.z)) ? conn : shp;
  if (t && !S.sel.has(t.id)) { S.sel = new Set(t.type ? VI.groupOf(t).map(x => x.id) : [t.id]); VI.selectionChanged(); }
  if (!t) { S.sel.clear(); VI.selectionChanged(); }
  VI.showContextMenu(e.clientX, e.clientY, t ? (t.type ? 'shape' : 'conn') : 'page', p);
});

/* ---------- teclado ---------- */
const typing = () => { const a = document.activeElement; return a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable); };
document.addEventListener('keydown', e => {
  if (typing() || !$('modal').hidden || !$('backstage').hidden) {
    if (e.key === 'Escape') { if (!$('backstage').hidden) VI.cmd('closeBackstage'); else if (!$('modal').hidden) VI.cmd('closeModal'); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !S.editing) { e.preventDefault(); VI.cmd('save'); }
    return;
  }
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (e.code === 'Space' && !mod) { if (!space) { space = true; svg.classList.add('pan-ready'); } e.preventDefault(); return; }
  if (mod) {
    const map = { z: e.shiftKey ? 'redo' : 'undo', y: 'redo', c: 'copy', x: 'cut', d: 'duplicate', a: 'selectAll', s: e.shiftKey ? 'saveAs' : 'save', o: 'openFile', p: 'print', b: 'bold', i: 'italic', u: 'underline', g: e.shiftKey ? 'ungroup' : 'group', f: e.shiftKey ? 'front' : 'find', '1': 'tool:pointer', '2': 'tool:text', '3': 'tool:connector', '=': 'zoomIn', '+': 'zoomIn', '-': 'zoomOut', '0': 'zoomFit', l: 'lock', h: 'replaceDialog' };
    if (k === 'b' && e.shiftKey) { e.preventDefault(); return VI.cmd('back'); }
    if (k === 'w' && e.shiftKey) { e.preventDefault(); return VI.cmd('zoomFit'); }
    if (k === 'v') return; // tratado pelo evento paste
    const c = map[k];
    if (c) { e.preventDefault(); const [n, a] = c.split(':'); VI.cmd(n, a); }
    return;
  }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return VI.cmd('delete'); }
  if (e.key === 'Escape') { S.painter = null; VI.emit('painter'); VI.setTool('pointer'); VI.clearSelection(); return; }
  if (e.key === 'F2' || e.key === 'Enter') {
    const s = VI.selShapes(), c = VI.selConns();
    if (s.length === 1) { e.preventDefault(); VI.beginEdit(s[0].id); } else if (c.length === 1) { e.preventDefault(); VI.beginLabelEdit(c[0].id); }
    return;
  }
  if (e.key.startsWith('Arrow') && S.sel.size) {
    e.preventDefault();
    const st = e.shiftKey ? 1 : VI.UPM, dx = e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, dy = e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0;
    const ss = VI.selShapes().filter(s => !s.locked); if (!ss.length) return;
    VI.commit(); ss.forEach(s => { s.x += dx; s.y += dy; }); VI.changed(false, VI.partFor(ss.map(s => s.id), true)); return;
  }
  // começar a escrever numa forma selecionada
  if (e.key.length === 1 && !e.altKey) {
    const s = VI.selShapes();
    if (s.length === 1 && s[0].type !== 'image' && !s[0].locked) { e.preventDefault(); VI.beginEdit(s[0].id, e.key); }
  }
});
document.addEventListener('keyup', e => { if (e.code === 'Space') { space = false; svg.classList.remove('pan-ready'); } });
window.addEventListener('blur', () => { space = false; svg.classList.remove('pan-ready'); });

/* ---------- colar (sistema) ---------- */
document.addEventListener('paste', async e => {
  if (typing() || S.editing) return;
  const dt = e.clipboardData; if (!dt) return;
  const file = [...dt.files].find(f => f.type.startsWith('image/'));
  if (file) { e.preventDefault(); VI.insertImageFile(file); return; }
  const txt = dt.getData('text/plain');
  if (txt && txt.startsWith('VISIQ:')) { e.preventDefault(); try { S.clipboard = JSON.parse(txt.slice(6)); } catch { } VI.cmd('paste'); return; }
  if (S.clipboard) { e.preventDefault(); VI.cmd('paste'); return; }
  if (txt && txt.trim()) {
    e.preventDefault(); VI.commit();
    const c = VI.viewCenter(), t = VI.makeShape('text', c.x - 100, c.y - 20, 200, 40); VI.setPlainText(t, txt.trim()); t.h = Math.max(30, Math.ceil(VI.textNeededHeight(t)));
    VI.shapes().push(t); S.sel = new Set([t.id]); VI.changed();
  }
});

/* ---------- largar ficheiros ---------- */
work.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); work.classList.add('dropping'); } });
work.addEventListener('dragleave', () => work.classList.remove('dropping'));
work.addEventListener('drop', e => {
  work.classList.remove('dropping');
  const f = e.dataTransfer?.files?.[0]; if (!f) return; e.preventDefault();
  if (/^image\//.test(f.type)) { const p = VI.screenToWorld(e.clientX, e.clientY); VI.insertImageFile(f, p); } else VI.importFile(f);
});

VI.viewCenter = () => VI.screenToWorld(work.getBoundingClientRect().left + work.clientWidth / 2, work.getBoundingClientRect().top + work.clientHeight / 2);
VI.setTool = t => { S.tool = t; svg.dataset.tool = t; VI.emit('tool', t); VI.renderOverlay(); };
new ResizeObserver(() => { VI.invalidateRect(); VI.applyView(); VI.positionMiniView?.(); }).observe(work);
})();
