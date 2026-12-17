/* Interface: friso, painéis, páginas, backstage, diálogos */
'use strict';
(() => {
const S = VI.state, C = VI.CMDS, esc = VI.esc;
const FONTS = ['Segoe UI', 'Arial', 'Calibri', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Georgia', 'Times New Roman', 'Garamond', 'Courier New', 'Consolas'];
const ARROWS = [['none', 'Nenhuma'], ['triangle', 'Triângulo'], ['stealth', 'Seta fina'], ['open', 'Aberta'], ['circle', 'Círculo'], ['circleOpen', 'Círculo vazio'], ['diamond', 'Losango'], ['bar', 'Barra']];
const SIZES = { A5: 'A5 (210 × 148 mm)', A4: 'A4 (297 × 210 mm)', A3: 'A3 (420 × 297 mm)', A2: 'A2 (594 × 420 mm)', A1: 'A1 (841 × 594 mm)', Letter: 'Carta (279 × 216 mm)', Legal: 'Ofício (356 × 216 mm)', Tabloid: 'Tabloide (432 × 279 mm)', custom: 'Personalizado' };

/* ---------- despacho de comandos ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cmd]');
  if (b && !b.disabled) { e.preventDefault(); VI.hideMenus(b.closest('.menu') ? null : b); VI.cmd(b.dataset.cmd, b.dataset.arg, e); return; }
  const t = e.target.closest('[data-tool]'); if (t) { VI.setTool(t.dataset.tool); return; }
  const m = e.target.closest('[data-menu]');
  if (m) { const menu = $(m.dataset.menu), was = !menu.hidden; VI.hideMenus(); if (!was) { const r = m.getBoundingClientRect(); menu.hidden = false; menu.style.left = r.left + 'px'; menu.style.top = r.bottom + 2 + 'px'; } return; }
  if (!e.target.closest('.menu')) VI.hideMenus();
});
// manter a seleção de texto ao clicar no friso durante a edição
$('ribbon').addEventListener('pointerdown', e => { if (S.editing && e.target.closest('button,label.colorbtn')) e.preventDefault(); });
VI.hideMenus = () => document.querySelectorAll('.menu').forEach(m => m.hidden = true);

/* ---------- separadores do friso ---------- */
document.querySelectorAll('#ribbonTabs [data-tab]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.tab === 'file') return C.backstage();
  document.querySelectorAll('#ribbonTabs [data-tab]').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.rpanel').forEach(p => p.classList.toggle('active', p.dataset.panel === b.dataset.tab));
}));

/* ---------- controlos do friso ---------- */
$('fFamily').innerHTML = FONTS.map(f => `<option style="font-family:'${f}'">${f}</option>`).join('');
$('fFamily').onchange = () => { if (S.editing && !S.editing.conn) { VI.editCommand('fontName', $('fFamily').value); return; } VI.setProp('font', $('fFamily').value); };
$('fSize').onchange = () => { const v = VI.fromPt(VI.clamp(+$('fSize').value || 10, 3, 200)); if (S.editing && !S.editing.conn) { VI.editCommand('fontSize', v); return; } VI.setProp('fs', v); };
$('fColor').oninput = () => { if (S.editing && !S.editing.conn) VI.editCommand('foreColor', $('fColor').value); };
$('fColor').onchange = () => { if (!S.editing) VI.setProp('fc', $('fColor').value); };
$('sFill').onchange = () => VI.setProp('fill', $('sFill').value);
$('sLine').onchange = () => VI.setProp('stroke', $('sLine').value);
$('sLineW').onchange = () => { const v = +$('sLineW').value; VI.setProp('sw', VI.r2(VI.fromPt(v))); };
$('sDash').onchange = () => VI.setProp('dash', $('sDash').value);
$('pgSize').innerHTML = Object.entries(SIZES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('pgSize').onchange = () => { const v = $('pgSize').value; if (v === 'custom') { const ps = VI.pageSize(); VI.commit(); Object.assign(VI.page(), { size: 'custom', cw: ps.mmW, ch: ps.mmH }); VI.changed(); C.togglePane('format', true); } else C.pageSize(v); };
$('pgBg').onchange = () => { VI.commit(); VI.page().bg = $('pgBg').value; VI.changed(); };
$('pgConnStyle').onchange = () => { VI.commit(); const pg = VI.page(); pg.connStyle = $('pgConnStyle').value; pg.conns.forEach(c => { c.route = null; c.mid = null; }); VI.changed(); };
$('docTitle').onchange = () => { const v = $('docTitle').value.trim() || 'Desenho'; if (v !== S.doc.title) { VI.commit(); S.doc.title = v.slice(0, 200); VI.changed(); document.title = S.doc.title + ' · Visio ISQAPAVE'; } };
$('docTitle').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };

/* temas */
$('themeGallery').innerHTML = Object.entries(VI.THEMES).map(([k, t]) => `<button class="theme" data-cmd="applyTheme" data-arg="${k}" title="${t.name}"><span style="background:${t.fill};border-color:${t.stroke}"></span><span style="background:${t.fill2}"></span><span style="background:${t.accent}"></span><em>${t.name}</em></button>`).join('');
C.applyTheme = k => {
  const t = VI.THEMES[k]; if (!t) return;
  VI.commit(); S.doc.theme = k;
  const ss = VI.selShapes().length ? VI.selShapes() : VI.shapes(), cs = VI.selShapes().length ? VI.selConns() : VI.conns();
  ss.forEach(s => {
    if (VI.def(s).kind === 'symbol') return;
    if (s.type === 'image' || s.type === 'text' || s.type === 'title') { if (s.type !== 'image') VI.applyTextStyle(s, 'fc', t.text); return; }
    const d = VI.def(s);
    if (d.container) { s.stroke = t.stroke; s.accent = t.fill2; if (s.type === 'container') s.fc = '#ffffff'; else VI.applyTextStyle(s, 'fc', t.text); return; }
    if (s.type === 'orgexec') { s.fill = t.fill2; s.stroke = t.fill2; VI.applyTextStyle(s, 'fc', k === 'papel' ? '#ffffff' : '#ffffff'); s.grad = 'none'; return; }
    if (s.fill !== 'none') s.fill = t.fill;
    s.fill2 = t.fill2; if (s.stroke !== 'none') s.stroke = t.stroke; if (s.grad === 'radial' && k !== 'isqapave') s.grad = 'linear';
    VI.applyTextStyle(s, 'fc', t.text); s.accent = t.accent;
  });
  cs.forEach(c => { if (!(VI.isElec(VI.byId(c.a.s)) || VI.isElec(VI.byId(c.b.s)))) c.stroke = t.line; });
  if (k === 'noite') VI.page().bg = '#0d1820'; else if (VI.page().bg === '#0d1820') VI.page().bg = '#ffffff';
  VI.changed(); VI.toast('Tema aplicado: ' + t.name);
};

/* opções de vista */
const bindOpt = (id, key, fn) => { const el = $(id); el.checked = S.opts[key]; el.onchange = () => { S.opts[key] = el.checked; fn?.(); VI.requestRender(); saveOpts(); }; };
const saveOpts = () => { try { localStorage.setItem('visiq.opts', JSON.stringify(S.opts)); } catch { } };
try { Object.assign(S.opts, JSON.parse(localStorage.getItem('visiq.opts') || '{}')); } catch { }
bindOpt('vRulers', 'rulers', () => document.body.classList.toggle('no-rulers', !S.opts.rulers));
bindOpt('vGrid', 'grid'); bindOpt('vPorts', 'ports'); bindOpt('vSnap', 'snap'); bindOpt('vGuides', 'guides'); bindOpt('vAuto', 'autoconnect');
bindOpt('vShapes', 'shapes', () => layoutPanes()); bindOpt('vFormat', 'format', () => layoutPanes()); bindOpt('vMini', 'mini', () => { $('minimap').hidden = !S.opts.mini; VI.renderMini(); });
const layoutPanes = () => { document.body.classList.toggle('no-shapes', !S.opts.shapes); document.body.classList.toggle('no-format', !S.opts.format); $('vShapes').checked = S.opts.shapes; $('vFormat').checked = S.opts.format; setTimeout(() => VI.applyView(), 30); };
document.body.classList.toggle('no-rulers', !S.opts.rulers); layoutPanes(); $('minimap').hidden = !S.opts.mini;
C.togglePane = (which, force) => { const k = which === 'shapes' ? 'shapes' : 'format'; S.opts[k] = force ?? !S.opts[k]; layoutPanes(); saveOpts(); };

/* ---------- estado do friso ---------- */
const syncRibbon = () => {
  if (!S.doc) return;
  const ss = VI.selShapes(), cs = VI.selConns(), s = ss[0], c = cs[0];
  $('qUndo').disabled = !S.history.length; $('qRedo').disabled = !S.future.length;
  const tgt = s || null;
  if (document.activeElement !== $('fSize')) $('fSize').value = tgt ? VI.toPt(tgt.fs).toFixed(1).replace(/\.0$/, '') : c ? VI.toPt(c.fs || VI.fromPt(8)).toFixed(1).replace(/\.0$/, '') : '';
  $('fFamily').value = tgt?.font || 'Segoe UI';
  $('bBold').classList.toggle('active', !!s && ss.every(x => VI.allRuns(x, 'bold')));
  $('bItalic').classList.toggle('active', !!s && ss.every(x => VI.allRuns(x, 'italic')));
  $('bUnder').classList.toggle('active', !!s && ss.every(x => VI.allRuns(x, 'underline')));
  if (s) { $('fColor').value = s.fc || '#000000'; if (VI.isHex(s.fill)) $('sFill').value = s.fill; if (VI.isHex(s.stroke)) $('sLine').value = s.stroke; }
  else if (c) { $('sLine').value = VI.isHex(c.stroke) ? c.stroke : '#444444'; }
  const sw = s ? s.sw : c ? c.sw : null;
  if (sw != null) { const pt = VI.toPt(sw), opts = [...$('sLineW').options].map(o => +o.value); $('sLineW').value = opts.reduce((a, b) => Math.abs(b - pt) < Math.abs(a - pt) ? b : a); }
  $('sDash').value = (s || c)?.dash || 'solid';
  document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === S.tool));
  $('btnPainter').classList.toggle('active', !!S.painter);
  const pg = VI.page();
  $('pgSize').value = pg.size; $('oLand').classList.toggle('active', pg.orient !== 'portrait'); $('oPort').classList.toggle('active', pg.orient === 'portrait');
  $('pgBg').value = VI.isHex(pg.bg) ? pg.bg : '#ffffff'; $('pgConnStyle').value = pg.connStyle || 'orth';
  if (document.activeElement !== $('docTitle')) $('docTitle').value = S.doc.title;
  document.title = S.doc.title + ' · Visio ISQAPAVE';
};

