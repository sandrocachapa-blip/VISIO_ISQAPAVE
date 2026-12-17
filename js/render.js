/* Renderização SVG */
'use strict';
(() => {
const S = VI.state;
let raf = 0, full = false, ovl = false;
const pS = new Set(), pM = new Set(), pC = new Set();
const frame = () => {
  raf = 0; const f = full, s = [...pS], m = [...pM].filter(i => !pS.has(i)), c = [...pC], o = ovl;
  full = ovl = false; pS.clear(); pM.clear(); pC.clear();
  if (f) VI.renderAll(); else if (s.length || m.length || c.length) VI.renderPartial(s, c, m); else if (o) VI.renderOverlay();
};
/* part = { s: [formas a redesenhar], m: [formas só movidas], c: [ligações] } → só toca nessas; sem part → tudo */
VI.requestRender = part => {
  if (part) { part.s?.forEach(i => pS.add(i)); part.m?.forEach(i => pM.add(i)); part.c?.forEach(i => pC.add(i)); } else full = true;
  if (!raf) raf = requestAnimationFrame(frame);
};
/* só a sobreposição (seleção, pegas, guias) — a cena não é redesenhada */
VI.requestOverlay = () => { ovl = true; if (!raf) raf = requestAnimationFrame(frame); };
/* formas + ligações que lhes tocam */
VI.partFor = (ids, move) => {
  const set = new Set(ids), c = [];
  VI.conns().forEach(k => { if ((k.a.s && set.has(k.a.s)) || (k.b.s && set.has(k.b.s))) c.push(k.id); });
  return move ? { m: [...set], c } : { s: [...set], c };
};

const DASH = (dash, sw) => {
  const k = Math.max(1, sw || 1);
  return dash === 'dash' ? `stroke-dasharray="${VI.r2(5 * k)} ${VI.r2(3.5 * k)}"` : dash === 'dot' ? `stroke-dasharray="${VI.r2(k)} ${VI.r2(2.5 * k)}"` : dash === 'dashdot' ? `stroke-dasharray="${VI.r2(7 * k)} ${VI.r2(3 * k)} ${VI.r2(1.5 * k)} ${VI.r2(3 * k)}"` : '';
};
VI.dashAttr = DASH;

/* ---------- Formas ---------- */
VI.shapeTransform = s => `translate(${VI.r2(s.x)} ${VI.r2(s.y)})${s.rot ? ` rotate(${VI.r2(s.rot)} ${VI.r2(s.w / 2)} ${VI.r2(s.h / 2)})` : ''}`;
VI.shapeSVG = (s, o = {}) => {
  const d = VI.def(s), pre = o.idp || '';
  let defs = '', fill = s.fill || 'none';
  if (s.grad && s.grad !== 'none' && fill !== 'none' && !o.mini) {
    const id = pre + 'g_' + s.id, f2 = s.fill2 || VI.theme().fill2;
    const gs = Array.isArray(s.gs) ? s.gs : [0, 1];
    defs = s.grad === 'h'
      ? `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="${VI.clamp(gs[0], 0, 1)}" stop-color="${fill}"/><stop offset="${VI.clamp(gs[1], 0, 1)}" stop-color="${f2}"/></linearGradient>`
      : s.grad === 'radial'
      ? `<radialGradient id="${id}" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="${fill}"/><stop offset=".55" stop-color="${VI.mixHex(fill, f2, .7)}"/><stop offset="1" stop-color="${f2}"/></radialGradient>`
      : `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fill}"/><stop offset="1" stop-color="${f2}"/></linearGradient>`;
    fill = `url(#${id})`;
  }
  const stroke = s.sw > 0 && s.stroke && s.stroke !== 'none' ? s.stroke : 'none';
  const dash = DASH(s.dash, s.sw);
  const A = {
    s, fill, stroke,
    st: `fill="${fill}" stroke="${stroke}" stroke-width="${s.sw || 0}" ${dash} stroke-linejoin="round"`,
    so: `fill="none" stroke="${stroke}" stroke-width="${s.sw || 0}" ${dash} stroke-linejoin="round" stroke-linecap="round"`,
  };
  let geom = d.draw(s.w, s.h, A);
  if (s.dash === 'double' && stroke !== 'none' && s.sw > 0 && geom) {
    const w = s.sw, inner = fill !== 'none' && !fill.startsWith('url(') ? fill : '#ffffff';
    const A1 = { ...A, st: `fill="${fill}" stroke="${stroke}" stroke-width="${VI.r2(w * 3)}" stroke-linejoin="round"`, so: `fill="none" stroke="${stroke}" stroke-width="${VI.r2(w * 3)}" stroke-linejoin="round"` };
    const A2 = { ...A, fill: 'none', stroke: inner, st: `fill="none" stroke="${inner}" stroke-width="${VI.r2(w)}" stroke-linejoin="round"`, so: `fill="none" stroke="${inner}" stroke-width="${VI.r2(w)}" stroke-linejoin="round"` };
    geom = d.draw(s.w, s.h, A1) + d.draw(s.w, s.h, A2);
  }
  if (s.flipH || s.flipV) geom = `<g transform="translate(${s.flipH ? s.w : 0} ${s.flipV ? s.h : 0}) scale(${s.flipH ? -1 : 1} ${s.flipV ? -1 : 1})">${geom}</g>`;
  if (s.shadow && geom && !o.mini) geom = `<g filter="url(#${o.exp ? pre : ''}shShadow)">${geom}</g>`;
  const hidden = S.editing && S.editing.id === s.id && !o.exp;
  const txt = hidden || o.mini ? '' : VI.textSVG(s);
  const tr = VI.shapeTransform(s);
  return `<g ${o.exp ? '' : `data-s="${s.id}" `}transform="${tr}"${s.opacity < 1 ? ` opacity="${s.opacity}"` : ''}>${defs ? `<defs>${defs}</defs>` : ''}${geom}${txt}</g>`;
};

/* ---------- Pontas de seta ---------- */
const arrowHead = (tip, from, type, sw, color, size = 1) => {
  if (!type || type === 'none') return { svg: '', back: 0 };
  const L = (7 + sw * 2.4) * size, W = L * .42;
  const dx = tip.x - from.x, dy = tip.y - from.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const P = (a, b) => `${VI.r2(tip.x - ux * a + nx * b)} ${VI.r2(tip.y - uy * a + ny * b)}`;
  const f = `fill="${color}" stroke="${color}" stroke-width="${VI.r2(sw * .6)}" stroke-linejoin="round"`;
  switch (type) {
    case 'triangle': return { svg: `<path d="M${P(0, 0)}L${P(L, W)}L${P(L, -W)}Z" ${f}/>`, back: L * .85 };
    case 'stealth': return { svg: `<path d="M${P(0, 0)}L${P(L, W)}L${P(L * .7, 0)}L${P(L, -W)}Z" ${f}/>`, back: L * .65 };
    case 'open': return { svg: `<path d="M${P(L, W)}L${P(0, 0)}L${P(L, -W)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`, back: 0 };
    case 'circle': { const r = L * .32, c = { x: tip.x - ux * r, y: tip.y - uy * r }; return { svg: `<circle cx="${VI.r2(c.x)}" cy="${VI.r2(c.y)}" r="${VI.r2(r)}" ${f}/>`, back: r * 2 }; }
    case 'circleOpen': { const r = L * .32, c = { x: tip.x - ux * r, y: tip.y - uy * r }; return { svg: `<circle cx="${VI.r2(c.x)}" cy="${VI.r2(c.y)}" r="${VI.r2(r)}" fill="#fff" stroke="${color}" stroke-width="${sw}"/>`, back: r * 2 }; }
    case 'diamond': return { svg: `<path d="M${P(0, 0)}L${P(L * .55, W)}L${P(L * 1.1, 0)}L${P(L * .55, -W)}Z" ${f}/>`, back: L * 1.05 };
    case 'bar': return { svg: `<path d="M${P(sw, W)}L${P(sw, -W)}" stroke="${color}" stroke-width="${sw * 1.4}"/>`, back: 0 };
  }
  return { svg: '', back: 0 };
};
const shorten = (pt, from, d) => { const dx = from.x - pt.x, dy = from.y - pt.y, l = Math.hypot(dx, dy); if (!l || !d) return pt; const k = Math.min(d, l * .9) / l; return { x: pt.x + dx * k, y: pt.y + dy * k }; };
const roundedPath = (pts, r) => {
  if (!r || pts.length < 3) return 'M' + pts.map(p => `${VI.r2(p.x)} ${VI.r2(p.y)}`).join('L');
  let d = `M${VI.r2(pts[0].x)} ${VI.r2(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const r1 = Math.min(r, Math.hypot(b.x - a.x, b.y - a.y) / 2, Math.hypot(c.x - b.x, c.y - b.y) / 2);
    const p1 = shorten(b, a, r1), p2 = shorten(b, c, r1);
    d += `L${VI.r2(p1.x)} ${VI.r2(p1.y)}Q${VI.r2(b.x)} ${VI.r2(b.y)} ${VI.r2(p2.x)} ${VI.r2(p2.y)}`;
  }
  const l = pts.at(-1); return d + `L${VI.r2(l.x)} ${VI.r2(l.y)}`;
};

/* ---------- Conectores ---------- */
VI.connSVG = (c, o = {}) => {
  const g = VI.connGeom(c), color = c.stroke || '#444', sw = c.sw ?? 1.4, sz = c.asz || 1;
  let pts = g.pts.map(p => ({ x: p.x, y: p.y }));
  const n = pts.length;
  const fromEnd = g.curve ? pts[2] : pts[n - 2], fromStart = g.curve ? pts[1] : pts[1];
  const ea = arrowHead(pts[n - 1], fromEnd, c.ae, sw, color, sz), sa = arrowHead(pts[0], fromStart, c.as, sw, color, sz);
  pts[n - 1] = shorten(pts[n - 1], fromEnd, ea.back);
  pts[0] = shorten(pts[0], fromStart, sa.back);
  const d = g.curve ? `M${VI.r2(pts[0].x)} ${VI.r2(pts[0].y)}C${pts.slice(1).map(p => `${VI.r2(p.x)} ${VI.r2(p.y)}`).join(' ')}` : roundedPath(pts, c.round ? 8 : 0);
  let label = '';
  if (c.label) {
    const m = g.curve ? VI.bezierPoint(g.pts, c.lp ?? .5) : VI.polyPoint(g.pts, c.lp ?? .5), fs = c.fs || VI.fromPt(8), lines = String(c.label).split('\n');
    const y0 = m.y - (lines.length - 1) * fs * .6 + fs * .35;
    const hidden = S.editing && S.editing.conn === c.id && !o.exp;
    if (!hidden) label = `<text x="${VI.r2(m.x)}" y="${VI.r2(y0)}" text-anchor="middle" font-family="${VI.fontStack(c.font || 'Segoe UI').replace(/"/g, '')}" font-size="${VI.r2(fs)}" fill="${c.fc || '#222'}" stroke="${o.bg || VI.page().bg || '#fff'}" stroke-width="${VI.r2(fs * .35)}" stroke-linejoin="round" paint-order="stroke">${lines.map((l, i) => `<tspan x="${VI.r2(m.x)}" dy="${i ? VI.r2(fs * 1.2) : 0}">${VI.esc(l)}</tspan>`).join('')}</text>`;
  }
  return `<g ${o.exp ? '' : `data-c="${c.id}"`}${c.opacity < 1 ? ` opacity="${c.opacity}"` : ''}><path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" ${DASH(c.dash, sw)} stroke-linejoin="round" stroke-linecap="${c.dash === 'dot' ? 'round' : 'butt'}"/>${sa.svg}${ea.svg}${label}</g>`;
};

