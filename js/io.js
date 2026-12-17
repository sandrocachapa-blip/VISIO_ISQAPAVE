/* Entrada/saída: gravação local, abrir, guardar, exportar, importar */
'use strict';
(() => {
const S = VI.state;

/* ---------- IndexedDB ---------- */
let dbp = null;
const db = () => dbp ??= new Promise((res, rej) => {
  if (!window.indexedDB) return rej(Error('Sem IndexedDB'));
  const r = indexedDB.open('VisioISQAPAVE', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('docs', { keyPath: 'id' }); r.result.createObjectStore('meta'); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const tx = async (store, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(store, mode), st = t.objectStore(store), out = fn(st); t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); }); };
VI.dbGetDoc = id => tx('docs', 'readonly', st => st.get(id));
VI.dbListDocs = async () => { const all = await tx('docs', 'readonly', st => st.getAll()); return (all || []).map(r => ({ id: r.id, title: r.title, updated: r.updated, thumb: r.thumb, pages: r.pages })).sort((a, b) => (b.updated || '').localeCompare(a.updated || '')); };
VI.dbDeleteDoc = id => tx('docs', 'readwrite', st => st.delete(id));
VI.dbMeta = (k, v) => v === undefined ? tx('meta', 'readonly', st => st.get(k)) : tx('meta', 'readwrite', st => st.put(v, k));

let saveT = 0;
VI.scheduleSave = () => { clearTimeout(saveT); VI.emit('saving'); saveT = setTimeout(VI.persist, 700); };
VI.persist = async () => {
  if (!S.doc) return;
  try {
    const d = S.doc;
    await tx('docs', 'readwrite', st => st.put({ id: d.id, title: d.title, updated: d.updated, pages: d.pages.length, thumb: VI.thumbnail(d.pages[0]), data: JSON.stringify(d) }));
    await VI.dbMeta('last', { id: d.id, page: S.pageIndex });
    S.dirty = false; VI.emit('saved', new Date());
  } catch (e) { console.warn(e); VI.emit('saveError', e); }
};
VI.on('change', () => VI.scheduleSave());

/* miniatura SVG leve (sem imagens) */
VI.thumbnail = (pg, doc) => {
  try {
    const ps = VI.pageSize(pg);
    const body = VI.sceneSVG(pg, { doc: doc || S.doc, exp: true, idp: 't' + Math.random().toString(36).slice(2, 6) + '_' }).replace(/<image[^>]*\/>/g, '');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ps.w} ${ps.h}"><rect width="${ps.w}" height="${ps.h}" fill="${pg.bg || '#fff'}"/>${body}</svg>`;
  } catch { return ''; }
};

/* ---------- abrir documento ---------- */
VI.validateDoc = raw => {
  if (!raw || raw.app !== VI.APP || !Array.isArray(raw.pages) || !raw.pages.length) throw Error('Ficheiro não reconhecido');
  const d = VI.newDoc(String(raw.title || 'Desenho').slice(0, 200));
  d.id = typeof raw.id === 'string' && /^[\w-]{1,80}$/.test(raw.id) ? raw.id : d.id;
  d.created = raw.created || d.created; d.theme = VI.THEMES[raw.theme] ? raw.theme : 'isqapave';
  d.assets = {};
  for (const [k, v] of Object.entries(raw.assets || {})) if (/^[\w-]{1,80}$/.test(k) && typeof v === 'string' && /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(v)) d.assets[k] = v;
  const col = (v, f) => v === 'none' ? 'none' : VI.isHex(v) ? v : f;
  const n = (v, f, a = -1e5, b = 1e5) => typeof v === 'number' && isFinite(v) ? VI.clamp(v, a, b) : f;
  d.pages = raw.pages.slice(0, 100).map(p => {
    const pg = VI.newPage(String(p.name || 'Página').slice(0, 100));
    pg.id = typeof p.id === 'string' && /^[\w-]{1,80}$/.test(p.id) ? p.id : pg.id;
    pg.size = p.size === 'custom' || VI.PAPERS[p.size] ? p.size : 'A4';
    pg.orient = p.orient === 'portrait' ? 'portrait' : 'landscape';
    pg.cw = n(p.cw, 297, 20, 5000); pg.ch = n(p.ch, 210, 20, 5000);
    pg.bg = col(p.bg, '#ffffff'); pg.connStyle = ['orth', 'straight', 'curve'].includes(p.connStyle) ? p.connStyle : 'orth';
    const ids = new Set();
    pg.shapes = (p.shapes || []).slice(0, 5000).filter(s => s && VI.SHAPE[s.type] && typeof s.id === 'string' && /^[\w-]{1,80}$/.test(s.id) && !ids.has(s.id) && ids.add(s.id)).map(s => {
      const o = VI.makeShape(s.type, 0, 0);
      Object.assign(o, {
        id: s.id, x: n(s.x, 0), y: n(s.y, 0), w: n(s.w, o.w, 1, 1e5), h: n(s.h, o.h, 1, 1e5), rot: n(s.rot, 0, -360, 360),
        flipH: !!s.flipH, flipV: !!s.flipV, fill: col(s.fill, o.fill), fill2: col(s.fill2, o.fill2), grad: ['none', 'linear', 'radial', 'h'].includes(s.grad) ? s.grad : 'none', gs: Array.isArray(s.gs) && s.gs.length === 2 ? [n(s.gs[0], 0, 0, 1), n(s.gs[1], 1, 0, 1)] : undefined,
        stroke: col(s.stroke, o.stroke), sw: n(s.sw, o.sw, 0, 50), dash: ['solid', 'dash', 'dot', 'dashdot', 'double'].includes(s.dash) ? s.dash : 'solid', radius: n(s.radius, 10, 0, 500),
        opacity: n(s.opacity, 1, 0, 1), shadow: !!s.shadow, font: String(s.font || 'Segoe UI').replace(/[^\w \-]/g, '').slice(0, 60) || 'Segoe UI',
        fs: n(s.fs, o.fs, 1, 400), fc: col(s.fc, '#000000'), bold: !!s.bold, italic: !!s.italic, underline: !!s.underline,
        align: ['left', 'center', 'right'].includes(s.align) ? s.align : 'center', valign: ['top', 'middle', 'bottom'].includes(s.valign) ? s.valign : 'middle',
        pad: n(s.pad, 5, 0, 200), lh: n(s.lh, 1.2, .8, 3), locked: !!s.locked, autoH: !!s.autoH, accent: s.accent ? col(s.accent, undefined) : undefined,
        group: typeof s.group === 'string' && /^[\w-]{1,80}$/.test(s.group) ? s.group : undefined, stretch: !!s.stretch,
        data: s.data && typeof s.data === 'object' ? Object.fromEntries(Object.entries(s.data).slice(0, 100).map(([k, v]) => [String(k).slice(0, 100), String(v).slice(0, 2000)])) : {},
        text: Array.isArray(s.text) ? s.text.slice(0, 500).map(pp => ({ ...(['left', 'center', 'right'].includes(pp?.a) ? { a: pp.a } : {}), r: (Array.isArray(pp?.r) ? pp.r : []).slice(0, 500).map(r => { const q = { t: String(r?.t ?? '').replace(/\n/g, ' ').slice(0, 20000) }; if (typeof r.b === 'boolean') q.b = r.b; if (typeof r.i === 'boolean') q.i = r.i; if (typeof r.u === 'boolean') q.u = r.u; if (typeof r.s === 'number' && isFinite(r.s)) q.s = VI.clamp(r.s, 1, 400); if (VI.isHex(r.c)) q.c = r.c; return q; }) })) : o.text,
      });
      if (s.type === 'image') o.src = typeof s.src === 'string' && (s.src.startsWith('asset:') ? d.assets[s.src.slice(6)] : /^data:image\//.test(s.src)) ? s.src : '';
      return o;
    });
    const cids = new Set();
    const end = e => e && typeof e.s === 'string' && ids.has(e.s) ? { s: e.s, p: Array.isArray(e.p) && e.p.length === 2 ? [n(e.p[0], .5, 0, 1), n(e.p[1], .5, 0, 1)] : null } : { x: n(e?.x, 0), y: n(e?.y, 0) };
    pg.conns = (p.conns || []).slice(0, 10000).filter(c => c && typeof c.id === 'string' && /^[\w-]{1,80}$/.test(c.id) && !cids.has(c.id) && cids.add(c.id)).map(c => VI.makeConn(end(c.a), end(c.b), {
      id: c.id, route: ['orth', 'straight', 'curve'].includes(c.route) ? c.route : null, mid: typeof c.mid === 'number' && isFinite(c.mid) ? c.mid : null,
      stroke: col(c.stroke, '#444444'), sw: n(c.sw, 1.4, 0, 50), dash: ['solid', 'dash', 'dot', 'dashdot'].includes(c.dash) ? c.dash : 'solid',
      as: String(c.as || 'none'), ae: String(c.ae || 'none'), asz: n(c.asz, 1, .3, 4), label: String(c.label || '').slice(0, 2000), lp: n(c.lp, .5, 0, 1),
      fs: n(c.fs, VI.fromPt(8), 1, 400), fc: col(c.fc, '#222222'), round: !!c.round, font: c.font ? String(c.font).replace(/[^\w \-]/g, '').slice(0, 60) : undefined, opacity: n(c.opacity, 1, 0, 1),
    }));
    return pg;
  });
  return d;
};
VI.openDoc = (doc, pageIndex = 0) => {
  VI.finishEdit?.(false);
  S.doc = doc; S.pageIndex = VI.clamp(pageIndex, 0, doc.pages.length - 1);
  S.history = []; S.future = []; S.sel.clear(); S.hover = null; S.dirty = false;
  VI.emit('doc'); VI.requestRender();
  requestAnimationFrame(() => VI.zoomFit());
  VI.persist();
};
VI.openStored = async id => { const r = await VI.dbGetDoc(id); if (!r) throw Error('Desenho não encontrado'); VI.openDoc(VI.validateDoc(JSON.parse(r.data))); };

/* ---------- ficheiros ---------- */
const safeName = (t, ext) => (t || 'desenho').replace(/[\\/:*?"<>|&#'()]/g, '').replace(/\s+/g, ' ').trim().slice(0, 90) + '.' + ext;
VI.download = (data, name, type) => {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};
VI.saveFile = () => {
  VI.finishEdit?.(true);
  VI.download(JSON.stringify(S.doc), safeName(S.doc.title, 'json'), 'application/json');
  VI.persist();
  VI.toast('Projeto guardado (.json). Volte a abri-lo com Ficheiro › Abrir.');
};
const readText = f => f.text();
const readData = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(Error('Não foi possível ler o ficheiro')); r.readAsDataURL(f); });

VI.importFile = async file => {
  if (!file) return;
  if (file.size > 60 * 1024 * 1024) return VI.toast('Ficheiro demasiado grande (máx. 60 MB)');
  const ext = file.name.split('.').pop().toLowerCase();
  try {
    if (ext === 'vsdx') {
      VI.toast('A converter o ficheiro Visio…');
      const { doc, report } = await VI.convertVSDX(new Uint8Array(await file.arrayBuffer()), file.name);
      VI.openDoc(doc); VI.cmd('closeBackstage');
      VI.toast(`Visio importado: ${report.pages} página(s), ${report.shapes} formas, ${report.conns} conectores${report.unresolved ? ` · ${report.unresolved} ligações soltas` : ''}`, 6000);
      return;
    }
    if (ext === 'json') {
      const raw = JSON.parse(await readText(file));
      const doc = raw.app === 'OrganigramaStudio' ? VI.convertLegacy(raw) : VI.validateDoc(raw);
      if (raw.app !== 'OrganigramaStudio' && await VI.dbGetDoc(doc.id).catch(() => null) && doc.id !== S.doc?.id) { /* mesmo id guardado: abre por cima */ }
      VI.openDoc(doc); VI.cmd('closeBackstage');
      VI.toast(raw.app === 'OrganigramaStudio' ? 'Projeto do Organigrama Studio convertido' : 'Desenho aberto'); return;
    }
    if (ext === 'html' || ext === 'htm') {
      const t = await readText(file);
      const m = t.match(/<script id="embeddedProject" type="application\/json">([\s\S]*?)<\/script>/);
      if (!m) throw Error('Este HTML não contém um organigrama do Organigrama Studio');
      VI.openDoc(VI.convertLegacy(JSON.parse(m[1]))); VI.cmd('closeBackstage'); VI.toast('Organigrama Studio importado'); return;
    }
    if (['csv', 'tsv', 'txt'].includes(ext)) { VI.cmd('csvDialog', await readText(file)); return; }
    if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) { VI.cmd('closeBackstage'); return VI.insertImageFile(file); }
    if (ext === 'pdf') throw Error('PDF não é editável. Exporte a página como imagem (PNG) e insira-a.');
    if (ext === 'vsd') throw Error('O formato .vsd antigo não é suportado. No Visio, guarde como .vsdx.');
    throw Error('Formato não suportado: .' + ext);
  } catch (e) { console.error(e); VI.toast('Não foi possível abrir: ' + e.message, 6000); }
};

/* ---------- imagens ---------- */
const imgSize = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res({ w: i.naturalWidth || 300, h: i.naturalHeight || 200 }); i.onerror = () => rej(Error('Imagem inválida')); i.src = src; });
VI.insertImageFile = async (file, at) => {
  try {
    let src;
    if (/svg/.test(file.type) || /\.svg$/i.test(file.name)) {
      const t = await readText(file);
      if (/<script|on\w+=|<foreignObject/i.test(t)) throw Error('SVG com código ativo');
      src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(t)));
    } else src = await readData(file);
    // reduz imagens grandes
    let { w, h } = await imgSize(src);
    if (!/svg/.test(src.slice(0, 20)) && Math.max(w, h) > 2400) {
      const k = 2400 / Math.max(w, h), cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      const im = new Image(); im.src = src; await im.decode(); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      src = cv.toDataURL(/png/.test(src.slice(0, 20)) ? 'image/png' : 'image/jpeg', .9); w = cv.width; h = cv.height;
    }
    const ps = VI.pageSize(), k = Math.min(1, ps.w * .5 / w, ps.h * .5 / h);
    const c = at || VI.viewCenter();
    VI.commit();
    const s = VI.makeShape('image', c.x - w * k / 2, c.y - h * k / 2, VI.r2(w * k), VI.r2(h * k));
    s.src = VI.addAsset(src); s.data = { Ficheiro: file.name || 'imagem' };
    VI.shapes().push(s); S.sel = new Set([s.id]); VI.changed();
  } catch (e) { VI.toast('Imagem: ' + e.message); }
};