/* ---------- painel de formas ---------- */
const thumbCache = {};
VI.shapeThumb = (type, W = 46, H = 34) => {
  if (thumbCache[type + W]) return thumbCache[type + W];
  const d = VI.SHAPE[type];
  const s = VI.makeShape(type, 0, 0); s.text = d.kind === 'icon' ? [] : []; s.shadow = false;
  if (type === 'text' || type === 'title') return thumbCache[type + W] = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><text x="${W / 2}" y="${H / 2 + 7}" text-anchor="middle" font-family="Georgia,serif" font-size="${type === 'title' ? 22 : 18}" font-weight="${type === 'title' ? 700 : 400}" fill="#38463f">${type === 'title' ? 'T' : 'Aa'}</text></svg>`;
  if (type === 'image') return thumbCache[type + W] = `<svg viewBox="0 0 20 20" width="${W}" height="${H}">${VI.icon('image', 20).replace(/<svg[^>]*>|<\/svg>/g, '')}</svg>`;
  const pad = Math.max(s.sw, 2);
  const svg = VI.withPage(S.doc || VI.newDoc(), (S.doc || { pages: [] }).pages[0], () => VI.shapeSVG(s, { exp: true, idp: 'th' + type + '_' }));
  return thumbCache[type + W] = `<svg viewBox="${-pad} ${-pad} ${s.w + pad * 2} ${s.h + pad * 2}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid meet">${svg}</svg>`;
};
const lineThumb = it => it.wire ? `<svg viewBox="0 0 46 34" width="46" height="34"><path d="M4 26H20V8H42" fill="none" stroke="#111" stroke-width="1.6"/><circle cx="20" cy="26" r="2" fill="#111"/></svg>` : `<svg viewBox="0 0 46 34" width="46" height="34"><path d="M6 28L40 6" stroke="#38463f" stroke-width="2" ${it.dash ? 'stroke-dasharray="5 3"' : ''}/>${it.arrow !== 'none' ? '<path d="M40 6l-9 2 5 5z" fill="#38463f"/>' : ''}${it.start ? '<path d="M6 28l9-2-5-5z" fill="#38463f"/>' : ''}</svg>`;
const openCats = new Set(JSON.parse(localStorage.getItem('visiq.cats') || '["Básico","Fluxograma","Organigrama"]'));
const renderStencils = () => {
  const q = $('shapeSearch').value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const match = n => !q || n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q);
  let html = '';
  for (const cat of VI.STENCILS) {
    const items = VI.SHAPES.filter(d => d.cat === cat && !d.hidden && match(d.name));
    const lines = VI.LINE_ITEMS.filter(i => (i.cat || 'Anotações') === cat && match(i.name));
    if (!items.length && !lines.length) continue;
    const open = q || openCats.has(cat);
    html += `<div class="st-cat ${open ? 'open' : ''}" data-cat="${cat}"><button class="st-head">${open ? '▾' : '▸'} ${cat}</button><div class="st-grid">${items.map(d => `<div class="st-item" data-type="${d.type}" title="${esc(d.name)} — arraste para a página">${VI.shapeThumb(d.type)}<span>${esc(d.name)}</span></div>`).join('')}${lines.map(i => `<div class="st-item" data-type="${i.type}" title="${esc(i.name)}">${lineThumb(i)}<span>${esc(i.name)}</span></div>`).join('')}</div></div>`;
  }
  $('stencils').innerHTML = html || '<p class="muted pad">Nenhuma forma encontrada.</p>';
};
$('shapeSearch').oninput = renderStencils;
$('stencils').addEventListener('click', e => {
  const h = e.target.closest('.st-head'); if (!h) return;
  const cat = h.parentElement.dataset.cat; openCats.has(cat) ? openCats.delete(cat) : openCats.add(cat);
  localStorage.setItem('visiq.cats', JSON.stringify([...openCats])); renderStencils();
});
VI.insertShapeAt = (type, p, center = true) => {
  if (type.startsWith('@')) {
    const it = VI.LINE_ITEMS.find(i => i.type === type);
    VI.commit();
    const c = it.wire
      ? VI.makeConn({ x: Math.round(p.x / 10) * 10 - 60, y: Math.round(p.y / 10) * 10 }, { x: Math.round(p.x / 10) * 10 + 60, y: Math.round(p.y / 10) * 10 }, VI.WIRE())
      : VI.makeConn({ x: VI.r2(p.x - 60), y: VI.r2(p.y + 30) }, { x: VI.r2(p.x + 60), y: VI.r2(p.y - 30) }, { ae: it.arrow, as: it.start || 'none', dash: it.dash || 'solid', route: 'straight' });
    VI.conns().push(c); S.sel = new Set([c.id]); VI.changed(); return c;
  }
  const d = VI.SHAPE[type]; if (!d) return;
  VI.commit();
  let x = p.x - (center ? d.w / 2 : 0), y = p.y - (center ? d.h / 2 : 0);
  if (S.opts.snap) { x = Math.round(x / 10) * 10; y = Math.round(y / 10) * 10; }
  const s = VI.makeShape(type, x, y);
  if (d.container) VI.shapes().unshift(s); else VI.shapes().push(s);
  S.sel = new Set([s.id]); VI.setTool('pointer'); VI.changed();
  return s;
};
// arrastar do painel
let sdrag = null;
$('stencils').addEventListener('pointerdown', e => {
  const it = e.target.closest('.st-item'); if (!it || e.button !== 0) return;
  e.preventDefault();
  sdrag = { type: it.dataset.type, x: e.clientX, y: e.clientY, moved: false, html: it.querySelector('svg').outerHTML };
});
window.addEventListener('pointermove', e => {
  if (!sdrag) return;
  if (!sdrag.moved && Math.hypot(e.clientX - sdrag.x, e.clientY - sdrag.y) > 4) { sdrag.moved = true; const g = $('dragGhost'); g.innerHTML = sdrag.html; g.hidden = false; }
  if (sdrag.moved) Object.assign($('dragGhost').style, { left: e.clientX - 23 + 'px', top: e.clientY - 17 + 'px' });
});
window.addEventListener('pointerup', e => {
  if (!sdrag) return;
  const D = sdrag; sdrag = null; $('dragGhost').hidden = true;
  const r = $('work').getBoundingClientRect();
  if (!D.moved) { VI.insertShapeAt(D.type, VI.viewCenter()); return; }
  if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) VI.insertShapeAt(D.type, VI.screenToWorld(e.clientX, e.clientY));
});

/* ---------- painel Formatar ---------- */
const row = (label, ctrl) => `<label class="fp-row"><span>${label}</span>${ctrl}</label>`;
const num = (k, v, step = .5, min = '', max = '', unit = '') => `<span class="fp-num"><input type="number" data-k="${k}" value="${v}" step="${step}" ${min !== '' ? `min="${min}"` : ''} ${max !== '' ? `max="${max}"` : ''}>${unit ? `<em>${unit}</em>` : ''}</span>`;
const color = (k, v) => `<input type="color" data-k="${k}" value="${VI.isHex(v) ? v : '#ffffff'}">`;
const sel = (k, v, opts) => `<select data-k="${k}">${opts.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
const chk = (k, v, label) => `<label class="fp-chk"><input type="checkbox" data-k="${k}" ${v ? 'checked' : ''}>${label}</label>`;
const sec = (title, body, open = true) => `<details class="fp-sec" ${open ? 'open' : ''}><summary>${title}</summary><div class="fp-body">${body}</div></details>`;
const DASHES = [['solid', 'Contínua'], ['dash', 'Tracejada'], ['dot', 'Pontilhada'], ['dashdot', 'Traço-ponto']];
const fpOpen = JSON.parse(localStorage.getItem('visiq.fp') || '{}');

const renderFormat = () => {
  if (!S.doc || !S.opts.format) return;
  if ($('fpBody').contains(document.activeElement) && document.activeElement.matches('input,textarea,select')) return;
  if (S.sim.on) { $('fpTitle').textContent = 'Simulação'; $('fpBody').innerHTML = VI.simPaneHTML(); return; }
  const ss = VI.selShapes(), cs = VI.selConns(), s = ss[0], c = cs[0];
  let html = '';
  if (s) {
    $('fpTitle').textContent = ss.length > 1 ? `Formatar ${ss.length} formas` : 'Formatar forma';
    const d = VI.def(s);
    const types = VI.SHAPES.filter(x => !x.hidden && !x.container === !d.container);
    if (ss.length === 1) html += `<div class="fp-shape">${VI.shapeThumb(s.type, 40, 30)}<div><b>${esc(d.name)}</b><small>${esc(d.cat)}</small></div></div>`;
    if (s.type !== 'image') html += sec('Forma', row('Alterar forma', sel('type', s.type, types.map(x => [x.type, x.cat + ' · ' + x.name]))) + (['roundrect', 'orgcard', 'orgexec', 'process'].includes(s.type) ? row('Cantos', num('radius', VI.toMm(s.radius ?? 10), .5, 0, 100, 'mm')) : ''), fpOpen.forma ?? false);
    if (s.type !== 'image') html += sec('Preenchimento',
      row('Tipo', sel('grad', s.fill === 'none' ? 'nofill' : s.grad || 'none', [['nofill', 'Sem preenchimento'], ['none', 'Sólido'], ['linear', 'Gradiente vertical'], ['h', 'Gradiente horizontal'], ['radial', 'Gradiente radial']])) +
      (s.fill !== 'none' ? row('Cor', color('fill', s.fill)) : '') + (s.fill !== 'none' && s.grad !== 'none' ? row('Cor 2', color('fill2', s.fill2)) : '') +
      (s.fill !== 'none' && s.grad === 'h' ? `<div class="fp-grid">${row('Cor 1 até', num('gs0', Math.round((s.gs?.[0] ?? 0) * 100), 1, 0, 100, '%'))}${row('Cor 2 desde', num('gs1', Math.round((s.gs?.[1] ?? 1) * 100), 1, 0, 100, '%'))}</div>` : '') +
      (d.container || s.type === 'orgpos' ? row('Destaque', color('accent', s.accent || VI.theme().fill2)) : '') +
      row('Transparência', `<input type="range" data-k="opacity" min="0" max="100" value="${Math.round((1 - (s.opacity ?? 1)) * 100)}">`), fpOpen.fill ?? true);
    html += sec('Linha',
      row('Cor', `${color('stroke', s.stroke)}<button class="mini-btn" data-set="stroke:none" title="Sem linha">∅</button>`) + row('Espessura', num('swpt', VI.toPt(s.sw || 0), .25, 0, 30, 'pt')) + row('Traço', sel('dash', s.dash || 'solid', [...DASHES, ['double', 'Dupla']])) + chk('shadow', s.shadow, 'Sombra'), fpOpen.line ?? true);
    if (s.type !== 'image') html += sec('Texto',
      row('Letra', sel('font', s.font, FONTS.map(f => [f, f]))) + row('Tamanho', num('fspt', VI.toPt(s.fs).toFixed(1), .5, 3, 200, 'pt')) + row('Cor', color('fc', s.fc)) +
      `<div class="fp-btns"><button data-cmd="bold" class="${ss.every(x => VI.allRuns(x, 'bold')) ? 'active' : ''}"><b>N</b></button><button data-cmd="italic" class="${ss.every(x => VI.allRuns(x, 'italic')) ? 'active' : ''}"><i>I</i></button><button data-cmd="underline" class="${ss.every(x => VI.allRuns(x, 'underline')) ? 'active' : ''}"><u>S</u></button><span class="sp"></span>` +
      ['left', 'center', 'right'].map(a => `<button data-cmd="alignText" data-arg="${a}" class="${s.align === a ? 'active' : ''}">${VI.icon({ left: 'alLeft', center: 'alCenter', right: 'alRight' }[a], 15)}</button>`).join('') + `</div><div class="fp-btns">` +
      ['top', 'middle', 'bottom'].map(a => `<button data-cmd="vAlign" data-arg="${a}" class="${s.valign === a ? 'active' : ''}">${VI.icon({ top: 'vTop', middle: 'vMid', bottom: 'vBot' }[a], 15)}</button>`).join('') + `<span class="sp"></span><button data-cmd="fitText" title="Ajustar altura ao texto">${VI.icon('fitText', 15)}</button></div>` +
      row('Margem', num('padmm', VI.toMm(s.pad ?? 5), .25, 0, 50, 'mm')) + row('Entrelinha', num('lh', s.lh ?? 1.2, .05, .8, 3, '×')), fpOpen.text ?? true);
    if (ss.length === 1) html += VI.simFormatSection(s);
    if (ss.length === 1) html += sec('Tamanho e posição',
      `<div class="fp-grid">${row('X', num('xmm', VI.toMm(s.x), .5, '', '', 'mm'))}${row('Y', num('ymm', VI.toMm(s.y), .5, '', '', 'mm'))}${row('Largura', num('wmm', VI.toMm(s.w), .5, 1, '', 'mm'))}${row('Altura', num('hmm', VI.toMm(s.h), .5, 1, '', 'mm'))}</div>` +
      row('Ângulo', num('rot', VI.r2(s.rot || 0), 1, -360, 360, '°')) + chk('locked', s.locked, 'Bloquear posição e tamanho') + (s.type === 'image' ? chk('stretch', s.stretch, 'Esticar imagem') : ''), fpOpen.size ?? true);
    if (ss.length === 1) {
      const entries = Object.entries(s.data || {});
      html += sec('Dados da forma', `<table class="fp-data">${entries.map(([k, v]) => `<tr><td><input data-dk="${esc(k)}" class="dk" value="${esc(k)}"></td><td><input data-dv="${esc(k)}" value="${esc(v)}"></td><td><button class="mini-btn" data-ddel="${esc(k)}" title="Remover">×</button></td></tr>`).join('')}</table><button class="fp-add" data-dadd="1">＋ Adicionar campo</button>`, fpOpen.data ?? !!entries.length);
    }
  } else if (c) {
    $('fpTitle').textContent = cs.length > 1 ? `Formatar ${cs.length} conectores` : 'Formatar conector';
    html += sec('Linha', row('Cor', color('stroke', c.stroke)) + row('Espessura', num('swpt', VI.toPt(c.sw), .25, 0, 30, 'pt')) + row('Traço', sel('dash', c.dash || 'solid', DASHES)) +
      row('Percurso', sel('route', c.route || '', [['', 'Predefinição da página'], ['orth', 'Ângulo reto'], ['straight', 'Linha reta'], ['curve', 'Curvo']])) + chk('round', c.round, 'Cantos arredondados') +
      `<button class="fp-add" data-cmd="resetRoute">Repor percurso automático</button>`, true);
    html += sec('Setas', row('Início', sel('as', c.as || 'none', ARROWS)) + row('Fim', sel('ae', c.ae || 'none', ARROWS)) + row('Tamanho', sel('asz', c.asz || 1, [[.7, 'Pequeno'], [1, 'Médio'], [1.4, 'Grande'], [2, 'Muito grande']])) + `<button class="fp-add" data-cmd="reverseConn">⇄ Inverter sentido</button>`, true);
    html += sec('Rótulo', `<textarea data-k="label" rows="2" placeholder="Texto na ligação (duplo clique na linha)">${esc(c.label || '')}</textarea>` + row('Tamanho', num('fspt', VI.toPt(c.fs || VI.fromPt(8)).toFixed(1), .5, 3, 100, 'pt')) + row('Cor', color('fc', c.fc || '#222222')) + row('Posição', `<input type="range" data-k="lp" min="0" max="100" value="${Math.round((c.lp ?? .5) * 100)}">`), true);
    if (cs.length === 1) {
      const na = c.a.s ? VI.plainText(VI.byId(c.a.s) || {}).split('\n')[0] : '(solto)', nb = c.b.s ? VI.plainText(VI.byId(c.b.s) || {}).split('\n')[0] : '(solto)';
      html += sec('Ligações', `<p class="fp-note">De: <b>${esc(na || '(sem texto)')}</b><br>Para: <b>${esc(nb || '(sem texto)')}</b><br><span class="muted">Arraste as pontas para ligar a outra forma. Ponta verde = colada.</span></p>`, true);
    }
  } else {
    $('fpTitle').textContent = 'Página';
    const pg = VI.page(), ps = VI.pageSize(pg);
    html += sec('Página', row('Nome', `<input type="text" data-pk="name" value="${esc(pg.name)}">`) + row('Tamanho', sel('psize', pg.size, Object.entries(SIZES))) +
      (pg.size === 'custom' ? `<div class="fp-grid">${row('Largura', `<span class="fp-num"><input type="number" data-pk="cw" value="${VI.r2(pg.cw)}" min="20" step="1"><em>mm</em></span>`)}${row('Altura', `<span class="fp-num"><input type="number" data-pk="ch" value="${VI.r2(pg.ch)}" min="20" step="1"><em>mm</em></span>`)}</div>` : row('Orientação', sel('porient', pg.orient, [['landscape', 'Horizontal'], ['portrait', 'Vertical']]))) +
      row('Fundo', `<input type="color" data-pk="bg" value="${VI.isHex(pg.bg) ? pg.bg : '#ffffff'}">`) + row('Conectores', sel('pconn', pg.connStyle || 'orth', [['orth', 'Ângulo reto'], ['straight', 'Linha reta'], ['curve', 'Curvo']])) +
      `<p class="fp-note muted">${ps.mmW} × ${ps.mmH} mm · ${pg.shapes.length} formas · ${pg.conns.length} conectores</p>`, true);
    html += sec('Dicas', `<ul class="fp-tips"><li>Arraste formas do painel <b>Formas</b> para a página.</li><li>Passe o rato sobre uma forma e clique nas <b>setas azuis</b> para criar e ligar a próxima forma.</li><li><b>Duplo clique</b> numa forma ou linha para escrever — ou clique outra vez numa forma já selecionada.</li><li>Ferramenta <b>Conector</b> (Ctrl+3): arraste de uma forma para outra.</li><li><b>Ctrl + roda</b>: zoom · <b>Espaço + arrastar</b>: mover a vista.</li><li>Shift ao rodar: passos de 15°; Alt ao arrastar: sem ajuste.</li></ul>`, fpOpen.tips ?? true);
  }
  $('fpBody').innerHTML = html;
};
$('fpBody').addEventListener('toggle', e => { const s = e.target.closest('details'); if (!s) return; const k = { Forma: 'forma', Preenchimento: 'fill', Linha: 'line', Texto: 'text', 'Tamanho e posição': 'size', 'Dados da forma': 'data', Dicas: 'tips' }[s.querySelector('summary').textContent]; if (k) { fpOpen[k] = s.open; localStorage.setItem('visiq.fp', JSON.stringify(fpOpen)); } }, true);

const applyField = el => {
  const k = el.dataset.k, ss = VI.selShapes(), cs = VI.selConns();
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'number' && !isFinite(+v)) return;
  switch (k) {
    case 'type': {
      VI.commit(); ss.forEach(s => { if (s.type === 'image') return; const d = VI.SHAPE[v]; s.type = v; if (d.kind === 'icon') { s.w = d.w; s.h = d.h; } }); VI.changed(); return;
    }
    case 'grad': if (v === 'nofill') return VI.setProp('fill', 'none'); VI.commit(); ss.forEach(s => { if (s.fill === 'none') s.fill = VI.theme().fill; s.grad = v; }); VI.changed(); return;
    case 'opacity': return VI.setProp('opacity', VI.r2(1 - v / 100));
    case 'gs0': case 'gs1': { VI.commit(); ss.forEach(s => { const g = Array.isArray(s.gs) ? [...s.gs] : [0, 1]; g[k === 'gs0' ? 0 : 1] = VI.clamp(+v / 100, 0, 1); s.gs = g; }); VI.changed(); return; }
    case 'swpt': return VI.setProp('sw', VI.r2(VI.fromPt(+v)));
    case 'fspt': return VI.setProp('fs', VI.r2(VI.fromPt(+v)));
    case 'padmm': return VI.setProp('pad', +v * VI.UPM);
    case 'radius': return VI.setProp('radius', +v * VI.UPM);
    case 'lh': return VI.setProp('lh', VI.clamp(+v, .8, 3));
    case 'xmm': case 'ymm': case 'wmm': case 'hmm': {
      const s = ss[0]; if (!s) return; if (s.locked) return VI.toast('Forma bloqueada');
      VI.commit(); s[k[0]] = Math.max(k[0] === 'w' || k[0] === 'h' ? 1 : -1e5, +v * VI.UPM); VI.changed(); return;
    }
    case 'rot': VI.commit(); ss.forEach(s => { if (!s.locked) s.rot = ((+v % 360) + 360) % 360; }); VI.changed(); return;
    case 'route': case 'as': case 'ae': case 'asz': case 'round': case 'lp': case 'label': {
      if (k === 'asz') v = +v; if (k === 'lp') v = +v / 100; if (k === 'route') v = v || null;
      VI.commit(); cs.forEach(c => { c[k] = v; if (k === 'route') c.mid = null; }); VI.changed(); return;
    }
    default: return VI.setProp(k, v);
  }
};
$('fpBody').addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.k) return applyField(el);
  if (el.dataset.pk || ['psize', 'porient', 'pconn'].includes(el.dataset.k)) return;
});
$('fpBody').addEventListener('change', e => {
  const el = e.target, pk = el.dataset.pk; const pg = VI.page();
  if (pk) { VI.commit(); pg[pk] = pk === 'cw' || pk === 'ch' ? VI.clamp(+el.value || 100, 20, 5000) : el.value; VI.changed(); if (pk !== 'name' && pk !== 'bg') VI.zoomFit(); return; }
  if (el.dataset.dv !== undefined) { const s = VI.selShapes()[0]; if (!s) return; VI.commit(); s.data[el.dataset.dv] = el.value; VI.changed(); return; }
  if (el.dataset.dk !== undefined) { const s = VI.selShapes()[0]; if (!s) return; const nk = el.value.trim(); if (!nk || nk === el.dataset.dk) return; VI.commit(); const o = {}; for (const [k, v] of Object.entries(s.data)) o[k === el.dataset.dk ? nk : k] = v; s.data = o; VI.changed(); return; }
}, true);
// seletores da página usam data-k no painel
$('fpBody').addEventListener('change', e => {
  const k = e.target.dataset.k; if (!['psize', 'porient', 'pconn'].includes(k)) return;
  e.stopImmediatePropagation();
  if (k === 'psize') { if (e.target.value === 'custom') { const ps = VI.pageSize(); VI.commit(); Object.assign(VI.page(), { size: 'custom', cw: ps.mmW, ch: ps.mmH }); VI.changed(); } else C.pageSize(e.target.value); }
  if (k === 'porient') C.orient(e.target.value);
  if (k === 'pconn') { $('pgConnStyle').value = e.target.value; $('pgConnStyle').onchange(); }
}, true);
$('fpBody').addEventListener('click', e => {
  const b = e.target.closest('[data-set],[data-ddel],[data-dadd]'); if (!b) return;
  if (b.dataset.set) { const [k, v] = b.dataset.set.split(':'); VI.setProp(k, v); }
  const s = VI.selShapes()[0];
  if (b.dataset.ddel && s) { VI.commit(); delete s.data[b.dataset.ddel]; VI.changed(); }
  if (b.dataset.dadd && s) { VI.commit(); let n = 1; while (s.data['Campo ' + n] !== undefined) n++; s.data['Campo ' + n] = ''; fpOpen.data = true; VI.changed(); }
});
C.resetRoute = () => { VI.commit(); VI.selConns().forEach(c => { c.mid = null; c.a.p = c.a.s ? null : c.a.p; c.b.p = c.b.s ? null : c.b.p; }); VI.changed(); };
C.reverseConn = () => { VI.commit(); VI.selConns().forEach(c => { [c.a, c.b] = [c.b, c.a]; [c.as, c.ae] = [c.ae, c.as]; }); VI.changed(); };