/* ---------- Cena ---------- */
VI.withPage = (doc, pg, fn) => {
  const pd = S.doc, pi = S.pageIndex;
  S.doc = doc; S.pageIndex = Math.max(0, doc.pages.indexOf(pg));
  try { return fn(); } finally { S.doc = pd; S.pageIndex = pi; }
};
VI.sceneSVG = (pg, o = {}) => VI.withPage(o.doc || S.doc, pg, () => {
  const sh = pg.shapes, conts = sh.filter(s => VI.def(s).container), rest = sh.filter(s => !VI.def(s).container);
  return conts.map(s => VI.shapeSVG(s, o)).join('') + rest.map(s => VI.shapeSVG(s, o)).join('') + pg.conns.map(c => VI.connSVG(c, { ...o, bg: pg.bg })).join('');
});

const SVGNS = 'http://www.w3.org/2000/svg';
const toEl = html => { const g = document.createElementNS(SVGNS, 'g'); g.innerHTML = html; return g.firstElementChild; };
VI.renderPartial = (sids, cids, mids = []) => {
  if (!S.doc) return;
  const layer = $('sceneLayer'), pg = VI.page();
  for (const id of mids) {   // só mudou de sítio: basta atualizar a transformação
    const s = VI.byId(id), el = layer.querySelector(`[data-s="${id}"]`);
    if (!s || !el) return VI.renderAll();
    el.setAttribute('transform', VI.shapeTransform(s));
  }
  for (const id of sids) {
    const s = VI.byId(id), el = layer.querySelector(`[data-s="${id}"]`);
    if (!s || !el) return VI.renderAll();
    el.replaceWith(toEl(VI.shapeSVG(s)));
  }
  for (const id of cids) {
    const c = pg.conns.find(x => x.id === id), el = layer.querySelector(`[data-c="${id}"]`);
    if (!c || !el) return VI.renderAll();
    el.replaceWith(toEl(VI.connSVG(c, { bg: pg.bg })));
  }
  VI.renderOverlay();
  if (S.opts.rulers) VI.drawRulers();
  VI.emit('render', true);
};
VI.renderAll = () => {
  if (!S.doc) return;
  const pg = VI.page();
  $('sceneLayer').innerHTML = VI.sceneSVG(pg);
  VI.renderOverlay();
  VI.applyView();
  VI.emit('render');
};

