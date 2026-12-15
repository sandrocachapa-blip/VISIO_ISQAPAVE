/* Importação de Microsoft Visio (.vsdx) — formas, texto, imagens e conectores */
'use strict';
(() => {
async function unzip(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) if (dv.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw Error('O ficheiro VSDX não é um ZIP válido');
  const count = dv.getUint16(end + 10, true), entries = new Map(), dec = new TextDecoder();
  let off = dv.getUint32(end + 16, true), total = 0;
  if (count > 6000) throw Error('VSDX demasiado complexo');
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(off, true) !== 0x02014b50) throw Error('Diretório VSDX danificado');
    const method = dv.getUint16(off + 10, true), size = dv.getUint32(off + 20, true), exp = dv.getUint32(off + 24, true);
    const nl = dv.getUint16(off + 28, true), el = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true), local = dv.getUint32(off + 42, true);
    const name = dec.decode(bytes.subarray(off + 46, off + 46 + nl));
    total += exp; if (exp > 60e6 || total > 200e6) throw Error('Conteúdo descomprimido demasiado grande');
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    entries.set(name, { method, data: bytes.subarray(start, start + size), exp });
    off += 46 + nl + el + cl;
  }
  const cache = new Map();
  const get = async name => {
    if (cache.has(name)) return cache.get(name);
    const e = entries.get(name); if (!e) return null;
    let data;
    if (e.method === 0) data = e.data;
    else if (e.method === 8) {
      if (typeof DecompressionStream === 'undefined') throw Error('Use uma versão recente do Chrome ou Edge para importar VSDX');
      data = new Uint8Array(await new Response(new Blob([e.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    } else throw Error('Compressão VSDX não suportada');
    cache.set(name, data); return data;
  };
  return {
    get,
    async xml(name) { const b = await get(name); if (!b) return null; const x = new DOMParser().parseFromString(dec.decode(b), 'application/xml'); if (x.querySelector('parsererror')) throw Error('XML inválido: ' + name); return x; },
  };
}
const direct = (el, n) => el ? [...el.children].filter(c => c.localName === n) : [];
const cells = el => Object.fromEntries(direct(el, 'Cell').map(c => [c.getAttribute('N'), c.getAttribute('V')]));
const resolve = (base, p) => { const a = base.split('/'); a.pop(); for (const x of p.split('/')) if (x === '..') a.pop(); else if (x && x !== '.') a.push(x); return a.join('/'); };
const rels = x => new Map(x ? [...x.getElementsByTagNameNS('*', 'Relationship')].map(r => [r.getAttribute('Id'), r.getAttribute('Target')]) : []);
const RNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const num = (c, k, d = 0) => { const v = Number(c[k]); return Number.isFinite(v) ? v : d; };
function rows(shape, master, sec) {
  const out = new Map();
  for (const src of [master, shape]) for (const s of direct(src, 'Section').filter(s => s.getAttribute('N') === sec)) for (const r of direct(s, 'Row')) {
    const ix = r.getAttribute('IX') || r.getAttribute('N') || '0';
    if (r.getAttribute('Del') === '1') { out.delete(ix); continue; }
    const old = out.get(ix) || { type: r.getAttribute('T'), cells: {} };
    out.set(ix, { type: r.getAttribute('T') || old.type, cells: { ...old.cells, ...cells(r) } });
  }
  return [...out.entries()].sort((a, b) => +a[0] - +b[0]).map(e => e[1]);
}

VI.convertVSDX = async (bytes, filename) => {
  const z = await unzip(bytes);
  const pageIndex = await z.xml('visio/pages/pages.xml'), prels = rels(await z.xml('visio/pages/_rels/pages.xml.rels')), vdoc = await z.xml('visio/document.xml');
  if (!pageIndex || !vdoc) throw Error('O ficheiro não contém páginas do Visio');
  const styles = new Map([...vdoc.getElementsByTagNameNS('*', 'StyleSheet')].map(s => [s.getAttribute('ID'), s]));
  const colors = new Map([['0', '#000000'], ['1', '#ffffff'], ['2', '#ff0000'], ['3', '#00ff00'], ['4', '#0000ff'], ['5', '#ffff00'], ['6', '#ff00ff'], ['7', '#00ffff']]);
  [...vdoc.getElementsByTagNameNS('*', 'ColorEntry')].forEach(c => colors.set(c.getAttribute('IX'), c.getAttribute('RGB')));
  const masters = new Map(), mnames = new Map(), mi = await z.xml('visio/masters/masters.xml'), mrels = rels(await z.xml('visio/masters/_rels/masters.xml.rels'));
  if (mi) for (const m of mi.getElementsByTagNameNS('*', 'Master')) {
    const rid = direct(m, 'Rel')[0]?.getAttributeNS(RNS, 'id'), t = mrels.get(rid);
    if (t) { const x = await z.xml(resolve('visio/masters/masters.xml', t)); masters.set(m.getAttribute('ID'), x?.getElementsByTagNameNS('*', 'Shape')[0]); mnames.set(m.getAttribute('ID'), m.getAttribute('NameU') || m.getAttribute('Name') || ''); }
  }
  const color = (v, fb) => VI.isHex(v) ? v.toLowerCase() : (colors.get(v) || fb);
  const styleCells = (id, seen = new Set()) => { if (!id || seen.has(id)) return {}; seen.add(id); const s = styles.get(id); return s ? { ...styleCells(s.getAttribute('FillStyle'), seen), ...styleCells(s.getAttribute('LineStyle'), seen), ...cells(s) } : {}; };
  const U = 25.4 * VI.UPM; // unidades por polegada
  const doc = VI.newDoc(filename.replace(/\.vsdx$/i, '')); doc.pages = [];
  const report = { pages: 0, shapes: 0, conns: 0, unresolved: 0 };

  for (const pi of direct(pageIndex.documentElement, 'Page')) {
    if (pi.getAttribute('Background') === '1') continue;
    const rid = direct(pi, 'Rel')[0]?.getAttributeNS(RNS, 'id'), target = prels.get(rid); if (!target) continue;
    const path = resolve('visio/pages/pages.xml', target), xml = await z.xml(path); if (!xml) continue;
    const irels = rels(await z.xml(path.replace(/\/([^/]+)$/, '/_rels/$1.rels')));
    const pc = cells(direct(pi, 'PageSheet')[0]), pw = num(pc, 'PageWidth', 11.69), ph = num(pc, 'PageHeight', 8.27);
    const pg = VI.newPage(pi.getAttribute('NameU') || pi.getAttribute('Name') || 'Página');
    const mmW = pw * 25.4, mmH = ph * 25.4;
    const match = Object.entries(VI.PAPERS).find(([, d]) => (Math.abs(d[0] - mmW) < 3 && Math.abs(d[1] - mmH) < 3) || (Math.abs(d[1] - mmW) < 3 && Math.abs(d[0] - mmH) < 3));
    if (match) { pg.size = match[0]; pg.orient = mmW >= mmH ? 'landscape' : 'portrait'; } else { pg.size = 'custom'; pg.cw = VI.r2(mmW); pg.ch = VI.r2(mmH); }
    const nodes = [], map = new Map(), connectors = [];
    // só formas de topo (filhos de <Shapes> da página) e sub-formas com texto
    const all = [...xml.getElementsByTagNameNS('*', 'Shape')];
    for (const sh of all) {
      const id = sh.getAttribute('ID'), master = masters.get(sh.getAttribute('Master'));
      const c = cells(sh), cs = { ...styleCells(sh.getAttribute('LineStyle') || master?.getAttribute('LineStyle') || '0'), ...styleCells(sh.getAttribute('FillStyle') || master?.getAttribute('FillStyle') || '0'), ...cells(master), ...c };
      const g = (k, d = 0) => num(c, k, num(cs, k, d));
      // posição absoluta: soma dos grupos pais
      let ox = 0, oy = 0;
      for (let p = sh.parentElement?.parentElement; p && p.localName === 'Shape'; p = p.parentElement?.parentElement) { const pc2 = { ...cells(masters.get(p.getAttribute('Master'))), ...cells(p) }; ox += num(pc2, 'PinX') - num(pc2, 'LocPinX', num(pc2, 'Width') / 2); oy += num(pc2, 'PinY') - num(pc2, 'LocPinY', num(pc2, 'Height') / 2); }
      const w = g('Width', 1), h = g('Height', .5), x = ox + g('PinX') - g('LocPinX', w / 2), y = oy + g('PinY') - g('LocPinY', h / 2);
      const mname = mnames.get(sh.getAttribute('Master')) || sh.getAttribute('NameU') || '';
      const isConn = ('BeginX' in c && 'EndX' in c) || /connector|conector/i.test(mname);
      if (isConn) {
        const begin = { x: ox + g('BeginX'), y: oy + g('BeginY') }, end = { x: ox + g('EndX'), y: oy + g('EndY') };
        let pts = rows(sh, master, 'Geometry').filter(r => ['MoveTo', 'LineTo', 'RelMoveTo', 'RelLineTo'].includes(r.type)).map(r => ({ x: x + num(r.cells, 'X') * (r.type.startsWith('Rel') ? w : 1), y: y + num(r.cells, 'Y') * (r.type.startsWith('Rel') ? h : 1) }));
        if (pts.length < 2) pts = [begin, end];
        pts[0] = begin; pts[pts.length - 1] = end;
        const txt = direct(sh, 'Text').map(t => t.textContent).join(' ').trim();
        connectors.push({ id, begin, end, pts, cs, txt });
        continue;
      }
      if (sh.getAttribute('Type') === 'Group' && !direct(sh, 'Text').length) continue;
      const text = direct(sh, 'Text').map(t => t.textContent).join('\n').replace(/[\u2028\u2029\r]/g, '\n').replace(/\n+$/, '');
      let src = null;
      if (sh.getAttribute('Type') === 'Foreign') {
        const fr = direct(direct(sh, 'ForeignData')[0], 'Rel')[0]?.getAttributeNS(RNS, 'id'), it = irels.get(fr);
        if (it) {
          const ip = resolve(path, it), data = await z.get(ip);
          if (data && /\.(png|jpe?g|webp|gif)$/i.test(ip)) {
            const type = /\.png$/i.test(ip) ? 'png' : /\.webp$/i.test(ip) ? 'webp' : /\.gif$/i.test(ip) ? 'gif' : 'jpeg';
            let str = ''; for (let k = 0; k < data.length; k += 16384) str += String.fromCharCode(...data.subarray(k, k + 16384));
            src = 'data:image/' + type + ';base64,' + btoa(str);
          }
        }
      }
      if (!text.trim() && !src) {
        // formas sem texto mas com preenchimento visível também são importadas
        if (num(cs, 'FillPattern', 1) === 0 && num(cs, 'LinePattern', 1) === 0) continue;
        if (sh.getAttribute('Type') === 'Group') continue;
      }
      const ch = rows(sh, master, 'Character')[0]?.cells || {}, para = rows(sh, master, 'Paragraph')[0]?.cells || {};
      const style = num(ch, 'Style', 0);
      const fs = VI.clamp(num(ch, 'Size', .1111) * U, 4, 120);
      const isText = num(cs, 'FillPattern', 1) === 0 && num(cs, 'LinePattern', 1) === 0;
      let type = src ? 'image' : isText ? 'text' : /ellipse|circle|círculo|elipse/i.test(mname) ? 'ellipse' : /diamond|decision|decis|losango/i.test(mname) ? 'diamond' : /rounded|arredond|executive|manager|position/i.test(mname) || num(cs, 'Rounding') > 0 ? 'roundrect' : 'rect';
      const s = VI.makeShape(type, VI.r2(x * U), VI.r2((ph - y - h) * U), VI.r2(Math.max(4, Math.abs(w) * U)), VI.r2(Math.max(4, Math.abs(h) * U)));
      s.id = 'v' + pg.id + '_' + id;
      Object.assign(s, {
        rot: VI.r2(-num(c, 'Angle', 0) * 180 / Math.PI) || 0,
        fill: type === 'text' ? 'none' : num(cs, 'FillPattern', 1) === 0 ? 'none' : color(cs.FillForegnd, '#ffffff'), grad: 'none',
        stroke: num(cs, 'LinePattern', 1) === 0 ? 'none' : color(cs.LineColor, '#333333'), sw: type === 'text' ? 0 : VI.clamp(g('LineWeight', .01) * U, .3, 8),
        dash: num(cs, 'LinePattern', 1) > 1 ? 'dash' : 'solid', fs: VI.r2(fs), fc: color(ch.Color, '#000000'), font: 'Arial',
        bold: !!(style & 1), italic: !!(style & 2), underline: !!(style & 4), radius: num(cs, 'Rounding') * U || 6,
        align: ['left', 'center', 'right'][num(para, 'HorzAlign', 1)] || 'center', pad: 3, lh: 1.15,
      });
      s.text = src ? [] : text.split('\n').map(t => ({ r: [{ t }] }));
      if (src) { s.src = VI.addAssetTo(doc, src); s.locked = true; }
      nodes.push(s); map.set(id, s);
    }
    // ligações
    const links = [...xml.getElementsByTagNameNS('*', 'Connect')];
    const toPx = p => ({ x: p.x * U, y: (ph - p.y) * U });
    for (const k of connectors) {
      const at = {};
      links.filter(l => l.getAttribute('FromSheet') === k.id).forEach(l => { at[/^Begin/.test(l.getAttribute('FromCell')) ? 'a' : 'b'] = l.getAttribute('ToSheet'); });
      const pts = k.pts.map(toPx);
      const near = pt => { let best = null, bd = 6; for (const n of nodes) { if (n.type === 'text' || n.type === 'image') continue; const l = VI.toLocal(n, pt.x, pt.y); const dx = Math.max(0, -l.x, l.x - n.w), dy = Math.max(0, -l.y, l.y - n.h), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = n; } } return best; };
      const A = map.get(at.a) || near(pts[0]), B = map.get(at.b) || near(pts.at(-1));
      const conn = VI.makeConn(A ? { s: A.id, p: null } : { ...pts[0] }, B ? { s: B.id, p: null } : { ...pts.at(-1) }, {
        stroke: color(k.cs.LineColor, '#555555'), sw: VI.clamp(num(k.cs, 'LineWeight', .01) * U, .3, 6), dash: num(k.cs, 'LinePattern', 1) > 1 ? 'dash' : 'solid',
        ae: num(k.cs, 'EndArrow') > 0 ? 'triangle' : 'none', as: num(k.cs, 'BeginArrow') > 0 ? 'triangle' : 'none', label: k.txt || '', route: 'orth',
      });
      if (A && B && A !== B) {
        const r = VI.routeToEnds(pts, A, B);
        conn.a.p = r.pa; conn.b.p = r.pb; conn.mid = pts.length >= 4 ? r.mid : null;
      } else if (!A || !B) report.unresolved++;
      if (pts.length === 2 && (Math.abs(pts[0].x - pts[1].x) > 1 && Math.abs(pts[0].y - pts[1].y) > 1)) conn.route = 'straight';
      pg.conns.push(conn);
    }
    pg.shapes = nodes;
    doc.pages.push(pg);
    report.pages++; report.shapes += nodes.length; report.conns += pg.conns.length;
  }
  if (!doc.pages.length) throw Error('Não foram encontradas páginas no VSDX');
  return { doc, report };
};
})();