/* ---------- separadores de páginas ---------- */
const renderPages = () => {
  if (!S.doc) return;
  $('pageTabs').innerHTML = S.doc.pages.map((p, i) => `<button class="ptab ${i === S.pageIndex ? 'active' : ''}" data-page="${i}" draggable="true" title="${esc(p.name)} — duplo clique para mudar o nome">${esc(p.name)}</button>`).join('');
  $('stPage').textContent = `Página ${S.pageIndex + 1} de ${S.doc.pages.length}`;
};
$('pageTabs').addEventListener('click', e => { const t = e.target.closest('[data-page]'); if (t && +t.dataset.page !== S.pageIndex) VI.switchPage(+t.dataset.page); });
$('pageTabs').addEventListener('dblclick', e => { const t = e.target.closest('[data-page]'); if (t) C.renamePage(+t.dataset.page); });
$('pageTabs').addEventListener('contextmenu', e => {
  const t = e.target.closest('[data-page]'); if (!t) return; e.preventDefault();
  const i = +t.dataset.page; if (i !== S.pageIndex) VI.switchPage(i);
  showMenu(e.clientX, e.clientY - 150, [['Inserir página', 'newPage'], ['Duplicar página', 'dupPage'], ['Mudar o nome…', 'renamePage', i], ['-'], ['Mover para a esquerda', 'movePage', -1], ['Mover para a direita', 'movePage', 1], ['-'], ['Eliminar página', 'deletePage', i]]);
});
let dragPage = null;
$('pageTabs').addEventListener('dragstart', e => { dragPage = +e.target.dataset.page; });
$('pageTabs').addEventListener('dragover', e => e.preventDefault());
$('pageTabs').addEventListener('drop', e => { e.preventDefault(); const t = e.target.closest('[data-page]'); if (!t || dragPage == null) return; const to = +t.dataset.page; if (to === dragPage) return; VI.commit(); const [p] = S.doc.pages.splice(dragPage, 1); S.doc.pages.splice(to, 0, p); S.pageIndex = to; dragPage = null; VI.changed(true); VI.emit('page'); });