/* ---------- Sobreposição (seleção, pegas, guias) ---------- */
VI.renderOverlay = () => {
  const z = S.view.z, k = 1 / z, hs = 7 * k, out = [];
  const sel = VI.selShapes(), selC = VI.selConns(), D = S.drag;
  const handle = (x, y, h, cls = '', shape = 'rect') => shape === 'circle'
    ? `<circle data-h="${h}" class="hd ${cls}" cx="${VI.r2(x)}" cy="${VI.r2(y)}" r="${VI.r2(hs * .62)}" stroke-width="${k}"/>`
    : `<rect data-h="${h}" class="hd ${cls}" x="${VI.r2(x - hs / 2)}" y="${VI.r2(y - hs / 2)}" width="${VI.r2(hs)}" height="${VI.r2(hs)}" stroke-width="${k}"/>`;
  const HANDLES = [['nw', 0, 0], ['n', .5, 0], ['ne', 1, 0], ['e', 1, .5], ['se', 1, 1], ['s', .5, 1], ['sw', 0, 1], ['w', 0, .5]];
  const hideHandles = D && ['move', 'resize', 'rotate'].includes(D.kind) && D.moved;

  // pontos de ligação
  const portMarks = s => VI.portsOf(s).map(p => { const w = VI.portWorld(s, p), a = 3.2 * k; return `<path d="M${w.x - a} ${w.y - a}L${w.x + a} ${w.y + a}M${w.x - a} ${w.y + a}L${w.x + a} ${w.y - a}" class="port" stroke-width="${1.3 * k}"/>`; }).join('');
  if (S.opts.ports) VI.shapes().forEach(s => { if (VI.def(s).ports && s.type !== 'text' && s.type !== 'title') out.push(portMarks(s)); });
  else if ((S.tool === 'connector' || D && ['newconn', 'endpoint'].includes(D.kind)) && S.hover) out.push(portMarks(S.hover));

  if (sel.length === 1 && !S.editing) {
    const s = sel[0];
    const tr = `translate(${s.x} ${s.y}) rotate(${s.rot || 0} ${s.w / 2} ${s.h / 2})`;
    let g = `<rect x="0" y="0" width="${s.w}" height="${s.h}" class="selbox" stroke-width="${k}" stroke-dasharray="${4 * k} ${3 * k}"/>`;
    if (!hideHandles) {
      if (s.locked) g += HANDLES.map(([, a, b]) => `<rect x="${a * s.w - hs / 2}" y="${b * s.h - hs / 2}" width="${hs}" height="${hs}" class="hd locked" stroke-width="${k}"/>`).join('');
      else {
        g += `<path d="M${s.w / 2} 0V${-20 * k}" class="selbox" stroke-width="${k}"/>` + handle(s.w / 2, -20 * k, 'rot', 'rot', 'circle');
        g += HANDLES.filter(([h]) => !VI.def(s).aspect || h.length === 2).map(([h, a, b]) => handle(a * s.w, b * s.h, 'rs:' + h)).join('');
      }
    }
    out.push(`<g transform="${tr}">${g}</g>`);
  } else if (sel.length > 1) {
    sel.forEach(s => out.push(`<g transform="translate(${s.x} ${s.y}) rotate(${s.rot || 0} ${s.w / 2} ${s.h / 2})"><rect width="${s.w}" height="${s.h}" class="selbox thin" stroke-width="${k}"/></g>`));
    const b = VI.unionBox(sel);
    out.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" class="selbox" stroke-width="${k}" stroke-dasharray="${4 * k} ${3 * k}"/>`);
    if (!hideHandles && !sel.some(s => s.locked)) out.push(HANDLES.map(([h, a, b2]) => handle(b.x + a * b.w, b.y + b2 * b.h, 'rs:' + h)).join(''));
  }
  // conectores selecionados
  for (const c of selC) {
    const g = VI.connGeom(c);
    const line = g.curve ? `M${g.pts[0].x} ${g.pts[0].y}C${g.pts.slice(1).map(p => `${p.x} ${p.y}`).join(' ')}` : 'M' + g.pts.map(p => `${p.x} ${p.y}`).join('L');
    out.push(`<path d="${line}" class="selconn" stroke-width="${3 * k}"/>`);
    if (selC.length === 1 && !hideHandles) {
      out.push(handle(g.A.x, g.A.y, 'ep:a', c.a.s ? 'glued' : '', 'rect'), handle(g.B.x, g.B.y, 'ep:b', c.b.s ? 'glued' : '', 'rect'));
      if (g.mid != null && ['V', 'H', 'VL', 'HL', 'V5', 'H5'].includes(g.kind) && g.pts.length >= 4) {
        const i = g.kind.endsWith('5') ? 2 : 1, p1 = g.pts[i], p2 = g.pts[i + 1];
        if (p1 && p2) out.push(`<rect data-h="mid" class="hd mid" x="${(p1.x + p2.x) / 2 - hs / 2}" y="${(p1.y + p2.y) / 2 - hs / 2}" width="${hs}" height="${hs}" transform="rotate(45 ${(p1.x + p2.x) / 2} ${(p1.y + p2.y) / 2})" stroke-width="${k}"/>`);
      }
    }
  }
  // setas de ligação automática
  const hv = S.hover;
  if (hv && !D && S.tool === 'pointer' && !S.editing && VI.def(hv).kind === 'symbol' && !hv.locked) {
    // terminais dos símbolos elétricos: arrastar para desenhar um fio
    VI.portsOf(hv).forEach((p, i) => { const w = VI.portWorld(hv, p); out.push(`<circle data-h="pt:${i}" class="pth" cx="${VI.r2(w.x)}" cy="${VI.r2(w.y)}" r="${VI.r2(4.5 * k)}" stroke-width="${k}"/>`); });
  } else if (hv && !D && S.tool === 'pointer' && S.opts.autoconnect && !S.editing && !hv.rot && !hv.locked && hv.type !== 'image' && !VI.def(hv).container && !(sel.length > 1)) {
    const g = 16 * k, a = 6 * k, cx = hv.x + hv.w / 2, cy = hv.y + hv.h / 2;
    const arr = [[cx, hv.y - g, 0, -1], [hv.x + hv.w + g, cy, 1, 0], [cx, hv.y + hv.h + g + (VI.def(hv).kind === 'icon' && VI.hasText(hv) ? 22 : 0), 0, 1], [hv.x - g, cy, -1, 0]];
    const isSel = sel.length === 1 && sel[0] === hv;   // na forma selecionada a seta de cima daria por cima da pega de rotação
    arr.forEach(([x, y, dx, dy], i) => (isSel && i === 0) || out.push(`<path data-h="ac:${i}" class="ac" d="M${x + dx * a} ${y + dy * a}L${x - dy * a - dx * a * .3} ${y + dx * a - dy * a * .3}L${x + dy * a - dx * a * .3} ${y - dx * a - dy * a * .3}Z"/>`));
  }
  if (D?.target) {
    const t = D.target.shape;
    out.push(`<g transform="translate(${t.x} ${t.y}) rotate(${t.rot || 0} ${t.w / 2} ${t.h / 2})"><rect x="${-3 * k}" y="${-3 * k}" width="${t.w + 6 * k}" height="${t.h + 6 * k}" class="target" stroke-width="${2 * k}"/></g>`);
    if (D.target.port) out.push(`<rect x="${D.target.port.x - 5 * k}" y="${D.target.port.y - 5 * k}" width="${10 * k}" height="${10 * k}" class="tport" stroke-width="${1.5 * k}"/>`);
  }
  if (D?.guides) D.guides.forEach(g => out.push(`<path d="M${g[0]} ${g[1]}L${g[2]} ${g[3]}" class="guide" stroke-width="${k}"/>`));
  if (D?.kind === 'marquee' && D.moved) { const m = D.rect; out.push(`<rect x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}" class="marquee" stroke-width="${k}"/>`); }
  if (D?.kind === 'newconn' && D.moved) out.push(`<g class="ghost">${VI.connSVG(D.conn, { exp: true })}</g>`);
  $('overlayLayer').innerHTML = out.join('');
};

