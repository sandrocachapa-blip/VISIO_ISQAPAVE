/* Geometria: rotação, pontos de ligação, encaminhamento de conectores, hit-test */
'use strict';
(() => {
const rad = d => d * Math.PI / 180;
VI.center = s => ({ x: s.x + s.w / 2, y: s.y + s.h / 2 });
/* ponto local (relativo ao canto) → mundo, com rotação */
VI.toWorld = (s, lx, ly) => {
  if (s.flipH) lx = s.w - lx;
  if (s.flipV) ly = s.h - ly;
  const c = VI.center(s), a = rad(s.rot || 0), dx = lx - s.w / 2, dy = ly - s.h / 2;
  return { x: c.x + dx * Math.cos(a) - dy * Math.sin(a), y: c.y + dx * Math.sin(a) + dy * Math.cos(a) };
};
VI.toLocal = (s, x, y) => {
  const c = VI.center(s), a = -rad(s.rot || 0), dx = x - c.x, dy = y - c.y;
  let lx = dx * Math.cos(a) - dy * Math.sin(a) + s.w / 2, ly = dx * Math.sin(a) + dy * Math.cos(a) + s.h / 2;
  if (s.flipH) lx = s.w - lx;
  if (s.flipV) ly = s.h - ly;
  return { x: lx, y: ly };
};
VI.rotVec = (v, deg) => { const a = rad(deg); return { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) }; };
/* caixa envolvente no mundo */
VI.bbox = s => {
  if (!s.rot) return { x: s.x, y: s.y, w: s.w, h: s.h };
  const pts = [[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]].map(([a, b]) => VI.toWorld(s, a, b));
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};
VI.unionBox = list => {
  if (!list.length) return null;
  const bs = list.map(o => o.pts ? o : VI.bbox(o));
  const x = Math.min(...bs.map(b => b.x)), y = Math.min(...bs.map(b => b.y));
  return { x, y, w: Math.max(...bs.map(b => b.x + b.w)) - x, h: Math.max(...bs.map(b => b.y + b.h)) - y };
};

/* pontos de ligação da forma: [px,py] relativos */
VI.portsOf = s => VI.def(s).ports || [[.5, 0], [1, .5], [.5, 1], [0, .5]];
/* direção para fora a partir de um ponto relativo */
const sideDir = (px, py) => {
  const d = [[px, -1, 0], [1 - px, 1, 0], [py, 0, -1], [1 - py, 0, 1]].sort((a, b) => a[0] - b[0])[0];
  return { x: d[1], y: d[2] };
};
VI.portWorld = (s, p) => {
  let ly = p[1] * s.h;
  // formas de ícone: a ligação de baixo começa por baixo do rótulo
  if (p[1] === 1 && VI.def(s).kind === 'icon' && VI.hasText(s)) ly += VI.layoutText(s).total + 4;
  const pt = VI.toWorld(s, p[0] * s.w, ly);
  const dd = [[p[0] * s.w, -1, 0], [(1 - p[0]) * s.w, 1, 0], [p[1] * s.h, 0, -1], [(1 - p[1]) * s.h, 0, 1]].sort((a, b) => a[0] - b[0])[0];
  let dir = { x: dd[1], y: dd[2] };
  if (s.flipH) dir.x = -dir.x;
  if (s.flipV) dir.y = -dir.y;
  dir = VI.rotVec(dir, s.rot || 0);
  if ((p[0] === .5 && p[1] === .5) || VI.def(s).autoDir) return { x: pt.x, y: pt.y, dir: null };
  return { x: pt.x, y: pt.y, dir: { x: Math.round(dir.x * 1000) / 1000, y: Math.round(dir.y * 1000) / 1000 } };
};

/* interseção da reta centro→alvo com o contorno */
function boundaryPoint(s, tx, ty) {
  const d = VI.def(s), loc = VI.toLocal(s, tx, ty), cx = s.w / 2, cy = s.h / 2;
  let dx = loc.x - cx, dy = loc.y - cy; if (!dx && !dy) dy = 1;
  let t;
  if (d.outline === 'ellipse') t = 1 / Math.sqrt((dx * dx) / (cx * cx) + (dy * dy) / (cy * cy));
  else if (d.outline === 'poly') {
    t = Infinity; const pts = d.poly.map(p => [p[0] * s.w - cx, p[1] * s.h - cy]);
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      const ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
      const tt = (x1 * ey - y1 * ex) / den, u = (x1 * dy - y1 * dx) / den;
      if (tt > 0 && u >= -1e-6 && u <= 1 + 1e-6) t = Math.min(t, tt);
    }
    if (!isFinite(t)) t = 1;
  } else t = Math.min(Math.abs(cx / (dx || 1e-9)), Math.abs(cy / (dy || 1e-9)));
  const lx = cx + dx * t, ly = cy + dy * t;
  return VI.toWorld(s, lx, ly);
}