C.newPage = name => {
  VI.finishEdit(true); VI.commit();
  const base = VI.page();
  let n = S.doc.pages.length + 1; while (S.doc.pages.some(p => p.name === 'Página-' + n)) n++;
  S.doc.pages.splice(S.pageIndex + 1, 0, VI.newPage(typeof name === 'string' && name ? name : 'Página-' + n, base));
  VI.changed(true); VI.switchPage(S.pageIndex + 1);
};
C.dupPage = () => {
  VI.finishEdit(true); VI.commit();
  const p = VI.copy(VI.page()); p.id = VI.uid('p'); p.name = p.name + ' (cópia)';
  S.doc.pages.splice(S.pageIndex + 1, 0, p); VI.changed(true); VI.switchPage(S.pageIndex + 1);
};
C.renamePage = i => {
  i = i == null ? S.pageIndex : +i;
  const p = S.doc.pages[i]; VI.prompt('Mudar o nome da página', 'Nome', p.name, v => { if (!v.trim()) return; VI.commit(); p.name = v.trim().slice(0, 100); VI.changed(true); VI.emit('page'); });
};
C.deletePage = i => {
  i = i == null ? S.pageIndex : +i;
  if (S.doc.pages.length < 2) return VI.toast('O desenho precisa de pelo menos uma página');
  const p = S.doc.pages[i];
  VI.confirm(`Eliminar a página «${p.name}»?`, `A página e as suas ${p.shapes.length} formas serão removidas. Pode desfazer com Ctrl+Z.`, 'Eliminar', () => { VI.commit(); S.doc.pages.splice(i, 1); VI.changed(true); VI.switchPage(Math.min(i, S.doc.pages.length - 1)); });
};
C.movePage = d => { const i = S.pageIndex, j = i + +d; if (j < 0 || j >= S.doc.pages.length) return; VI.commit(); const a = S.doc.pages; [a[i], a[j]] = [a[j], a[i]]; S.pageIndex = j; VI.changed(true); VI.emit('page'); };
C.prevPage = () => VI.switchPage(S.pageIndex - 1);
C.nextPage = () => VI.switchPage(S.pageIndex + 1);