/* ---------- exportar ---------- */
const DEFS = p => `<filter id="${p}shShadow" x="-20%" y="-20%" width="150%" height="160%"><feDropShadow dx="2" dy="3" stdDeviation="2.5" flood-color="#000" flood-opacity=".22"/></filter>`;
VI.exportSVG = (pg = VI.page(), o = {}) => {
  const ps = VI.pageSize(pg), p = 'x' + Math.random().toString(36).slice(2, 7) + '_';
  let body = VI.sceneSVG(pg, { exp: true, idp: p });
  body = body.replace(/href="(asset:[^"]+)"/g, (m, a) => `href="${VI.asset(a)}"`);
  const w = o.mm === false ? ps.w : ps.mmW + 'mm', h = o.mm === false ? ps.h : ps.mmH + 'mm';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${ps.w} ${ps.h}"><defs>${DEFS(p)}</defs><rect width="${ps.w}" height="${ps.h}" fill="${pg.bg || '#ffffff'}"/>${body}</svg>`;
};
VI.exportPNG = async (pg = VI.page(), dpi = 200) => {
  const ps = VI.pageSize(pg), svg = VI.exportSVG(pg, { mm: false });
  const scale = Math.min(dpi / 25.4 / VI.UPM, 12000 / Math.max(ps.w, ps.h));
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), img = new Image();
  try {
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(Error('Falha ao desenhar a imagem')); img.src = url; });
    const cv = document.createElement('canvas'); cv.width = Math.ceil(ps.w * scale); cv.height = Math.ceil(ps.h * scale);
    const g = cv.getContext('2d'); g.fillStyle = pg.bg || '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
    return await new Promise(res => cv.toBlob(res, 'image/png'));
  } finally { URL.revokeObjectURL(url); }
};
VI.exportFile = async (kind, opts = {}) => {
  VI.finishEdit?.(true);
  const pages = opts.all ? S.doc.pages : [VI.page()];
  try {
    if (kind === 'json') return VI.saveFile();
    if (kind === 'svg') { for (const pg of pages) VI.download(VI.exportSVG(pg), safeName(S.doc.title + (pages.length > 1 ? ' - ' + pg.name : ''), 'svg'), 'image/svg+xml'); VI.toast('SVG exportado'); return; }
    if (kind === 'png') { for (const pg of pages) VI.download(await VI.exportPNG(pg, opts.dpi || 200), safeName(S.doc.title + (pages.length > 1 ? ' - ' + pg.name : ''), 'png')); VI.toast('PNG exportado'); return; }
    if (kind === 'pdf') return VI.print(pages);
    if (kind === 'csv') return VI.cmd('dataReport');
  } catch (e) { VI.toast('Erro ao exportar: ' + e.message); }
};
VI.print = (pages = S.doc.pages) => {
  VI.finishEdit?.(true);
  const area = $('printArea');
  const css = pages.map((pg, i) => { const ps = VI.pageSize(pg); return `@page p${i}{size:${ps.mmW}mm ${ps.mmH}mm;margin:0}#printArea section.p${i}{page:p${i};width:${ps.mmW}mm;height:${ps.mmH}mm}`; }).join('');
  area.innerHTML = `<style>@media print{${css}}</style>` + pages.map((pg, i) => `<section class="p${i}">${VI.exportSVG(pg)}</section>`).join('');
  setTimeout(() => window.print(), 60);
};