/* extremidade resolvida: {x,y,dir} */
VI.endPoint = (c, which, otherRef) => {
  const e = c[which], s = e.s ? VI.byId(e.s) : null;
  if (!s) return { x: e.x ?? 0, y: e.y ?? 0, dir: null, free: true };
  if (e.p) return VI.portWorld(s, e.p);
  // ligação dinâmica
  const cs = VI.center(s), o = otherRef || cs;
  const route = c.route || VI.page().connStyle || 'orth';
  if (route === 'straight') {
    const b = boundaryPoint(s, o.x, o.y); return { x: b.x, y: b.y, dir: null };
  }
  const dx = o.x - cs.x, dy = o.y - cs.y;
  let p;
  if (Math.abs(dy) > Math.abs(dx) * .45) p = dy > 0 ? [.5, 1] : [.5, 0];
  else p = dx > 0 ? [1, .5] : [0, .5];
  if (s.rot) { // escolhe o porto rodado mais alinhado
    let best = null, bd = -Infinity;
    for (const q of [[.5, 0], [1, .5], [.5, 1], [0, .5]]) { const w = VI.portWorld(s, q), sc = w.dir.x * dx + w.dir.y * dy; if (sc > bd) { bd = sc; best = w; } }
    return best;
  }
  return VI.portWorld(s, p);
};
const refOf = (c, which) => {
  const e = c[which], s = e.s ? VI.byId(e.s) : null;
  if (!s) return { x: e.x ?? 0, y: e.y ?? 0 };
  if (e.p) return VI.portWorld(s, e.p);
  return VI.center(s);
};

VI.midAxis = kind => ['V', 'VL', 'H5'].includes(kind) ? 'y' : 'x';
/* encaminhamento ortogonal */
function orth(p, ds, q, de, mid) {
  const G = 18;
  const V = d => d && Math.abs(d.y) > .5, H = d => d && Math.abs(d.x) > .5;
  if (!ds) ds = Math.abs(q.x - p.x) > Math.abs(q.y - p.y) ? { x: Math.sign(q.x - p.x) || 1, y: 0 } : { x: 0, y: Math.sign(q.y - p.y) || 1 };
  if (!de) de = V(ds) ? { x: 0, y: -Math.sign(q.y - p.y) || -1 } : { x: -Math.sign(q.x - p.x) || -1, y: 0 };
  let pts;
  if (V(ds) && V(de)) {
    let y;
    const facing = ds.y * (q.y - p.y) > 0 && de.y * (p.y - q.y) > 0;
    if (!facing && ds.y !== de.y) { const y1 = p.y + ds.y * G, y2 = q.y + de.y * G, x = mid ?? (Math.abs(p.x - q.x) < 1 ? p.x + 40 : (p.x + q.x) / 2); return { pts: [p, { x: p.x, y: y1 }, { x, y: y1 }, { x, y: y2 }, { x: q.x, y: y2 }, q], kind: 'V5', mid: x }; }
    y = mid != null ? mid : facing ? (p.y + q.y) / 2 : ds.y > 0 ? Math.max(p.y, q.y) + G : Math.min(p.y, q.y) - G;
    pts = [p, { x: p.x, y }, { x: q.x, y }, q];
    return { pts, kind: 'V', mid: y };
  }
  if (H(ds) && H(de)) {
    let x;
    const facing = ds.x * (q.x - p.x) > 0 && de.x * (p.x - q.x) > 0;
    if (!facing && ds.x !== de.x) { const x1 = p.x + ds.x * G, x2 = q.x + de.x * G, y = mid ?? (Math.abs(p.y - q.y) < 1 ? p.y + 40 : (p.y + q.y) / 2); return { pts: [p, { x: x1, y: p.y }, { x: x1, y }, { x: x2, y }, { x: x2, y: q.y }, q], kind: 'H5', mid: y }; }
    x = mid != null ? mid : facing ? (p.x + q.x) / 2 : ds.x > 0 ? Math.max(p.x, q.x) + G : Math.min(p.x, q.x) - G;
    pts = [p, { x, y: p.y }, { x, y: q.y }, q];
    return { pts, kind: 'H', mid: x };
  }
  if (V(ds) && H(de)) {
    if ((q.y - p.y) * ds.y >= 0 && (p.x - q.x) * de.x >= 0) return { pts: [p, { x: p.x, y: q.y }, q], kind: 'L' };
    const y1 = mid ?? p.y + ds.y * G, x2 = q.x + de.x * G;
    return { pts: [p, { x: p.x, y: y1 }, { x: x2, y: y1 }, { x: x2, y: q.y }, q], kind: 'VL', mid: y1 };
  }
  // H → V
  if ((q.x - p.x) * ds.x >= 0 && (p.y - q.y) * de.y >= 0) return { pts: [p, { x: q.x, y: p.y }, q], kind: 'L' };
  const x1 = mid ?? p.x + ds.x * G, y2 = q.y + de.y * G;
  return { pts: [p, { x: x1, y: p.y }, { x: x1, y: y2 }, { x: q.x, y: y2 }, q], kind: 'HL', mid: x1 };
}
const clean = pts => {
  const out = [];
  for (const p of pts) {
    const r = { x: VI.r2(p.x), y: VI.r2(p.y) };
    const l = out.at(-1); if (l && Math.abs(l.x - r.x) < .01 && Math.abs(l.y - r.y) < .01) continue;
    out.push(r);
  }
  // remove pontos colineares
  for (let i = out.length - 2; i > 0; i--) {
    const a = out[i - 1], b = out[i], c = out[i + 1];
    if (Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) < .01) out.splice(i, 1);
  }
  return out;
};