/* ---------- barra de estado / zoom ---------- */
const z2s = z => Math.round(50 + Math.log2(z) * 50 / 4); const s2z = v => 2 ** ((v - 50) * 4 / 50);
$('zoomSlider').oninput = () => VI.zoomAt(s2z(+$('zoomSlider').value));
VI.on('view', () => { $('zoomPct').textContent = Math.round(S.view.z * 100 * VI.UPM / 3.78) + '%'; $('zoomSlider').value = z2s(S.view.z); });
VI.on('pointer', p => {
  if (!p) return;
  $('stPos').textContent = `X ${VI.toMm(p.x).toFixed(1)} · Y ${VI.toMm(p.y).toFixed(1)} mm`;
  if (S.opts.rulers) { $('rulerMarkX').style.transform = `translateX(${Math.round(p.x * S.view.z + S.view.x)}px)`; $('rulerMarkY').style.transform = `translateY(${Math.round(p.y * S.view.z + S.view.y)}px)`; }
});
const statusSel = () => {
  const ss = VI.selShapes(), cs = VI.selConns();
  if (ss.length === 1) { const s = ss[0]; $('stSel').textContent = `Largura ${VI.toMm(s.w).toFixed(1)} · Altura ${VI.toMm(s.h).toFixed(1)} mm · Ângulo ${VI.r2(s.rot || 0)}°`; }
  else if (ss.length || cs.length) $('stSel').textContent = `${ss.length} forma(s), ${cs.length} conector(es) selecionados`;
  else $('stSel').textContent = `${VI.shapes().length} formas · ${VI.conns().length} conectores`;
};
C.zoomIn = () => VI.zoomAt(S.view.z * 1.25);
C.zoomOut = () => VI.zoomAt(S.view.z / 1.25);
C.zoomFit = () => VI.zoomFit();
C.zoomWidth = () => VI.zoomWidth();
C.zoom100 = () => VI.zoomAt(3.78 / VI.UPM); // 100% = tamanho real no ecrã (96 ppp)
C.zoomSel = () => { const ss = VI.selShapes(); if (!ss.length) return VI.zoomFit(); VI.zoomToBox(VI.unionBox(ss), 80); };

/* panorâmica: clicar/arrastar */
const miniNav = e => { const m = VI.miniMap; if (!m) return; const r = $('minimap').getBoundingClientRect(), wx = m.b.x + (e.clientX - r.left - m.ox) / m.sc, wy = m.b.y + (e.clientY - r.top - m.oy) / m.sc; S.view.x = $('work').clientWidth / 2 - wx * S.view.z; S.view.y = $('work').clientHeight / 2 - wy * S.view.z; VI.applyView(); VI.renderOverlay(); };
$('minimap').addEventListener('pointerdown', e => { e.stopPropagation(); miniNav(e); const mv = ev => miniNav(ev), up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });

/* ---------- estado de gravação ---------- */
VI.on('saving', () => { $('saveState').textContent = 'A guardar…'; $('saveState').className = 'tb-save'; });
VI.on('saved', d => { $('saveState').textContent = 'Guardado neste navegador · ' + d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }); $('saveState').className = 'tb-save ok'; });
VI.on('saveError', () => { $('saveState').textContent = 'Sem gravação automática — use Guardar'; $('saveState').className = 'tb-save warn'; });