/* ---------- CSV → organigrama ---------- */
VI.parseCSV = text => {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0], sep = [';', '\t', ','].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (q && text[i + 1] === '"') { cell += '"'; i++; } else q = !q; }
    else if (c === sep && !q) { row.push(cell); cell = ''; }
    else if ((c === '\n' || c === '\r') && !q) { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); if (row.some(x => x.trim())) rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  row.push(cell); if (row.some(x => x.trim())) rows.push(row);
  return rows;
};
VI.csvToOrg = (text, newPage) => {
  const rows = VI.parseCSV(text);
  if (rows.length < 2) throw Error('Inclua cabeçalhos e pelo menos uma linha');
  const norm = s => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const head = rows.shift().map(norm), col = names => head.findIndex(h => names.includes(h));
  const ci = col(['id', 'codigo', 'n', 'no']), cp = col(['superior', 'parent', 'parentid', 'reporta a', 'chefia', 'pai']), ct = col(['funcao', 'cargo', 'departamento', 'title', 'role', 'area']), cn = col(['nome', 'name', 'pessoa', 'colaborador']), cx = col(['notas', 'texto', 'observacoes', 'notes', 'telefone', 'email']);
  if (ct < 0 && cn < 0) throw Error('Use uma coluna «nome» ou «funcao»');
  if (rows.length > 2000) throw Error('Máximo 2000 linhas');
  if (newPage) VI.cmd('newPage', 'Organigrama');
  VI.commit();
  const map = new Map(), shapes = [];
  rows.forEach((r, i) => {
    const key = ci >= 0 ? (r[ci] || '').trim() : String(i + 1);
    if (!key || map.has(key)) return;
    const s = VI.makeShape('orgcard', 40 + i * 2, 60 + i * 2);
    s.text = [];
    if (ct >= 0 && r[ct]?.trim()) s.text.push({ r: [{ t: r[ct].trim(), b: true }] });
    if (cn >= 0 && r[cn]?.trim()) s.text.push({ r: [{ t: r[cn].trim() }] });
    if (!s.text.length) s.text.push({ r: [{ t: key }] });
    if (cx >= 0 && r[cx]?.trim()) s.data.Notas = r[cx].trim();
    s.data.ID = key;
    head.forEach((h, k) => { if (![ci, cp, ct, cn, cx].includes(k) && r[k]?.trim()) s.data[h] = r[k].trim(); });
    s.h = Math.max(46, Math.ceil(VI.textNeededHeight(s)));
    map.set(key, s); shapes.push({ s, parent: cp >= 0 ? (r[cp] || '').trim() : '' });
  });
  shapes.forEach(o => VI.shapes().push(o.s));
  let missing = 0;
  shapes.forEach(o => { if (!o.parent) return; const p = map.get(o.parent); if (!p) { missing++; return; } VI.conns().push(VI.makeConn({ s: p.id, p: null }, { s: o.s.id, p: null }, { ae: 'none', stroke: '#e3352b', sw: 1 })); });
  S.sel = new Set(shapes.map(o => o.s.id));
  VI.changed();
  return { count: shapes.length, missing };
};

/* ---------- relatório ---------- */
VI.shapeReport = () => {
  const keys = new Set();
  const rows = [];
  S.doc.pages.forEach(pg => pg.shapes.forEach(s => { Object.keys(s.data || {}).forEach(k => keys.add(k)); rows.push({ pg: pg.name, s }); }));
  const K = [...keys];
  const q = v => /[";\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
  const lines = [['Página', 'ID', 'Tipo', 'Texto', 'X (mm)', 'Y (mm)', 'Largura (mm)', 'Altura (mm)', ...K].map(q).join(';')];
  rows.forEach(({ pg, s }) => lines.push([pg, s.id, VI.def(s).name, VI.plainText(s).replace(/\n/g, ' / '), VI.toMm(s.x), VI.toMm(s.y), VI.toMm(s.w), VI.toMm(s.h), ...K.map(k => s.data?.[k] ?? '')].map(v => q(String(v))).join(';')));
  return '﻿' + lines.join('\r\n');
};
})();