/* geometria completa do conector */
VI.connGeom = c => {
  const ra = refOf(c, 'a'), rb = refOf(c, 'b');
  const A = VI.endPoint(c, 'a', rb), B = VI.endPoint(c, 'b', ra);
  const route = c.route || VI.page().connStyle || 'orth';
  let pts, d, kind = 'S', mid = null, ctrl = null;
  if (route === 'orth') {
    const r = orth(A, A.dir, B, B.dir, c.mid ?? null);
    pts = clean(r.pts); kind = r.kind; mid = r.mid ?? null;
    if (pts.length < 2) pts = [A, B];
  } else if (route === 'curve') {
    const L = Math.max(30, Math.hypot(B.x - A.x, B.y - A.y) * .4);
    const da = A.dir || { x: Math.sign(B.x - A.x), y: 0 }, db = B.dir || { x: Math.sign(A.x - B.x), y: 0 };
    ctrl = [{ x: A.x + da.x * L, y: A.y + da.y * L }, { x: B.x + db.x * L, y: B.y + db.y * L }];
    pts = [A, ctrl[0], ctrl[1], B]; kind = 'C';
  } else pts = [A, B];
  return { pts, kind, mid, A, B, curve: route === 'curve' };
};

/* comprimento e ponto a meio de uma polilinha */
VI.polyPoint = (pts, t = .5) => {
  const segs = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segs.push(l); total += l; }
  let target = total * t;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) { const k = segs[i] ? target / segs[i] : 0; return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y: pts[i].y + (pts[i + 1].y - pts[i].y) * k, i }; }
    target -= segs[i];
  }
  return pts[0];
};
VI.bezierPoint = (p, t) => {
  const u = 1 - t;
  return { x: u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x, y: u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y };
};

/* hit-test */
VI.pointInShape = (s, x, y, tol = 0) => {
  const l = VI.toLocal(s, x, y);
  return l.x >= -tol && l.y >= -tol && l.x <= s.w + tol && l.y <= s.h + tol;
};
VI.shapeAt = (x, y, tol = 0, exclude) => {
  const list = VI.shapes();
  // primeiro formas não-contentor (de cima para baixo), depois contentores
  for (const pass of [false, true]) for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i]; if (exclude && exclude.has(s.id)) continue;
    const cont = !!VI.def(s).container; if (cont !== pass) continue;
    if (cont) { // contentor: só o rebordo e o cabeçalho
      const l = VI.toLocal(s, x, y), b = 8 + tol;
      if (l.x < -tol || l.y < -tol || l.x > s.w + tol || l.y > s.h + tol) continue;
      const tb = VI.textBox(s);
      if (l.x < b || l.y < b || l.x > s.w - b || l.y > s.h - b || (l.x >= tb.x && l.x <= tb.x + tb.w && l.y >= tb.y && l.y <= tb.y + tb.h)) return s;
      continue;
    }
    if (VI.pointInShape(s, x, y, tol)) return s;
    const kd = VI.def(s).kind;
    if ((kd === 'icon' || kd === 'symbol') && VI.hasText(s)) { const l = VI.toLocal(s, x, y), tb = VI.textBox(s); if (l.x > tb.x && l.x < tb.x + tb.w && l.y > tb.y && l.y < tb.y + tb.h) return s; }
  }
  return null;
};
const segDist = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = VI.clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
VI.segDist = segDist;
VI.connAt = (x, y, tol) => {
  const list = VI.conns(), p = { x, y };
  for (let i = list.length - 1; i >= 0; i--) {
    const g = VI.connGeom(list[i]);
    let pts = g.pts;
    if (g.curve) pts = [...Array(21)].map((_, k) => VI.bezierPoint(g.pts, k / 20));
    for (let k = 1; k < pts.length; k++) if (segDist(p, pts[k - 1], pts[k]) <= tol) return list[i];
    if (list[i].label) { const m = g.curve ? VI.bezierPoint(g.pts, list[i].lp ?? .5) : VI.polyPoint(g.pts, list[i].lp ?? .5); if (Math.hypot(m.x - x, m.y - y) < tol + 14) return list[i]; }
  }
  return null;
};
/* porto mais próximo */
VI.nearestPort = (s, x, y, maxD) => {
  let best = null, bd = maxD;
  VI.portsOf(s).forEach((p, i) => { const w = VI.portWorld(s, p), d = Math.hypot(w.x - x, w.y - y); if (d < bd) { bd = d; best = { p, i, ...w }; } });
  return best;
};
})();