/* ---------- menu de contexto ---------- */
function showMenu(x, y, items) {
  const m = $('ctxMenu');
  m.innerHTML = items.map(it => it[0] === '-' ? '<hr>' : `<button data-cmd="${it[1]}" ${it[2] != null ? `data-arg="${esc(it[2])}"` : ''} ${it[3] ? 'disabled' : ''}>${it[4] ? VI.icon(it[4], 15) : '<span class="ni"></span>'}${esc(it[0])}${it[5] ? `<kbd>${it[5]}</kbd>` : ''}</button>`).join('');
  m.hidden = false;
  const r = m.getBoundingClientRect();
  m.style.left = Math.min(x, innerWidth - r.width - 6) + 'px'; m.style.top = Math.max(6, Math.min(y, innerHeight - r.height - 6)) + 'px';
}
VI.showContextMenu = (x, y, kind) => {
  const ss = VI.selShapes(), one = ss.length === 1;
  const clip = !S.clipboard;
  if (kind === 'shape') showMenu(x, y, [
    ['Editar texto', 'editText', null, !one, 'edit', 'F2'], ['-'],
    ['Cortar', 'cut', null, false, 'cut', 'Ctrl+X'], ['Copiar', 'copy', null, false, 'copy', 'Ctrl+C'], ['Colar', 'paste', null, clip, 'paste', 'Ctrl+V'], ['Duplicar', 'duplicate', null, false, 'pages', 'Ctrl+D'], ['-'],
    ['Trazer para a frente', 'front', null, false, 'front', 'Ctrl+Shift+F'], ['Enviar para trás', 'back', null, false, 'back', 'Ctrl+Shift+B'],
    ss.some(s => s.group) ? ['Desagrupar', 'ungroup', null, false, 'ungroup', 'Ctrl+Shift+G'] : ['Agrupar', 'group', null, ss.length < 2, 'group', 'Ctrl+G'],
    [ss.some(s => !s.locked) ? 'Bloquear' : 'Desbloquear', 'lock', null, false, 'lock'], ['-'],
    ['Pincel de formatação', 'formatPainter', null, !one, 'brush'], ['Ajustar ao texto', 'fitText', null, false, 'fitText'], ['Dados da forma…', 'shapeData', null, !one, 'data'], ['-'],
    ['Eliminar', 'delete', null, false, 'trash', 'Delete'],
  ]);
  else if (kind === 'conn') showMenu(x, y, [
    ['Editar rótulo', 'editText', null, false, 'edit', 'F2'], ['-'],
    ['Ângulo reto', 'connRoute', 'orth', false, 'connector'], ['Linha reta', 'connRoute', 'straight', false, 'line'], ['Curvo', 'connRoute', 'curve', false, 'rotR'], ['Repor percurso', 'resetRoute', null, false, 'rot0'], ['Inverter sentido', 'reverseConn', null, false, 'flipH'], ['-'],
    ['Copiar', 'copy', null, false, 'copy'], ['Pincel de formatação', 'formatPainter', null, false, 'brush'], ['Eliminar', 'delete', null, false, 'trash', 'Delete'],
  ]);
  else showMenu(x, y, [
    ['Colar', 'paste', null, clip, 'paste', 'Ctrl+V'], ['Selecionar tudo', 'selectAll', null, false, 'selAll', 'Ctrl+A'], ['-'],
    ['Inserir imagem…', 'insertImage', null, false, 'image'], ['Inserir página', 'newPage', null, false, 'page'], ['-'],
    ['Ajustar à janela', 'zoomFit', null, false, 'fitPage', 'Ctrl+Shift+W'], ['Configurar página…', 'pageSetup', null, false, 'landscape'],
  ]);
};
C.editText = () => { const s = VI.selShapes()[0], c = VI.selConns()[0]; if (s) VI.beginEdit(s.id); else if (c) VI.beginLabelEdit(c.id); };
C.connRoute = r => { VI.commit(); VI.selConns().forEach(c => { c.route = r; c.mid = null; }); VI.changed(); };
C.pageSetup = () => { VI.clearSelection(); C.togglePane('format', true); };
C.tool = t => VI.setTool(t);

/* ---------- diálogos ---------- */
VI.modal = (title, body, foot = '<button class="primary" data-cmd="closeModal">Fechar</button>', wide = false) => {
  $('modalTitle').textContent = title; $('modalBody').innerHTML = body; $('modalFoot').innerHTML = foot;
  $('modal').hidden = false; $('modal').querySelector('.modal-card').classList.toggle('wide', wide);
  VI.fillIcons($('modal'));
  setTimeout(() => $('modal').querySelector('input,textarea,select,button.primary')?.focus(), 30);
};
C.closeModal = () => { $('modal').hidden = true; $('modalBody').innerHTML = ''; };
$('modal').addEventListener('pointerdown', e => { if (e.target === $('modal')) C.closeModal(); });
VI.prompt = (title, label, value, fn) => {
  VI.modal(title, `<label class="fld">${esc(label)}<input id="promptIn" value="${esc(value)}"></label>`, `<button data-cmd="closeModal">Cancelar</button><button class="primary" id="promptOk">OK</button>`);
  const ok = () => { const v = $('promptIn').value; C.closeModal(); fn(v); };
  $('promptOk').onclick = ok; $('promptIn').onkeydown = e => { if (e.key === 'Enter') ok(); };
  setTimeout(() => $('promptIn').select(), 40);
};
VI.confirm = (title, text, okLabel, fn) => {
  VI.modal(title, `<p>${esc(text)}</p>`, `<button data-cmd="closeModal">Cancelar</button><button class="primary danger" id="confOk">${esc(okLabel)}</button>`);
  $('confOk').onclick = () => { C.closeModal(); fn(); };
};

C.exportDialog = () => {
  VI.cmd('closeBackstage');
  VI.modal('Exportar', `<div class="exp-grid">
    <button class="exp" data-exp="pdf">${VI.icon('page', 30)}<b>PDF / Imprimir</b><small>Tamanho real da página, todas as páginas</small></button>
    <button class="exp" data-exp="png">${VI.icon('image', 30)}<b>Imagem PNG</b><small>Para Word, PowerPoint, e-mail</small></button>
    <button class="exp" data-exp="svg">${VI.icon('export', 30)}<b>SVG vetorial</b><small>Qualidade máxima, editável</small></button>
    <button class="exp" data-exp="json">${VI.icon('save', 30)}<b>Projeto (.json)</b><small>Para voltar a editar</small></button>
    <button class="exp" data-exp="csv">${VI.icon('table', 30)}<b>Relatório CSV</b><small>Formas, textos e dados (Excel)</small></button>
  </div>
  <div class="exp-opts"><label class="chk"><input type="checkbox" id="expAll" ${S.doc.pages.length > 1 ? 'checked' : ''}>Todas as páginas (${S.doc.pages.length})</label>
  <label>Resolução PNG <select id="expDpi"><option value="96">96 ppp (ecrã)</option><option value="150">150 ppp</option><option value="200" selected>200 ppp</option><option value="300">300 ppp (impressão)</option></select></label></div>`);
  $('modalBody').querySelectorAll('[data-exp]').forEach(b => b.onclick = () => { const all = $('expAll').checked, dpi = +$('expDpi').value; C.closeModal(); VI.exportFile(b.dataset.exp, { all, dpi }); });
};
C.print = () => { VI.cmd('closeBackstage'); VI.print(S.doc.pages); };
C.save = () => { VI.cmd('closeBackstage'); VI.saveFile(); };
C.saveAs = () => {
  VI.prompt('Guardar uma cópia', 'Nome da cópia', S.doc.title + ' (cópia)', v => {
    const d = VI.copy(S.doc); d.id = VI.uid('d'); d.title = v.trim() || d.title; d.created = d.updated = new Date().toISOString();
    VI.openDoc(d); VI.cmd('closeBackstage'); VI.toast('Cópia criada e aberta');
  });
};
C.openFile = () => $('fileInput').click();
$('fileInput').onchange = () => { const f = $('fileInput').files[0]; $('fileInput').value = ''; VI.importFile(f); };
C.importVsdx = () => { $('fileInput').accept = '.vsdx'; $('fileInput').click(); setTimeout(() => $('fileInput').accept = '.json,.html,.htm,.vsdx,.csv,.tsv,.txt,.png,.jpg,.jpeg,.webp,.svg,.gif', 500); };
C.insertImage = () => $('imageInput').click();
$('imageInput').onchange = () => { const f = $('imageInput').files[0]; $('imageInput').value = ''; if (f) VI.insertImageFile(f); };
C.insertShape = t => VI.insertShapeAt(t, VI.viewCenter());
C.insertLine = a => VI.insertShapeAt(a === 'none' ? '@line' : '@arrow', VI.viewCenter());