/* ---------- Vista ---------- */
/* A página (fundo, sombra e grelha) é desenhada num <canvas> por baixo do SVG: muito mais leve do que filtros/padrões SVG */
const fitCanvas = cv => {
  const dpr = window.devicePixelRatio || 1;
  const W = cv._w ?? (cv._w = cv.clientWidth), H = cv._h ?? (cv._h = cv.clientHeight);
  const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  return { W, H, dpr };
};
/* Página: retângulo + sombra simples + grelha em linhas (sem filtros nem padrões SVG, que são muito pesados) */
let pageKey = '';
const syncPage = () => {
  if (!S.doc) return;
  const pg = VI.page(), ps = VI.pageSize(pg), z = S.view.z, minor = 20 * z >= 7, major = 100 * z >= 7;
  const key = [ps.w, ps.h, pg.bg, S.opts.grid, minor, major].join('|');
  if (key === pageKey && $('pageLayer').firstChild) return; pageKey = key;
  const W = ps.w, H = ps.h;
  let h = '';
  for (let i = 4; i >= 1; i--) h += `<rect x="${-i * 1.2}" y="${-i * 1.2 + 2.5}" width="${W + i * 2.4}" height="${H + i * 2.4}" rx="${i}" fill="#1b3326" fill-opacity=".04"/>`;
  h += `<rect x="0" y="0" width="${W}" height="${H}" fill="${pg.bg || '#fff'}"/>`;
  if (S.opts.grid) {
    const lines = (step, skip) => { let d = ''; for (let x = step; x < W; x += step) if (!skip || x % skip) d += `M${x} 0V${H}`; for (let y = step; y < H; y += step) if (!skip || y % skip) d += `M0 ${y}H${W}`; return d; };
    if (minor) h += `<path class="grid" stroke="#e6ebe8" d="${lines(20, 100)}"/>`;
    if (major) h += `<path class="grid" stroke="#d2dad5" d="${lines(100, 0)}"/>`;
  }
  h += `<rect class="pborder" x="0" y="0" width="${W}" height="${H}"/>`;
  $('pageLayer').innerHTML = h;
};
/* Vista "confirmada" = a que está aplicada dentro do SVG. Durante um gesto (roda do rato, arrastar a vista) o SVG
   inteiro é só deslocado/escalado por CSS — trabalho da placa gráfica, sem redesenhar — e confirma-se quando o gesto pára. */
