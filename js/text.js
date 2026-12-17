/* Texto rico: parágrafos [{a?, r:[{t,b,i,u,s,c}]}], medição e quebra de linha */
'use strict';
(() => {
const ctx = document.createElement('canvas').getContext('2d');
const fontStr = (sz, b, i, fam) => `${i ? 'italic ' : ''}${b ? '700' : '400'} ${sz}px ${VI.fontStack(fam)}`;
VI.fontStack = fam => {
  const f = fam || 'Segoe UI';
  return `"${f}", ${/Times|Georgia|Garamond|Playfair|Cambria/.test(f) ? 'Georgia, serif' : /Courier|Consolas|Mono/.test(f) ? 'Consolas, monospace' : '"Segoe UI", Arial, sans-serif'}`;
};
const mCache = new Map();
let lastFont = '';
const measure = (t, sz, b, i, fam) => {
  const f = fontStr(sz, b, i, fam), k = f + '\u0001' + t;
  let w = mCache.get(k);
  if (w === undefined) {
    if (f !== lastFont) { ctx.font = f; lastFont = f; }
    w = ctx.measureText(t).width;
    if (mCache.size > 20000) mCache.clear();
    mCache.set(k, w);
  }
  return w;
};
document.fonts?.addEventListener?.('loadingdone', () => { mCache.clear(); lastFont = ''; });

/* propriedades efectivas de um run */
VI.runStyle = (s, r) => ({ b: r.b ?? s.bold, i: r.i ?? s.italic, u: r.u ?? s.underline, s: r.s ?? s.fs, c: r.c ?? s.fc });
VI.plainText = s => (s.text || []).map(p => p.r.map(r => r.t).join('')).join('\n');
VI.setPlainText = (s, str) => { s.text = String(str ?? '').split('\n').map(t => ({ r: [{ t }] })); };
VI.hasText = s => (s.text || []).some(p => p.r.some(r => r.t.trim()));

/* caixa de texto em coordenadas locais da forma */
VI.textBox = s => {
  const d = VI.def(s);
  const b = d.tb ? d.tb(s.w, s.h) : { x: 0, y: 0, w: s.w, h: s.h };
  return b;
};

function wrapRuns(runs, width, S) {
  // tokeniza em palavras / espaços preservando estilos
  const tokens = [];
  for (const r of runs) for (const part of r.t.split(/(\s+)/)) {
    if (!part) continue;
    const ws = /^\s+$/.test(part), last = tokens.at(-1);
    if (last && last.ws === ws && !ws) last.runs.push({ ...r, t: part });
    else if (last && last.ws && ws) continue;
    else tokens.push({ ws, runs: [{ ...r, t: ws ? ' ' : part }] });
  }
  const width_ = rs => rs.reduce((a, r) => { const st = VI.runStyle(S, r); return a + measure(r.t, st.s, st.b, st.i, S.font); }, 0);
  const lines = []; let line = [], lw = 0;
  const push = () => { while (line.length && /^\s+$/.test(line.at(-1).t)) { lw -= width_([line.pop()]); } lines.push(line); line = []; lw = 0; };
  for (const tk of tokens) {
    const w = width_(tk.runs);
    if (tk.ws) { if (line.length) { line.push(...tk.runs); lw += w; } continue; }
    if (lw + w <= width + .5 || !line.length && w <= width + .5) { line.push(...tk.runs); lw += w; continue; }
    if (line.length) push();
    if (w <= width + .5) { line.push(...tk.runs); lw = w; continue; }
    // palavra maior que a largura: parte por caracteres
    for (const r of tk.runs) for (const ch of r.t) {
      const st = VI.runStyle(S, r), cw = measure(ch, st.s, st.b, st.i, S.font);
      if (lw + cw > width && line.length) push();
      const last = line.at(-1);
      if (last && last.b === r.b && last.i === r.i && last.u === r.u && last.s === r.s && last.c === r.c) last.t += ch; else line.push({ ...r, t: ch });
      lw += cw;
    }
  }
  if (line.length || !lines.length) push();
  return lines;
}

/* calcula linhas */
VI.layoutText = (s, boxOverride) => {
  const d = VI.def(s), box = boxOverride || VI.textBox(s);
  const vertical = !!d.vertical;
  const pad = s.pad ?? 5, lh = s.lh ?? 1.2;
  const width = Math.max(8, (vertical ? box.h : box.w) - 2 * pad);
  const out = []; let total = 0;
  for (const p of s.text || []) {
    const runs = p.r.length ? p.r : [{ t: '' }];
    const maxS = Math.max(...runs.map(r => VI.runStyle(s, r).s));
    for (const ln of wrapRuns(runs, width, s)) {
      const sz = ln.length ? Math.max(...ln.map(r => VI.runStyle(s, r).s)) : maxS;
      out.push({ runs: ln, size: sz, h: sz * lh, a: p.a || s.align || 'center' });
      total += sz * lh;
    }
  }
  return { lines: out, total, box, pad, width, vertical };
};

/* SVG do texto (em coordenadas locais) */
VI.textSVG = (s, opts = {}) => {
  if (!s.text || !s.text.length) return '';
  const L = VI.layoutText(s);
  if (!L.lines.some(l => l.runs.some(r => r.t))) return '';
  const { box, pad } = L;
  const bw = L.vertical ? box.h : box.w, bh = L.vertical ? box.w : box.h;
  const va = s.valign || 'middle';
  let y = va === 'top' ? pad : va === 'bottom' ? bh - pad - L.total : (bh - L.total) / 2;
  let out = '';
  for (const ln of L.lines) {
    const x = ln.a === 'left' ? pad : ln.a === 'right' ? bw - pad : bw / 2;
    const anchor = ln.a === 'left' ? 'start' : ln.a === 'right' ? 'end' : 'middle';
    const base = y + ln.size * (0.5 + (s.lh ?? 1.2) / 2) - ln.size * 0.16;
    const spans = ln.runs.map(r => {
      const st = VI.runStyle(s, r);
      return `<tspan font-size="${VI.r2(st.s)}" font-weight="${st.b ? 700 : 400}" font-style="${st.i ? 'italic' : 'normal'}"${st.u ? ' text-decoration="underline"' : ''} fill="${st.c}">${VI.esc(r.t)}</tspan>`;
    }).join('');
    if (spans) out += `<text x="${VI.r2(x)}" y="${VI.r2(base)}" text-anchor="${anchor}" xml:space="preserve">${spans}</text>`;
    y += ln.h;
  }
  const tr = L.vertical
    ? `translate(${VI.r2(box.x)} ${VI.r2(box.y + box.h)}) rotate(-90)`
    : `translate(${VI.r2(box.x)} ${VI.r2(box.y)})`;
  return `<g class="txt" transform="${tr}" font-family='${VI.fontStack(s.font).replace(/'/g, '')}' pointer-events="none">${out}</g>`;
};

/* altura mínima para o texto caber */
VI.textNeededHeight = s => {
  const L = VI.layoutText(s), box = L.box;
  const extra = L.vertical ? 0 : s.h - box.h;
  return L.total + 2 * L.pad + Math.max(0, extra);
};

/* aplica um estilo ao texto inteiro (limpa sobreposições por run) */
const RK = { bold: 'b', italic: 'i', underline: 'u', fs: 's', fc: 'c' };
VI.applyTextStyle = (s, key, val) => {
  s[key] = val;
  const rk = RK[key];
  if (rk) for (const p of s.text || []) for (const r of p.r) delete r[rk];
  if (key === 'align') for (const p of s.text || []) delete p.a;
};
/* verdadeiro se todo o texto tem a propriedade */
VI.allRuns = (s, key) => {
  const rk = RK[key]; let any = false;
  for (const p of s.text || []) for (const r of p.r) { if (!r.t) continue; any = true; if (!(r[rk] ?? s[key])) return false; }
  return any ? true : !!s[key];
};
})();