C.csvDialog = (text) => {
  VI.cmd('closeBackstage');
  VI.modal('Criar organigrama a partir de uma lista', `<p>Cole uma tabela (Excel, CSV) ou carregue um ficheiro. Colunas: <code>id</code>, <code>superior</code> (id do chefe), <code>funcao</code>, <code>nome</code> e outras (ficam como Dados da forma).</p>
    <textarea id="csvText" rows="10" spellcheck="false" placeholder="id;superior;funcao;nome&#10;1;;Gerência;Manuela Marcelino&#10;2;1;Direção Operacional;Ognen Andreevski&#10;3;2;Chefe de Base;Marko Jevtic">${esc(typeof text === 'string' ? text : '')}</textarea>
    <div class="exp-opts"><label class="chk"><input type="checkbox" id="csvNew" checked>Criar numa página nova</label><label>Esquema <select id="csvLayout"><option value="horizontal">Horizontal</option><option value="compact" selected>Compacto (subordinados em coluna)</option></select></label></div>`,
    `<button id="csvFile">Carregar ficheiro…</button><span class="sp"></span><button data-cmd="closeModal">Cancelar</button><button class="primary" id="csvGo">Criar organigrama</button>`, true);
  $('csvFile').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.tsv,.txt'; i.onchange = async () => { if (i.files[0]) $('csvText').value = await i.files[0].text(); }; i.click(); };
  $('csvGo').onclick = () => {
    try {
      const lay = $('csvLayout').value, r = VI.csvToOrg($('csvText').value, $('csvNew').checked);
      C.closeModal();
      const keep = $('layoutSel').checked; $('layoutSel').checked = true; C.layoutOrg(lay); $('layoutSel').checked = keep;
      const B = VI.unionBox(VI.selShapes()), ps = VI.pageSize();
      if (B && (B.w > ps.w - 40 || B.h > ps.h - 40)) C.fitDrawing(); else C.centerPage();
      VI.zoomFit(); VI.toast(`${r.count} caixas criadas${r.missing ? ` · ${r.missing} superiores não encontrados` : ''}`);
    } catch (e) { VI.toast('Lista: ' + e.message, 5000); }
  };
};
C.dataReport = () => { VI.download(VI.shapeReport(), (S.doc.title || 'desenho').replace(/[\\/:*?"<>|]/g, '') + ' - formas.csv', 'text/csv;charset=utf-8'); VI.toast('Relatório CSV descarregado'); };
C.shapeData = () => {
  const s = VI.selShapes()[0]; if (!s) return VI.toast('Selecione uma forma');
  fpOpen.data = true; C.togglePane('format', true); renderFormat();
  setTimeout(() => $('fpBody').querySelector('details:last-of-type')?.scrollIntoView({ behavior: 'smooth' }), 50);
};
C.stats = () => {
  const d = S.doc, sh = d.pages.reduce((a, p) => a + p.shapes.length, 0), cn = d.pages.reduce((a, p) => a + p.conns.length, 0);
  const types = {}; d.pages.forEach(p => p.shapes.forEach(s => { const n = VI.def(s).name; types[n] = (types[n] || 0) + 1; }));
  VI.modal('Estatísticas do desenho', `<table class="tbl"><tr><td>Páginas</td><td>${d.pages.length}</td></tr><tr><td>Formas</td><td>${sh}</td></tr><tr><td>Conectores</td><td>${cn}</td></tr><tr><td>Imagens incorporadas</td><td>${Object.keys(d.assets).length}</td></tr></table><h3>Por tipo de forma</h3><table class="tbl">${Object.entries(types).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}</table>`);
};
/* procurar */
let findIdx = -1, findQ = '';
C.find = () => { $('findBox').focus(); $('findBox').select(); };
const findNext = q => {
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  q = norm(q.trim()); if (!q) return;
  const hits = [];
  S.doc.pages.forEach((p, pi) => { p.shapes.forEach(s => { if (norm(VI.plainText(s) + ' ' + Object.values(s.data || {}).join(' ')).includes(q)) hits.push([pi, s.id]); }); p.conns.forEach(c => { if (norm(c.label || '').includes(q)) hits.push([pi, c.id]); }); });
  if (!hits.length) return VI.toast('Sem resultados para «' + $('findBox').value + '»');
  if (q !== findQ) { findQ = q; findIdx = -1; }
  findIdx = (findIdx + 1) % hits.length;
  const [pi, id] = hits[findIdx];
  if (pi !== S.pageIndex) { S.pageIndex = pi; VI.emit('page'); }
  S.sel = new Set([id]); VI.selectionChanged();
  const s = VI.byId(id); if (s) VI.zoomToBox({ x: s.x - 150, y: s.y - 100, w: s.w + 300, h: s.h + 200 });
  VI.toast(`Resultado ${findIdx + 1} de ${hits.length}`, 1800);
};
$('findBox').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); findNext($('findBox').value); } if (e.key === 'Escape') { $('findBox').value = ''; $('canvas').focus(); } };
C.replaceDialog = () => {
  VI.modal('Substituir texto', `<label class="fld">Procurar<input id="rFind"></label><label class="fld">Substituir por<input id="rRep"></label><label class="chk"><input type="checkbox" id="rAll" checked>Em todas as páginas</label>`, `<button data-cmd="closeModal">Cancelar</button><button class="primary" id="rGo">Substituir tudo</button>`);
  $('rGo').onclick = () => {
    const f = $('rFind').value, r = $('rRep').value; if (!f) return;
    VI.commit(); let n = 0;
    const pages = $('rAll').checked ? S.doc.pages : [VI.page()];
    pages.forEach(p => { p.shapes.forEach(s => (s.text || []).forEach(pp => pp.r.forEach(run => { if (run.t.includes(f)) { n += run.t.split(f).length - 1; run.t = run.t.split(f).join(r); } }))); p.conns.forEach(c => { if (c.label?.includes(f)) { n += c.label.split(f).length - 1; c.label = c.label.split(f).join(r); } }); });
    C.closeModal(); VI.changed(); VI.toast(`${n} substituição(ões)`);
  };
};
C.help = () => VI.modal('Ajuda — Visio ISQAPAVE', `<div class="help">
  <h3>Começar</h3><ul><li>Arraste formas do painel <b>Formas</b> (à esquerda) para a página, ou clique numa forma para a inserir ao centro.</li><li>Passe o rato sobre uma forma: aparecem <b>setas azuis</b>. Clique numa seta para criar a forma seguinte já ligada (ideal para organigramas e fluxogramas). Arraste a seta até outra forma para as ligar.</li><li><b>Duplo clique</b> numa forma (ou clique outra vez numa forma já selecionada) para escrever. Selecione parte do texto e use N / I / S ou a cor para formatar só esse trecho.</li><li>Com uma forma selecionada pode simplesmente começar a escrever.</li></ul>
  <h3>Conectores</h3><ul><li>Ferramenta <b>Conector</b> (Ctrl+3): arraste de uma forma para outra. Largue perto de um ponto ✕ para colar a esse ponto, ou no meio da forma para ligação dinâmica.</li><li>Selecione um conector para mover as pontas, arrastar o losango amarelo (segmento do meio) e escolher setas no painel Formatar.</li></ul>
  <h3>Esquemas elétricos e circuitos</h3><ul><li>Categorias <b>Elétrico básico</b>, <b>Circuitos e lógica</b>, <b>Quadro elétrico e controlo</b> e <b>Instalação elétrica (planta)</b> — símbolos IEC.</li><li>Passe o rato sobre um símbolo: os <b>terminais</b> aparecem como círculos vermelhos. Arraste de um terminal até ao terminal de outro símbolo para desenhar um <b>fio</b> em ângulo reto.</li><li>Use <b>Ponto de junção</b> para derivações e <b>Rodar 90°</b> (Dispor) para orientar símbolos — os fios acompanham. Arraste o losango amarelo de um fio para mudar o percurso.</li><li>Escreva a referência e o valor por baixo do símbolo (ex.: R1 · 470 Ω). Disjuntores e restantes símbolos têm <b>Dados da forma</b> (calibre, curva, poder de corte).</li><li>Modelos em Ficheiro › Novo: <b>Esquema elétrico unifilar</b>, <b>Circuito eletrónico</b> e <b>Circuito lógico</b>.</li></ul>
  <h3>Simulação</h3><ul><li>Separador <b>⚡ Simular</b> › <b>Iniciar simulação</b>: interruptores, botões e disjuntores passam a ser clicáveis; lâmpadas e LED acendem, motores rodam e os aparelhos de medida mostram valores. Veja <b>Como simular</b> e os exemplos no mesmo separador.</li></ul>
  <h3>Organigramas</h3><ul><li><b>Dispor › Organigrama horizontal / compacto</b> organiza automaticamente as caixas ligadas.</li><li><b>Dados › Criar organigrama de lista</b>: cole uma tabela com id, superior, função e nome.</li><li>Abra os projetos do antigo Organigrama Studio (.json ou .html) e ficheiros Visio (.vsdx) em <b>Ficheiro › Abrir</b>.</li></ul>
  <h3>Atalhos</h3><table class="tbl keys">
  <tr><td>Ctrl+Z / Ctrl+Y</td><td>Desfazer / refazer</td></tr><tr><td>Ctrl+C / X / V / D</td><td>Copiar / cortar / colar / duplicar</td></tr>
  <tr><td>Ctrl+G / Ctrl+Shift+G</td><td>Agrupar / desagrupar</td></tr><tr><td>Ctrl+1 / 2 / 3</td><td>Ponteiro / texto / conector</td></tr>
  <tr><td>Ctrl+B / I / U</td><td>Negrito / itálico / sublinhado</td></tr><tr><td>Ctrl+Shift+F / B</td><td>Trazer para a frente / enviar para trás</td></tr>
  <tr><td>Ctrl+S / Ctrl+O / Ctrl+P</td><td>Guardar / abrir / imprimir</td></tr><tr><td>Ctrl+F</td><td>Procurar texto</td></tr>
  <tr><td>Setas (Shift)</td><td>Mover 1 mm (0,25 mm)</td></tr><tr><td>F2 ou Enter</td><td>Editar texto</td></tr>
  <tr><td>Ctrl + roda / Espaço + arrastar</td><td>Zoom / mover vista</td></tr><tr><td>Alt ao arrastar</td><td>Desligar ajuste à grelha e guias</td></tr></table>
  <h3>Gravação</h3><p>Tudo fica guardado automaticamente neste navegador (Ficheiro › Abrir mostra os desenhos guardados). Use <b>Guardar</b> para descarregar o projeto .json e partilhá-lo ou guardar uma cópia de segurança.</p></div>`, undefined, true);

/* ---------- backstage ---------- */
C.backstage = (tab = 'new') => {
  VI.finishEdit(true); $('backstage').hidden = false;
  document.querySelectorAll('[data-bs]').forEach(b => b.classList.toggle('active', b.dataset.bs === tab));
  document.querySelectorAll('[data-bsp]').forEach(p => p.classList.toggle('active', p.dataset.bsp === tab));
  renderBackstage();
};
C.closeBackstage = () => { if (S.doc) $('backstage').hidden = true; };
document.querySelectorAll('[data-bs]').forEach(b => b.onclick = () => C.backstage(b.dataset.bs));
let tplThumbs = null;
const renderBackstage = async () => {
  if (!tplThumbs) {
    tplThumbs = {};
    for (const t of VI.TEMPLATES) { try { const d = t.make(); tplThumbs[t.id] = VI.thumbnail(d.pages[0], d); } catch (e) { console.warn(e); tplThumbs[t.id] = ''; } }
  }
  $('tplGallery').innerHTML = VI.TEMPLATES.map(t => `<button class="tpl" data-tpl="${t.id}"><div class="tpl-img">${tplThumbs[t.id]}</div><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></button>`).join('');
  let list = [];
  try { list = await VI.dbListDocs(); } catch { }
  const item = (r, big) => `<div class="rec" data-open="${r.id}">${big ? `<div class="rec-img">${r.thumb || ''}</div>` : VI.icon('page', 18)}<div class="rec-t"><b>${esc(r.title)}</b><small>${r.pages} página(s) · ${new Date(r.updated).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' })}${r.id === S.doc?.id ? ' · aberto' : ''}</small></div><button class="mini-btn" data-del="${r.id}" title="Eliminar deste navegador">${VI.icon('trash', 15)}</button></div>`;
  $('recentList').innerHTML = list.slice(0, 8).map(r => item(r, false)).join('') || '<p class="muted">Ainda não há desenhos guardados.</p>';
  $('openList').innerHTML = list.map(r => item(r, true)).join('') || '<p class="muted">Ainda não há desenhos guardados neste navegador.</p>';
};
$('backstage').addEventListener('click', async e => {
  const t = e.target.closest('[data-tpl]');
  if (t) { const tpl = VI.TEMPLATES.find(x => x.id === t.dataset.tpl); VI.openDoc(tpl.make()); C.closeBackstage(); VI.toast('Novo desenho: ' + tpl.name); return; }
  const del = e.target.closest('[data-del]');
  if (del) { e.stopPropagation(); const id = del.dataset.del; if (id === S.doc?.id) return VI.toast('Não pode eliminar o desenho aberto'); VI.confirm('Eliminar desenho', 'Remover este desenho do navegador? Esta ação não pode ser desfeita.', 'Eliminar', async () => { await VI.dbDeleteDoc(id); renderBackstage(); }); return; }
  const o = e.target.closest('[data-open]');
  if (o) { try { if (o.dataset.open !== S.doc?.id) await VI.openStored(o.dataset.open); C.closeBackstage(); } catch (err) { VI.toast(err.message); } }
});

/* ---------- simulação ---------- */
C.simToggle = () => { if (S.sim.on) VI.simStop(); else { C.togglePane('format', true); VI.simStart(); } };
C.simReset = () => { if (!S.sim.on) VI.simStart(); VI.simReset(); };
C.simCheck = () => VI.simCheck();
C.simTable = () => { if (!S.sim.on) VI.simStart(); VI.simTableCSV(); };
C.simExample = id => { const t = VI.TEMPLATES.find(x => x.id === id); if (!t) return; VI.openDoc(t.make()); setTimeout(() => { C.togglePane('format', true); VI.simStart(); }, 120); };
C.simHelp = () => VI.modal('Como simular', `<div class="help">
  <h3>Começar</h3><ul><li>Desenhe o circuito com os símbolos das categorias <b>Elétrico básico</b>, <b>Quadro elétrico e controlo</b> ou <b>Circuitos e lógica</b> e ligue os terminais com fios.</li><li>Carregue em <b>Iniciar simulação</b>. O circuito é calculado em tempo real e volta a ser calculado sempre que muda alguma coisa.</li><li>Ou abra um dos <b>Exemplos para testar</b>.</li></ul>
  <h3>O que se pode clicar</h3><ul><li><b>Interruptores, seccionadores e comutadores</b>: ligar/desligar.</li><li><b>Botões de pressão</b> (arranque/paragem): ficam premidos enquanto segura o rato.</li><li><b>Disjuntores</b>: ligar/desligar; se dispararem, clique para rearmar.</li><li><b>Fusíveis fundidos, LED e lâmpadas queimados</b>: clique para substituir.</li><li><b>Entradas lógicas</b>: alternar entre 0 e 1. <b>Potenciómetro</b>: muda a posição do cursor.</li></ul>
  <h3>O que se vê</h3><ul><li>Fios coloridos pela tensão (azul = 0 V, vermelho = tensão máxima) e traços animados no sentido da corrente.</li><li>Lâmpadas e LED acendem com brilho proporcional à potência; motores rodam; bobinas atracadas ficam a laranja.</li><li>Voltímetros, amperímetros e contadores mostram o valor medido. O painel à direita lista eventos e medições de todos os componentes.</li></ul>
  <h3>Regras úteis</h3><ul><li><b>Contactores</b>: a bobina e os contactos NA/NF com a <b>mesma referência</b> (1.ª palavra do texto, ex.: «K1») funcionam juntos — permite auto-retenção.</li><li><b>Proteções</b>: disjuntores e térmicos disparam acima do calibre; fusíveis fundem; LED queimam acima da corrente máxima. Dispara primeiro o mais sobrecarregado.</li><li>Símbolos de uma só ligação (alimentação da rede, cargas, motor trifásico) ligam-se ao neutro/terra implícito — ideal para esquemas unifilares.</li><li>Altere valores (resistência, tensão, potência, calibre…) no painel <b>Formatar › Parâmetros de simulação</b>, ou selecione o componente durante a simulação.</li><li>É um cálculo de regime estacionário: fontes CA usam o valor eficaz; condensadores ficam em aberto. Use para estudo e verificação, não substitui o projeto por um técnico credenciado.</li></ul></div>`, undefined, true);
['simFlow', 'simVolt', 'simLabels'].forEach(id => { const k = { simFlow: 'flow', simVolt: 'volt', simLabels: 'labels' }[id]; $(id).onchange = () => { S.sim.opts[k] = $(id).checked; VI.renderSim(); }; });
let simPaneT = 0;
VI.on('simulated', () => { clearTimeout(simPaneT); simPaneT = setTimeout(renderFormat, 120); });
VI.on('simstate', () => {
  const on = S.sim.on, b = $('simToggle');
  b.innerHTML = `${VI.icon(on ? 'stop' : 'play', 26)}<span>${on ? 'Parar simulação' : 'Iniciar simulação'}</span>`;
  b.classList.toggle('running', on);
  $('stHint').textContent = on ? '⚡ Simulação em curso — clique nos interruptores, botões e disjuntores' : 'Ctrl + roda: zoom · Espaço + arrastar: mover vista';
  renderFormat();
});

/* ---------- ligações a eventos ---------- */
/* a interface (friso, painel de formatação, barra de estado) atualiza no máximo uma vez por fotograma */
let uiRaf = 0, uiPages = false;
const uiSync = pages => {
  uiPages ||= pages;
  if (uiRaf) return;
  uiRaf = requestAnimationFrame(() => { uiRaf = 0; syncRibbon(); renderFormat(); statusSel(); if (uiPages) renderPages(); uiPages = false; VI.drawRulers(); });
};
VI.on('selection', () => uiSync(false));
VI.on('change', () => uiSync(true));
VI.on('page', () => { renderPages(); syncRibbon(); renderFormat(); statusSel(); });
VI.on('doc', () => { renderPages(); syncRibbon(); renderFormat(); statusSel(); thumbCacheReset(); });
VI.on('tool', syncRibbon); VI.on('painter', () => { syncRibbon(); $('canvas').classList.toggle('painter', !!S.painter); });
const thumbCacheReset = () => { for (const k in thumbCache) delete thumbCache[k]; renderStencils(); };
VI.initUI = () => { VI.fillIcons(); renderStencils(); renderPages(); syncRibbon(); renderFormat(); statusSel(); };
})();