let cv = { x: 0, y: 0, z: 1 }, fast = false, commitT = 0;
VI.applyView = () => {
  const v = S.view;
  v.x = Math.round(v.x); v.y = Math.round(v.y);
  clearTimeout(commitT);
  if (fast) { const c = $('canvas'); c.style.transform = ''; c.style.willChange = ''; fast = false; }
  $('viewport').setAttribute('transform', `translate(${v.x} ${v.y}) scale(${v.z})`);
  cv = { x: v.x, y: v.y, z: v.z };
  syncPage();
  VI.drawRulers();
  VI.emit('view');
};
const fastView = () => {
  const v = S.view, k = v.z / cv.z;
  if (k < .6 || k > 2.5) { VI.renderOverlay(); return VI.applyView(); }   // demasiado longe da vista confirmada: redesenhar já
  const c = $('canvas');
  if (!fast) { c.style.willChange = 'transform'; fast = true; }
  c.style.transform = `translate(${VI.r2(v.x - k * cv.x)}px,${VI.r2(v.y - k * cv.y)}px) scale(${k})`;
  VI.drawRulers();
  VI.emit('view');
  clearTimeout(commitT); commitT = setTimeout(VI.flushView, 140);
};
/* confirma já a vista (antes de cliques, no fim de um arrasto, etc.) */
VI.flushView = () => { if (!fast) return; VI.renderOverlay(); VI.applyView(); VI.positionEditor?.(); };
/* junta vários pedidos de vista num só por fotograma; gesture = usar o modo rápido por CSS */
let vraf = 0, vOvl = false, vFast = true;
VI.requestView = (overlay = false, gesture = false) => {
  vOvl ||= overlay; vFast &&= gesture;
  if (!vraf) vraf = requestAnimationFrame(() => {
    vraf = 0; const g = vFast; vFast = true;
    if (g) { vOvl = false; fastView(); } else { if (vOvl) VI.renderOverlay(); vOvl = false; VI.applyView(); }
    VI.positionEditor?.();
  });
};
/* posição da área de trabalho no ecrã em cache (evita recalcular o layout a cada movimento do rato) */
let cRect = null;
VI.canvasRect = () => cRect || (cRect = $('work').getBoundingClientRect());
VI.invalidateRect = () => { cRect = null; for (const id of ['rulerTop', 'rulerLeft']) { const c = $(id); if (c) c._w = c._h = null; } };
window.addEventListener('resize', VI.invalidateRect);
window.addEventListener('scroll', VI.invalidateRect, true);
window.addEventListener('pointerdown', () => { VI.invalidateRect(); VI.flushView(); }, true);
VI.screenToWorld = (cx, cy) => { const b = VI.canvasRect(); return { x: (cx - b.left - S.view.x) / S.view.z, y: (cy - b.top - S.view.y) / S.view.z }; };
VI.worldToScreen = (x, y) => ({ x: x * S.view.z + S.view.x, y: y * S.view.z + S.view.y });
VI.zoomAt = (nz, px, py, gesture = false) => {
  const w = $('work'); px ??= w.clientWidth / 2; py ??= w.clientHeight / 2;
  const old = S.view.z; nz = VI.clamp(nz, .05, 16);
  S.view.x = px - (px - S.view.x) * nz / old; S.view.y = py - (py - S.view.y) * nz / old; S.view.z = nz;
  VI.requestView(true, gesture);
};
VI.zoomToBox = (b, pad = 40) => {
  const w = $('work'); if (!w.clientWidth) return;
  const z = VI.clamp(Math.min((w.clientWidth - pad * 2) / b.w, (w.clientHeight - pad * 2) / b.h), .05, 16);
  S.view.z = z; S.view.x = (w.clientWidth - b.w * z) / 2 - b.x * z; S.view.y = (w.clientHeight - b.h * z) / 2 - b.y * z;
  VI.renderOverlay(); VI.applyView(); VI.positionEditor?.();
};
VI.zoomFit = () => { const ps = VI.pageSize(); VI.zoomToBox({ x: 0, y: 0, w: ps.w, h: ps.h }, 28); };
VI.zoomWidth = () => { const ps = VI.pageSize(), w = $('work'); const z = (w.clientWidth - 50) / ps.w; S.view.z = z; S.view.x = 25; S.view.y = 20; VI.renderOverlay(); VI.applyView(); };

