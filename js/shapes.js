/* Biblioteca de formas (stencils) */
'use strict';
(() => {
const P = pts => 'M' + pts.map(p => p.map(v => VI.r2(v)).join(' ')).join('L') + 'Z';
const path = (d, A) => `<path d="${d}" ${A.st}/>`;
const NS = 'vector-effect="non-scaling-stroke"';
/* desenho em caixa 100×100 escalada; corpo com preenchimento, detalhes só traço */
const icon = (body, detail = '', extra = '') => (w, h, A) =>
  `<g transform="scale(${VI.r2(w / 100)} ${VI.r2(h / 100)})">${body.map(d => `<path d="${d}" ${A.st} ${NS}/>`).join('')}${detail ? `<path d="${detail}" ${A.so} ${NS}/>` : ''}${extra}</g>`;
const SIDES = [[.5, 0], [1, .5], [.5, 1], [0, .5]];
const MORE = [[.5, 0], [1, .5], [.5, 1], [0, .5], [.25, 0], [.75, 0], [.25, 1], [.75, 1], [0, .25], [0, .75], [1, .25], [1, .75]];

const defs = [];
const add = (cat, type, name, w, h, draw, o = {}) => defs.push({ cat, type, name, w, h, draw, ports: o.ports || MORE, ...o });

/* ---------------- Básico ---------------- */
add('Básico', 'rect', 'Retângulo', 120, 70, (w, h, A) => `<rect width="${w}" height="${h}" ${A.st}/>`);
add('Básico', 'roundrect', 'Retângulo arredondado', 120, 70, (w, h, A) => `<rect width="${w}" height="${h}" rx="${Math.min(A.s.radius ?? 10, w / 2, h / 2)}" ${A.st}/>`);
add('Básico', 'ellipse', 'Elipse', 120, 76, (w, h, A) => `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" ${A.st}/>`, { ports: SIDES, tb: (w, h) => ({ x: w * .146, y: h * .146, w: w * .708, h: h * .708 }), outline: 'ellipse' });
add('Básico', 'circle', 'Círculo', 80, 80, (w, h, A) => `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" ${A.st}/>`, { ports: SIDES, aspect: true, tb: (w, h) => ({ x: w * .146, y: h * .146, w: w * .708, h: h * .708 }), outline: 'ellipse' });
add('Básico', 'triangle', 'Triângulo', 100, 86, (w, h, A) => path(P([[w / 2, 0], [w, h], [0, h]]), A), { ports: [[.5, 0], [1, 1], [.5, 1], [0, 1], [.25, .5], [.75, .5]], tb: (w, h) => ({ x: w * .2, y: h * .45, w: w * .6, h: h * .5 }), outline: 'poly', poly: [[.5, 0], [1, 1], [0, 1]] });
add('Básico', 'rtriangle', 'Triângulo retângulo', 100, 86, (w, h, A) => path(P([[0, 0], [w, h], [0, h]]), A), { ports: [[0, 0], [1, 1], [.5, 1], [0, .5], [.5, .5]], tb: (w, h) => ({ x: 0, y: h * .45, w: w * .6, h: h * .5 }), outline: 'poly', poly: [[0, 0], [1, 1], [0, 1]] });
add('Básico', 'diamond', 'Losango', 110, 80, (w, h, A) => path(P([[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]]), A), { ports: SIDES, tb: (w, h) => ({ x: w * .16, y: h * .2, w: w * .68, h: h * .6 }), outline: 'poly', poly: [[.5, 0], [1, .5], [.5, 1], [0, .5]] });
const pent = [[.5, 0], [1, .38], [.81, 1], [.19, 1], [0, .38]];
add('Básico', 'pentagon', 'Pentágono', 100, 95, (w, h, A) => path(P(pent.map(p => [p[0] * w, p[1] * h])), A), { ports: [[.5, 0], [1, .38], [.81, 1], [.19, 1], [0, .38], [.5, 1]], tb: (w, h) => ({ x: w * .18, y: h * .3, w: w * .64, h: h * .6 }), outline: 'poly', poly: pent });
const hex = [[.25, 0], [.75, 0], [1, .5], [.75, 1], [.25, 1], [0, .5]];
add('Básico', 'hexagon', 'Hexágono', 110, 90, (w, h, A) => path(P(hex.map(p => [p[0] * w, p[1] * h])), A), { tb: (w, h) => ({ x: w * .18, y: h * .1, w: w * .64, h: h * .8 }), outline: 'poly', poly: hex });
const k = .29, oct = [[k, 0], [1 - k, 0], [1, k], [1, 1 - k], [1 - k, 1], [k, 1], [0, 1 - k], [0, k]];
add('Básico', 'octagon', 'Octógono', 95, 95, (w, h, A) => path(P(oct.map(p => [p[0] * w, p[1] * h])), A), { tb: (w, h) => ({ x: w * .12, y: h * .12, w: w * .76, h: h * .76 }), outline: 'poly', poly: oct });
const star = [...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .4 : 1; return [.5 + .5 * r * Math.cos(a), .52 + .5 * r * Math.sin(a)]; });
add('Básico', 'star', 'Estrela', 100, 96, (w, h, A) => path(P(star.map(p => [p[0] * w, p[1] * h])), A), { ports: SIDES, tb: (w, h) => ({ x: w * .3, y: h * .35, w: w * .4, h: h * .35 }), outline: 'poly', poly: star });
add('Básico', 'parallelogram', 'Paralelogramo', 130, 66, (w, h, A) => { const q = Math.min(w * .2, h * .5); return path(P([[q, 0], [w, 0], [w - q, h], [0, h]]), A); }, { tb: (w, h) => ({ x: w * .15, y: 0, w: w * .7, h }) });
add('Básico', 'trapezoid', 'Trapézio', 120, 70, (w, h, A) => { const q = Math.min(w * .2, h * .6); return path(P([[q, 0], [w - q, 0], [w, h], [0, h]]), A); }, { tb: (w, h) => ({ x: w * .15, y: 0, w: w * .7, h }) });
add('Básico', 'cross', 'Cruz', 90, 90, (w, h, A) => { const a = w * .33, b = w * .67, c = h * .33, d = h * .67; return path(P([[a, 0], [b, 0], [b, c], [w, c], [w, d], [b, d], [b, h], [a, h], [a, d], [0, d], [0, c], [a, c]]), A); }, { ports: SIDES });
add('Básico', 'cylinder', 'Cilindro', 90, 110, (w, h, A) => { const ry = Math.min(h * .12, w * .25); return `<path d="M0 ${ry}A${w / 2} ${ry} 0 0 1 ${w} ${ry}V${h - ry}A${w / 2} ${ry} 0 0 1 0 ${h - ry}Z" ${A.st}/><path d="M0 ${ry}A${w / 2} ${ry} 0 0 0 ${w} ${ry}" ${A.so}/>`; }, { tb: (w, h) => { const ry = Math.min(h * .12, w * .25); return { x: 0, y: ry * 2, w, h: h - ry * 3 }; } });
add('Básico', 'cube', 'Cubo', 100, 100, (w, h, A) => { const d = Math.min(w, h) * .22; return `<path d="M0 ${d}L${d} 0H${w}V${h - d}L${w - d} ${h}H0Z" ${A.st}/><path d="M0 ${d}H${w - d}V${h}M${w - d} ${d}L${w} 0" ${A.so}/>`; }, { tb: (w, h) => { const d = Math.min(w, h) * .22; return { x: 0, y: d, w: w - d, h: h - d }; } });

/* ---------------- Fluxograma ---------------- */
add('Fluxograma', 'process', 'Processo', 120, 70, (w, h, A) => `<rect width="${w}" height="${h}" rx="${Math.min(A.s.radius ?? 0, w / 2, h / 2)}" ${A.st}/>`, { style: () => ({ radius: 0 }) });
add('Fluxograma', 'decision', 'Decisão', 120, 84, (w, h, A) => path(P([[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]]), A), { ports: SIDES, tb: (w, h) => ({ x: w * .16, y: h * .2, w: w * .68, h: h * .6 }), outline: 'poly', poly: [[.5, 0], [1, .5], [.5, 1], [0, .5]] });
add('Fluxograma', 'terminator', 'Início / Fim', 120, 56, (w, h, A) => `<rect width="${w}" height="${h}" rx="${Math.min(h / 2, w / 2)}" ${A.st}/>`, { tb: (w, h) => ({ x: h * .3, y: 0, w: w - h * .6, h }) });
add('Fluxograma', 'data', 'Dados', 130, 66, (w, h, A) => { const q = Math.min(w * .2, h * .5); return path(P([[q, 0], [w, 0], [w - q, h], [0, h]]), A); }, { tb: (w, h) => ({ x: w * .15, y: 0, w: w * .7, h }) });
const docPath = (w, h, x = 0, y = 0) => `M${x} ${y}H${x + w}V${y + h * .82}Q${x + w * .75} ${y + h * .62} ${x + w * .5} ${y + h * .82}T${x} ${y + h * .82}Z`;
add('Fluxograma', 'document', 'Documento', 120, 76, (w, h, A) => path(docPath(w, h), A), { tb: (w, h) => ({ x: 0, y: 0, w, h: h * .8 }) });
add('Fluxograma', 'multidoc', 'Vários documentos', 124, 82, (w, h, A) => { const o = Math.min(8, w * .06), ww = w - 2 * o, hh = h - 2 * o; return path(docPath(ww, hh, 2 * o, 0), A) + path(docPath(ww, hh, o, o), A) + path(docPath(ww, hh, 0, 2 * o), A); }, { tb: (w, h) => ({ x: 0, y: h * .15, w: w * .9, h: h * .62 }) });
add('Fluxograma', 'predefined', 'Subprocesso', 130, 70, (w, h, A) => `<rect width="${w}" height="${h}" ${A.st}/><path d="M${w * .1} 0V${h}M${w * .9} 0V${h}" ${A.so}/>`, { tb: (w, h) => ({ x: w * .1, y: 0, w: w * .8, h }) });
add('Fluxograma', 'manualInput', 'Entrada manual', 120, 70, (w, h, A) => path(P([[0, h * .28], [w, 0], [w, h], [0, h]]), A), { tb: (w, h) => ({ x: 0, y: h * .2, w, h: h * .8 }) });
add('Fluxograma', 'preparation', 'Preparação', 130, 66, (w, h, A) => { const q = Math.min(w * .18, h * .5); return path(P([[q, 0], [w - q, 0], [w, h / 2], [w - q, h], [q, h], [0, h / 2]]), A); }, { tb: (w, h) => ({ x: w * .14, y: 0, w: w * .72, h }) });
add('Fluxograma', 'database', 'Base de dados', 90, 100, (w, h, A) => { const ry = Math.min(h * .12, w * .25); return `<path d="M0 ${ry}A${w / 2} ${ry} 0 0 1 ${w} ${ry}V${h - ry}A${w / 2} ${ry} 0 0 1 0 ${h - ry}Z" ${A.st}/><path d="M0 ${ry}A${w / 2} ${ry} 0 0 0 ${w} ${ry}" ${A.so}/>`; }, { tb: (w, h) => { const ry = Math.min(h * .12, w * .25); return { x: 0, y: ry * 2, w, h: h - ry * 3 }; } });
add('Fluxograma', 'manualOp', 'Operação manual', 120, 66, (w, h, A) => path(P([[0, 0], [w, 0], [w * .8, h], [w * .2, h]]), A), { tb: (w, h) => ({ x: w * .18, y: 0, w: w * .64, h }) });
add('Fluxograma', 'offpage', 'Referência fora da página', 70, 70, (w, h, A) => path(P([[0, 0], [w, 0], [w, h * .62], [w / 2, h], [0, h * .62]]), A), { ports: SIDES, tb: (w, h) => ({ x: 0, y: 0, w, h: h * .65 }) });
add('Fluxograma', 'onpage', 'Conector de página', 46, 46, (w, h, A) => `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" ${A.st}/>`, { ports: SIDES, aspect: true, outline: 'ellipse' });
add('Fluxograma', 'delay', 'Atraso', 110, 66, (w, h, A) => path(`M0 0H${w * .55}A${w * .45} ${h / 2} 0 0 1 ${w * .55} ${h}H0Z`, A), { ports: SIDES, tb: (w, h) => ({ x: 0, y: 0, w: w * .85, h }) });
add('Fluxograma', 'display', 'Ecrã', 120, 66, (w, h, A) => path(`M${w * .18} 0H${w * .85}A${w * .15} ${h / 2} 0 0 1 ${w * .85} ${h}H${w * .18}L0 ${h / 2}Z`, A), { ports: SIDES, tb: (w, h) => ({ x: w * .15, y: 0, w: w * .7, h }) });
add('Fluxograma', 'storedData', 'Dados armazenados', 120, 66, (w, h, A) => path(`M${w * .15} 0H${w}A${w * .15} ${h / 2} 0 0 0 ${w} ${h}H${w * .15}A${w * .15} ${h / 2} 0 0 1 ${w * .15} 0Z`, A), { ports: SIDES, tb: (w, h) => ({ x: w * .15, y: 0, w: w * .7, h }) });
add('Fluxograma', 'internalStorage', 'Armazenamento interno', 100, 80, (w, h, A) => `<rect width="${w}" height="${h}" ${A.st}/><path d="M${w * .14} 0V${h}M0 ${h * .2}H${w}" ${A.so}/>`, { tb: (w, h) => ({ x: w * .14, y: h * .2, w: w * .86, h: h * .8 }) });
add('Fluxograma', 'merge', 'Junção', 90, 70, (w, h, A) => path(P([[0, 0], [w, 0], [w / 2, h]]), A), { ports: [[0, 0], [1, 0], [.5, 1], [.5, 0]], tb: (w, h) => ({ x: w * .2, y: 0, w: w * .6, h: h * .5 }), outline: 'poly', poly: [[0, 0], [1, 0], [.5, 1]] });
add('Fluxograma', 'loopLimit', 'Limite de ciclo', 120, 60, (w, h, A) => { const q = Math.min(w, h) * .25; return path(P([[q, 0], [w - q, 0], [w, q], [w, h], [0, h], [0, q]]), A); });

/* ---------------- Organigrama ---------------- */
const two = (a, b) => [{ r: [{ t: a, b: true }] }, { r: [{ t: b }] }];
add('Organigrama', 'orgcard', 'Cargo (ISQAPAVE)', 150, 56, (w, h, A) => `<rect width="${w}" height="${h}" rx="${Math.min(A.s.radius ?? 5, w / 2, h / 2)}" ${A.st}/>`, { text: () => two('Função', 'Nome'), style: () => ({ grad: 'radial', fill: '#d5e9df', fill2: '#269467', stroke: '#e3352b', sw: 1.1, radius: 5, fc: '#000000', font: 'Arial' }) });
add('Organigrama', 'orgexec', 'Direção', 170, 64, (w, h, A) => `<rect width="${w}" height="${h}" rx="${Math.min(A.s.radius ?? 6, w / 2, h / 2)}" ${A.st}/>`, { text: () => two('Direção Geral', 'Nome'), style: t => ({ fill: t.fill2, stroke: t.fill2, fc: '#ffffff', radius: 6, shadow: true }) });
add('Organigrama', 'orgpos', 'Posição (barra)', 150, 60, (w, h, A) => `<rect width="${w}" height="${h}" rx="3" ${A.st}/><rect width="${Math.min(7, w / 4)}" height="${h}" rx="2" fill="${A.s.accent || VI.theme().accent}" stroke="none"/>`, { text: () => two('Função', 'Nome'), tb: (w, h) => ({ x: 8, y: 0, w: w - 8, h }), style: () => ({ fill: '#ffffff' }) });
add('Organigrama', 'orgphoto', 'Posição com foto', 180, 64, (w, h, A) => { const r = Math.min(h * .34, 26), cx = r + 10; return `<rect width="${w}" height="${h}" rx="6" ${A.st}/><circle cx="${cx}" cy="${h / 2}" r="${r}" fill="#ffffff" ${A.so}/><circle cx="${cx}" cy="${h / 2 - r * .25}" r="${r * .33}" ${A.so}/><path d="M${cx - r * .6} ${h / 2 + r * .62}a${r * .6} ${r * .5} 0 0 1 ${r * 1.2} 0" ${A.so}/>`; }, { text: () => two('Função', 'Nome'), tb: (w, h) => { const r = Math.min(h * .34, 26); return { x: r * 2 + 16, y: 0, w: w - r * 2 - 18, h }; }, align: 'left' });
add('Organigrama', 'orgvacancy', 'Vaga', 150, 56, (w, h, A) => `<rect width="${w}" height="${h}" rx="5" ${A.st}/>`, { text: () => two('Função', 'Vaga'), style: () => ({ fill: '#ffffff', dash: 'dash' }) });
add('Organigrama', 'orgassist', 'Assistente', 130, 46, (w, h, A) => `<rect width="${w}" height="${h}" rx="${h / 2}" ${A.st}/>`, { text: () => two('Assistente', 'Nome') });
add('Organigrama', 'orgteam', 'Equipa / Departamento', 320, 200, (w, h, A) => `<rect width="${w}" height="${h}" rx="8" ${A.st}/>`, { container: true, text: () => [{ r: [{ t: 'Departamento', b: true }] }], tb: (w, h) => ({ x: 8, y: 4, w: w - 16, h: 26 }), valign: 'top', align: 'left', style: () => ({ fill: '#ffffff', dash: 'dash', grad: 'none', opacity: 1 }) });

/* ---------------- Setas ---------------- */
const arrowPts = [[0, .3], [.62, .3], [.62, 0], [1, .5], [.62, 1], [.62, .7], [0, .7]];
const rot = (pts, r) => pts.map(([x, y]) => r === 90 ? [1 - y, x] : r === 180 ? [1 - x, 1 - y] : r === 270 ? [y, 1 - x] : [x, y]);
[['arrowR', 'Seta direita', 0, 130, 60], ['arrowL', 'Seta esquerda', 180, 130, 60], ['arrowD', 'Seta para baixo', 90, 60, 110], ['arrowU', 'Seta para cima', 270, 60, 110]].forEach(([t, n, r, w, h]) => {
  const pts = rot(arrowPts, r);
  add('Setas', t, n, w, h, (w, h, A) => path(P(pts.map(p => [p[0] * w, p[1] * h])), A), { ports: SIDES, outline: 'poly', poly: pts, tb: (w, h) => r % 180 ? { x: w * .3, y: 0, w: w * .4, h } : { x: 0, y: h * .3, w, h: h * .4 } });
});
const dbl = [[0, .5], [.25, 0], [.25, .3], [.75, .3], [.75, 0], [1, .5], [.75, 1], [.75, .7], [.25, .7], [.25, 1]];
add('Setas', 'arrowLR', 'Seta dupla', 140, 60, (w, h, A) => path(P(dbl.map(p => [p[0] * w, p[1] * h])), A), { ports: SIDES, outline: 'poly', poly: dbl, tb: (w, h) => ({ x: w * .2, y: h * .3, w: w * .6, h: h * .4 }) });
const chev = [[0, 0], [.75, 0], [1, .5], [.75, 1], [0, 1], [.25, .5]];
add('Setas', 'chevron', 'Divisa', 120, 60, (w, h, A) => path(P(chev.map(p => [p[0] * w, p[1] * h])), A), { ports: SIDES, outline: 'poly', poly: chev, tb: (w, h) => ({ x: w * .22, y: 0, w: w * .55, h }) });
const home = [[0, 0], [.8, 0], [1, .5], [.8, 1], [0, 1]];
add('Setas', 'pentArrow', 'Etapa', 130, 60, (w, h, A) => path(P(home.map(p => [p[0] * w, p[1] * h])), A), { ports: SIDES, outline: 'poly', poly: home, tb: (w, h) => ({ x: 0, y: 0, w: w * .85, h }) });
add('Setas', 'uturn', 'Seta em U', 110, 90, (w, h, A) => path(`M0 ${h}V${h * .4}A${w * .35} ${h * .4} 0 0 1 ${w * .7} ${h * .4}V${h * .55}H${w * .9}L${w * .58} ${h}L${w * .26} ${h * .55}H${w * .46}V${h * .4}A${w * .11} ${h * .16} 0 0 0 ${w * .24} ${h * .4}V${h}Z`, A), { ports: SIDES, tb: (w, h) => ({ x: 0, y: 0, w, h: h * .35 }) });

/* ---------------- Rede e TI (texto por baixo) ---------------- */
const IT = { kind: 'icon', ports: SIDES, tb: (w, h) => ({ x: -30, y: h + 3, w: w + 60, h: 30 }), valign: 'top', style: () => ({ fill: '#eef4fb', stroke: '#2f5d8a', fc: '#1c2733' }) };
const it = (t, n, draw, o = {}) => add('Rede e TI', t, n, 56, 56, draw, { ...IT, text: () => [{ r: [{ t: n }] }], ...o });
it('server', 'Servidor', icon(['M25 4h50v92H25z'], 'M33 18H67M33 28H67M33 38H67M33 48H67', '<circle cx="50" cy="80" r="4" fill="#2e9e57"/>'));
it('pc', 'Computador', icon(['M5 10h90v58H5z', 'M28 92h44l-6-12H34z'], 'M13 18h74v42H13zM44 68v12M56 68v12'));
it('laptop', 'Portátil', icon(['M16 14h68v50H16z', 'M4 70h92l-7 14H11z'], 'M22 20h56v38H22z'));
it('router', 'Router', icon(['M6 46h88v28a8 8 0 01-8 8H14a8 8 0 01-8-8z'], 'M26 46V18M74 46V18M18 64h6M30 64h6M42 64h6M70 64h12'));
it('switch', 'Switch', icon(['M3 36h94v30H3z'], 'M10 44h8v8h-8zM22 44h8v8h-8zM34 44h8v8h-8zM46 44h8v8h-8zM58 44h8v8h-8zM70 44h8v8h-8zM84 58h6'));
it('firewall', 'Firewall', icon(['M4 14h92v72H4z'], 'M4 38h92M4 62h92M30 14v24M70 14v24M16 38v24M50 38v24M84 38v24M30 62v24M70 62v24'), { style: () => ({ fill: '#fde6dc', stroke: '#b5442b', fc: '#2a1a14' }) });
it('cloud', 'Internet / Nuvem', icon(['M26 82C8 82 2 62 16 54C10 34 34 24 46 36C52 16 84 18 84 42C100 44 100 74 84 82Z']), { w: 80, h: 56 });
it('dbserver', 'Base de dados', icon(['M10 16C10 4 90 4 90 16V84C90 96 10 96 10 84Z'], 'M10 16C10 28 90 28 90 16M10 40C10 52 90 52 90 40M10 64C10 76 90 76 90 64'));
it('nas', 'NAS / Armazenamento', icon(['M10 8h80v84H10z'], 'M20 20h60v12H20zM20 40h60v12H20zM20 60h60v12H20zM72 84h8'));
it('printer', 'Impressora', icon(['M24 4h52v28H24z', 'M4 32h92v42H4z', 'M24 62h52v34H24z'], 'M80 44h8M32 74h36M32 84h28'));
it('phone', 'Telemóvel', icon(['M28 2h44a6 6 0 016 6v84a6 6 0 01-6 6H28a6 6 0 01-6-6V8a6 6 0 016-6z'], 'M28 14h44v66H28zM46 88h8'));
it('ap', 'Ponto de acesso Wi-Fi', icon(['M20 70h60v16H20z'], 'M30 52a28 28 0 0140 0M20 40a42 42 0 0160 0M10 28a56 56 0 0180 0', '<circle cx="50" cy="62" r="5"/>'));
it('camera', 'Câmara CCTV', icon(['M8 30L74 18L80 46L14 58Z'], 'M74 32l18-4v18l-14-4M44 52l6 26H88M88 66v24'));
it('user', 'Utilizador', icon(['M50 6a20 20 0 110 40 20 20 0 010-40z', 'M12 96C12 62 88 62 88 96Z']));
it('users', 'Grupo de utilizadores', icon(['M34 14a16 16 0 110 32 16 16 0 010-32z', 'M4 92C4 62 64 62 64 92Z', 'M70 20a14 14 0 110 28 14 14 0 010-28z'], 'M72 56C88 56 98 68 96 88H70'));
it('globe', 'Internet', icon(['M50 4a46 46 0 110 92 46 46 0 010-92z'], 'M4 50h92M50 4c-24 22-24 70 0 92M50 4c24 22 24 70 0 92M12 26h76M12 74h76'));
it('biometric', 'Terminal biométrico', icon(['M22 2h56v96H22z'], 'M30 10h40v34H30zM40 60a10 10 0 0120 0v14M46 60a4 4 0 018 0v18M36 66v8'));
it('ups', 'UPS', icon(['M18 6h64v88H18z'], 'M30 18h40v20H30zM54 50l-10 14h10l-8 16'));
it('rack', 'Bastidor (rack)', icon(['M14 2h72v96H14z'], 'M22 12h56v10H22zM22 28h56v10H22zM22 44h56v10H22zM22 60h56v10H22zM22 80h56'), { w: 50, h: 80 });

/* ---------------- Anotações ---------------- */
add('Anotações', 'text', 'Texto', 150, 40, () => '', { text: () => [{ r: [{ t: 'Texto' }] }], style: () => ({ fill: 'none', stroke: 'none', sw: 0, grad: 'none' }), hit: true });
add('Anotações', 'title', 'Título', 320, 50, () => '', { text: () => [{ r: [{ t: 'Título do diagrama', b: true }] }], style: () => ({ fill: 'none', stroke: 'none', sw: 0, fs: VI.fromPt(20), grad: 'none' }), hit: true });
add('Anotações', 'note', 'Nota', 130, 100, (w, h, A) => { const f = Math.min(18, w * .2, h * .2); return `<path d="M0 0H${w - f}L${w} ${f}V${h}H0Z" ${A.st}/><path d="M${w - f} 0V${f}H${w}" ${A.so}/>`; }, { text: () => [{ r: [{ t: 'Nota' }] }], style: () => ({ fill: '#fff4c2', stroke: '#c9a227', fc: '#3a3010', grad: 'none' }), align: 'left', valign: 'top' });
add('Anotações', 'callout', 'Balão', 140, 90, (w, h, A) => path(P([[0, 0], [w, 0], [w, h * .74], [w * .42, h * .74], [w * .2, h], [w * .26, h * .74], [0, h * .74]]), A), { tb: (w, h) => ({ x: 0, y: 0, w, h: h * .74 }), text: () => [{ r: [{ t: 'Comentário' }] }], style: () => ({ fill: '#ffffff' }) });
add('Anotações', 'braceL', 'Chaveta', 30, 120, (w, h, A) => `<path d="M${w} 0C${w * .4} 0 ${w * .5} ${h * .1} ${w * .5} ${h * .25}V${h * .4}C${w * .5} ${h * .48} ${w * .2} ${h * .5} 0 ${h * .5}C${w * .2} ${h * .5} ${w * .5} ${h * .52} ${w * .5} ${h * .6}V${h * .75}C${w * .5} ${h * .9} ${w * .4} ${h} ${w} ${h}" ${A.so}/>`, { text: () => [], hit: true });
add('Anotações', 'legend', 'Legenda', 230, 90, (w, h, A) => `<rect width="${w}" height="${h}" ${A.st}/><path d="M10 ${h * .55}h34" stroke="${A.s.stroke}" stroke-width="1.4"/><path d="M10 ${h * .8}h34" stroke="${A.s.stroke}" stroke-width="1.4" stroke-dasharray="5 4"/>`, { text: () => [{ r: [{ t: 'Legenda', b: true }] }, { r: [{ t: 'Ligação hierárquica' }] }, { r: [{ t: 'Ligação funcional' }] }], tb: (w, h) => ({ x: 50, y: 6, w: w - 56, h: h - 12 }), align: 'left', style: () => ({ fill: '#ffffff', stroke: '#444444' }) });
add('Anotações', 'titleBlock', 'Bloco de título', 300, 72, (w, h, A) => `<rect width="${w}" height="${h}" ${A.st}/><path d="M${w * .62} 0V${h}M${w * .62} ${h / 2}H${w}" ${A.so}/>`, { text: () => [{ r: [{ t: 'ISQAPAVE', b: true }] }, { r: [{ t: 'Desenho · Rev. 1' }] }], tb: (w, h) => ({ x: 0, y: 0, w: w * .62, h }), style: () => ({ fill: '#ffffff', stroke: '#222222' }) });
add('Anotações', 'image', 'Imagem', 160, 110, (w, h, A) => `<image href="${VI.esc(VI.asset(A.s.src))}" width="${w}" height="${h}" preserveAspectRatio="${A.s.stretch ? 'none' : 'xMidYMid meet'}"/>${A.s.sw > 0 && A.s.stroke !== 'none' ? `<rect width="${w}" height="${h}" fill="none" stroke="${A.s.stroke}" stroke-width="${A.s.sw}"/>` : ''}`, { text: () => [], style: () => ({ fill: 'none', stroke: 'none', sw: 0, grad: 'none' }), hidden: true, hit: true });

/* ---------------- Contentores ---------------- */
add('Contentores', 'container', 'Contentor', 360, 230, (w, h, A) => `<rect width="${w}" height="${h}" ${A.st}/><rect width="${w}" height="${Math.min(30, h)}" fill="${A.s.accent || VI.theme().fill2}" stroke="none"/><rect width="${w}" height="${h}" fill="none" stroke="${A.s.stroke}" stroke-width="${A.s.sw}"/>`, { container: true, text: () => [{ r: [{ t: 'Contentor', b: true }] }], tb: (w, h) => ({ x: 6, y: 0, w: w - 12, h: Math.min(30, h) }), align: 'left', style: t => ({ fill: '#ffffff', fc: '#ffffff', accent: t.fill2, grad: 'none' }) });
add('Contentores', 'swimlane', 'Raia', 520, 140, (w, h, A) => `<rect width="${w}" height="${h}" ${A.st}/><rect width="${Math.min(36, w)}" height="${h}" fill="${A.s.accent || VI.theme().fill}" stroke="${A.s.stroke}" stroke-width="${A.s.sw}"/>`, { container: true, text: () => [{ r: [{ t: 'Função', b: true }] }], tb: (w, h) => ({ x: 0, y: 0, w: Math.min(36, w), h }), vertical: true, style: t => ({ fill: '#ffffff', accent: t.fill, grad: 'none' }) });
add('Contentores', 'phase', 'Fase (coluna)', 220, 420, (w, h, A) => `<rect width="${w}" height="${h}" ${A.st}/><rect width="${w}" height="${Math.min(32, h)}" fill="${A.s.accent || VI.theme().fill}" stroke="${A.s.stroke}" stroke-width="${A.s.sw}"/>`, { container: true, text: () => [{ r: [{ t: 'Fase', b: true }] }], tb: (w, h) => ({ x: 0, y: 0, w, h: Math.min(32, h) }), style: t => ({ fill: '#ffffff', accent: t.fill, grad: 'none' }) });
add('Contentores', 'frame', 'Moldura de página', 400, 260, (w, h, A) => `<rect width="${w}" height="${h}" fill="none" stroke="${A.s.stroke}" stroke-width="${A.s.sw}"/><rect x="4" y="4" width="${Math.max(0, w - 8)}" height="${Math.max(0, h - 8)}" fill="none" stroke="${A.s.stroke}" stroke-width="${A.s.sw / 2}"/>`, { container: true, text: () => [], style: () => ({ fill: 'none', stroke: '#333333', sw: 1.6, grad: 'none' }) });

VI.SHAPES = defs;
VI.SHAPE = Object.fromEntries(defs.map(d => [d.type, d]));
VI.STENCILS = ['Básico', 'Fluxograma', 'Organigrama', 'Setas', 'Rede e TI', 'Anotações', 'Contentores'];
VI.def = s => VI.SHAPE[s.type] || VI.SHAPE.rect;

/* Linhas soltas no painel de formas (são conectores) */
VI.LINE_ITEMS = [{ type: '@line', name: 'Linha', arrow: 'none' }, { type: '@arrow', name: 'Seta (linha)', arrow: 'triangle' }, { type: '@dbl', name: 'Seta dupla (linha)', arrow: 'triangle', start: 'triangle' }, { type: '@dash', name: 'Linha tracejada', arrow: 'none', dash: 'dash' }];

/* Cria uma forma nova com o estilo do tema */
VI.makeShape = (type, x, y, w, h) => {
  const d = VI.SHAPE[type] || VI.SHAPE.rect, t = VI.theme();
  const s = {
    id: VI.uid('s'), type: d.type, x, y, w: w ?? d.w, h: h ?? d.h, rot: 0,
    text: d.text ? d.text() : [{ r: [{ t: '' }] }],
    fill: t.fill, fill2: t.fill2, grad: 'none', stroke: t.stroke, sw: 1.06, dash: 'solid', radius: 10, opacity: 1, shadow: false,
    font: 'Segoe UI', fs: VI.fromPt(10), fc: t.text, bold: false, italic: false, underline: false,
    align: d.align || 'center', valign: d.valign || 'middle', pad: 5, lh: 1.2, data: d.data ? d.data() : {},
  };
  Object.assign(s, d.style ? d.style(t) : {});
  if (d.kind === 'icon') s.fs = VI.fromPt(8);
  return s;
};
})();
