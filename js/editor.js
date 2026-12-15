/* Edição de texto diretamente na forma */
'use strict';
(() => {
const S = VI.state;
const ed = () => $('inlineEditor');

const runHTML = (s, r) => {
  const st = VI.runStyle(s, r);
  return `<span style="font-weight:${st.b ? 700 : 400};font-style:${st.i ? 'italic' : 'normal'};text-decoration:${st.u ? 'underline' : 'none'};font-size:${VI.r2(st.s * S.view.z)}px;color:${st.c}">${VI.esc(r.t)}</span>`;
};

VI.beginEdit = (id, initialChar) => {
  VI.finishEdit(true);
  const s = VI.byId(id);
  if (!s || s.type === 'image' || s.locked) return;
  if (!s.text) s.text = [];
  S.sel = new Set([id]); S.editing = { id, before: JSON.stringify(s.text) };
  const e = ed();
  e.innerHTML = initialChar != null ? `<div>${runHTML(s, { t: initialChar })}</div>` : (s.text.length ? s.text : [{ r: [{ t: '' }] }]).map(p => `<div${p.a ? ` style="text-align:${p.a}"` : ''}>${p.r.filter(r => r.t).map(r => runHTML(s, r)).join('') || '<br>'}</div>`).join('');
  e.style.fontFamily = VI.fontStack(s.font);
  e.style.color = s.fc;
  e.style.textAlign = s.align || 'center';
  e.hidden = false;
  VI.positionEditor();
  VI.requestRender();
  e.focus();
  const range = document.createRange(), sel = getSelection();
  range.selectNodeContents(e);
  if (initialChar != null) range.collapse(false);
  sel.removeAllRanges(); sel.addRange(range);
  VI.emit('selection');
};

VI.beginLabelEdit = id => {
  VI.finishEdit(true);
  const c = VI.connById(id); if (!c) return;
  S.sel = new Set([id]); S.editing = { conn: id, before: c.label || '' };
  const e = ed();
  e.innerHTML = String(c.label || '').split('\n').map(l => `<div>${VI.esc(l) || '<br>'}</div>`).join('');
  e.style.fontFamily = VI.fontStack(c.font || 'Segoe UI'); e.style.color = c.fc || '#222'; e.style.textAlign = 'center';
  e.style.fontSize = (c.fs || VI.fromPt(8)) * S.view.z + 'px';
  e.hidden = false; VI.positionEditor(); VI.requestRender(); e.focus();
  const range = document.createRange(); range.selectNodeContents(e); getSelection().removeAllRanges(); getSelection().addRange(range);
};

VI.positionEditor = () => {
  if (!S.editing) return;
  const e = ed(), z = S.view.z;
  if (S.editing.conn) {
    const c = VI.connById(S.editing.conn); if (!c) return;
    const g = VI.connGeom(c), m = g.curve ? VI.bezierPoint(g.pts, c.lp ?? .5) : VI.polyPoint(g.pts, c.lp ?? .5), p = VI.worldToScreen(m.x, m.y);
    Object.assign(e.style, { left: p.x - 90 + 'px', top: p.y - 18 + 'px', width: '180px', minHeight: '30px', height: 'auto', padding: '4px', justifyContent: 'flex-start' });
    return;
  }
  const s = VI.byId(S.editing.id); if (!s) return;
  const d = VI.def(s); let b = VI.textBox(s);
  if (d.vertical) b = { x: 0, y: 0, w: s.w, h: s.h };
  const tl = VI.toWorld(s, b.x + b.w / 2, b.y + b.h / 2);
  const w = Math.max(b.w * z, 90), h = Math.max(b.h * z, 28);
  const p = VI.worldToScreen(tl.x, tl.y);
  Object.assign(e.style, { left: p.x - w / 2 + 'px', top: p.y - h / 2 + 'px', width: w + 'px', minHeight: h + 'px', height: 'auto', padding: (s.pad ?? 5) * z + 'px', lineHeight: s.lh ?? 1.2, fontSize: s.fs * z + 'px' });
  e.style.justifyContent = s.valign === 'top' ? 'flex-start' : s.valign === 'bottom' ? 'flex-end' : 'center';
};

/* lê o conteúdo editado para parágrafos/runs */
function readRich(s) {
  const root = ed(), z = S.view.z, paras = [];
  let cur = null;
  const newPara = (el) => { cur = { r: [] }; const a = el && el.style && el.style.textAlign; if (a && ['left', 'center', 'right'].includes(a) && a !== (s.align || 'center')) cur.a = a; paras.push(cur); };
  const addText = (txt, parent) => {
    if (!cur) newPara(parent.closest?.('div,p'));
    const cs = getComputedStyle(parent);
    let u = false; for (let a = parent; a && a !== root; a = a.parentElement) { if (a.tagName === 'U' || /underline/.test(getComputedStyle(a).textDecorationLine)) { u = true; break; } }
    const r = { t: txt.replace(/ /g, ' ') };
    const b = (+cs.fontWeight || (cs.fontWeight === 'bold' ? 700 : 400)) >= 600, i = cs.fontStyle === 'italic';
    const sz = VI.r2(Math.round(parseFloat(cs.fontSize) / z * 4) / 4), col = VI.rgbToHex(cs.color);
    if (b !== !!s.bold) r.b = b;
    if (i !== !!s.italic) r.i = i;
    if (u !== !!s.underline) r.u = u;
    if (Math.abs(sz - s.fs) > .3) r.s = sz;
    if (col && col.toLowerCase() !== (s.fc || '').toLowerCase()) r.c = col;
    const last = cur.r.at(-1);
    if (last && last.b === r.b && last.i === r.i && last.u === r.u && last.s === r.s && last.c === r.c) last.t += r.t; else cur.r.push(r);
  };
  const walk = (node) => {
    for (const ch of node.childNodes) {
      if (ch.nodeType === 3) { if (ch.textContent) addText(ch.textContent, node === root ? root : node); continue; }
      if (ch.nodeType !== 1) continue;
      if (ch.tagName === 'BR') { if (!cur) newPara(); else if (ch.nextSibling || ch.parentElement === root) { newPara(); } continue; }
      if (['DIV', 'P', 'LI'].includes(ch.tagName)) { newPara(ch); walk(ch); cur = null; continue; }
      walk(ch);
    }
  };
  walk(root);
  if (!paras.length) paras.push({ r: [{ t: '' }] });
  for (const p of paras) if (!p.r.length) p.r.push({ t: '' });
  // remove parágrafo vazio final criado pelo navegador
  while (paras.length > 1 && !paras.at(-1).r.some(r => r.t)) paras.pop();
  return paras;
}

VI.finishEdit = save => {
  if (!S.editing) return;
  const E = S.editing, e = ed();
  if (E.conn) {
    const c = VI.connById(E.conn);
    const txt = [...e.querySelectorAll('div')].length ? [...e.childNodes].map(n => n.textContent).join('\n') : e.innerText;
    S.editing = null; e.hidden = true;
    const val = txt.replace(/ /g, ' ').replace(/\n+$/, '');
    if (save && c && val !== (c.label || '')) { const prev = c.label; c.label = prev; VI.commit(); c.label = val; VI.changed(); }
    else VI.requestRender();
    return;
  }
  const s = VI.byId(E.id);
  const rich = s ? readRich(s) : null;
  S.editing = null; e.hidden = true; e.innerHTML = '';
  if (save && s && JSON.stringify(rich) !== E.before) {
    const old = JSON.parse(E.before);
    s.text = old; VI.commit(); s.text = rich;
    // cresce a forma se o texto não couber (formas de texto)
    const need = VI.textNeededHeight(s);
    if ((['text', 'title'].includes(s.type) || s.autoH) && need > s.h) s.h = Math.ceil(need);
    VI.changed();
  } else VI.requestRender();
  VI.emit('selection');
};

/* comandos de formatação durante a edição */
VI.editCommand = (cmd, val) => {
  if (!S.editing || S.editing.conn) return false;
  const e = ed(); e.focus();
  const s = getSelection();
  const inside = s.rangeCount && e.contains(s.anchorNode);
  if (!inside || s.isCollapsed) { // sem seleção: aplica a tudo
    const r = document.createRange(); r.selectNodeContents(e); s.removeAllRanges(); s.addRange(r);
  }
  document.execCommand('styleWithCSS', false, true);
  if (cmd === 'fontSize') {
    // envolve a seleção num span com tamanho em px
    document.execCommand('fontSize', false, '7');
    e.querySelectorAll('font[size="7"], span[style*="xxx-large"]').forEach(f => { f.removeAttribute('size'); f.style.fontSize = val * S.view.z + 'px'; });
  } else document.execCommand(cmd, false, val ?? null);
  return true;
};

const E = ed();
E.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); VI.finishEdit(true); $('canvas').focus(); }
  else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); VI.finishEdit(true); $('canvas').focus(); }
  else if ((e.ctrlKey || e.metaKey) && ['b', 'i', 'u'].includes(e.key.toLowerCase())) { e.preventDefault(); VI.editCommand({ b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()]); }
  e.stopPropagation();
});
E.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
E.addEventListener('drop', e => e.preventDefault());
E.addEventListener('input', () => VI.positionEditor());
})();