/* ---------- Réguas (mm) ---------- */
VI.drawRulers = () => {
  if (!S.opts.rulers) return;
  const top = $('rulerTop'), left = $('rulerLeft'), dpr = window.devicePixelRatio || 1;
  const pxPerMm = S.view.z * VI.UPM;
  const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  const major = steps.find(s => s * pxPerMm >= 55) || 1000;
  const minor = major / (String(major)[0] === '5' ? 5 : 10);
  const sel = VI.selShapes(), sb = sel.length ? VI.unionBox(sel) : null;
  const draw = (cv, horiz) => {
    const { W, H } = fitCanvas(cv); if (!W || !H) return;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.fillStyle = '#f7f9f8'; g.fillRect(0, 0, W, H);
    const off = horiz ? S.view.x : S.view.y, len = horiz ? W : H, thick = horiz ? H : W;
    const ps = VI.pageSize();
    // zona da página
    const p0 = off, p1 = off + (horiz ? ps.w : ps.h) * S.view.z;
    g.fillStyle = '#ffffff'; horiz ? g.fillRect(p0, 0, p1 - p0, H) : g.fillRect(0, p0, W, p1 - p0);
    if (sb) { g.fillStyle = 'rgba(46,158,87,.18)'; const a = off + (horiz ? sb.x : sb.y) * S.view.z, b = (horiz ? sb.w : sb.h) * S.view.z; horiz ? g.fillRect(a, 0, b, H) : g.fillRect(0, a, W, b); }
    g.strokeStyle = '#9aa7a0'; g.fillStyle = '#4c5a52'; g.font = '10px Segoe UI, Arial'; g.lineWidth = 1;
    const startMm = Math.floor((-off / pxPerMm) / minor) * minor, endMm = (len - off) / pxPerMm;
    g.beginPath();
    for (let mm = startMm; mm <= endMm; mm += minor) {
      const pos = Math.round(off + mm * pxPerMm) + .5, isMaj = Math.abs(mm / major - Math.round(mm / major)) < 1e-6, half = !isMaj && Math.abs(mm / (major / 2) - Math.round(mm / (major / 2))) < 1e-6;
      const t = isMaj ? thick * .62 : half ? thick * .38 : thick * .22;
      if (horiz) { g.moveTo(pos, H); g.lineTo(pos, H - t); } else { g.moveTo(W, pos); g.lineTo(W - t, pos); }
      if (isMaj) {
        const lbl = String(Math.round(mm));
        if (horiz) g.fillText(lbl, pos + 2, 9); else { g.save(); g.translate(9, pos + 2); g.rotate(-Math.PI / 2); g.textAlign = 'right'; g.fillText(lbl, 0, 0); g.restore(); }
      }
    }
    g.stroke();
    g.strokeStyle = '#c9d2cd'; g.beginPath(); horiz ? (g.moveTo(0, H - .5), g.lineTo(W, H - .5)) : (g.moveTo(W - .5, 0), g.lineTo(W - .5, H)); g.stroke();
  };
  draw(top, true); draw(left, false);
};

/* ---------- Panorâmica ---------- */
let miniT = 0;
VI.on('render', () => { if (S.opts.mini && !S.drag) { clearTimeout(miniT); miniT = setTimeout(VI.renderMini, 150); } });
VI.on('view', () => { if (S.opts.mini) VI.positionMiniView(); });
VI.miniBox = () => { const ps = VI.pageSize(), b = VI.unionBox(VI.shapes()) || { x: 0, y: 0, w: ps.w, h: ps.h }; const x = Math.min(0, b.x) - 20, y = Math.min(0, b.y) - 20; return { x, y, w: Math.max(ps.w, b.x + b.w) - x + 20, h: Math.max(ps.h, b.y + b.h) - y + 20 }; };
VI.renderMini = () => {
  const m = $('minimap'); if (m.hidden) return;
  const b = VI.miniBox(), ps = VI.pageSize(), sv = $('miniSvg');
  sv.setAttribute('viewBox', `${b.x} ${b.y} ${b.w} ${b.h}`);
  sv.innerHTML = `<rect width="${ps.w}" height="${ps.h}" fill="${VI.page().bg}" stroke="#b9c4be" stroke-width="${b.w / 200}"/>${VI.sceneSVG(VI.page(), { exp: true, idp: 'm_', mini: true })}`;
  VI.positionMiniView();
};
VI.positionMiniView = () => {
  const m = $('minimap'); if (m.hidden) return;
  const b = VI.miniBox(), W = m.clientWidth, H = m.clientHeight, sc = Math.min(W / b.w, H / b.h), ox = (W - b.w * sc) / 2, oy = (H - b.h * sc) / 2;
  const w = $('work'), tl = { x: -S.view.x / S.view.z, y: -S.view.y / S.view.z };
  Object.assign($('miniView').style, { left: ox + (tl.x - b.x) * sc + 'px', top: oy + (tl.y - b.y) * sc + 'px', width: w.clientWidth / S.view.z * sc + 'px', height: w.clientHeight / S.view.z * sc + 'px' });
  VI.miniMap = { b, sc, ox, oy };
};
})();
