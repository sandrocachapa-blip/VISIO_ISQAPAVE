/* Simulação elétrica interativa: análise nodal (regime estacionário) + lógica digital */
'use strict';
(() => {
const S = VI.state;
S.sim = { on: false, st: {}, res: null, events: [], opts: { flow: true, volt: true, labels: true }, timer: 0, t0: 0 };
const SM = S.sim;
const OPEN = 1e-9, SHORT = 1e3;

/* tipos de simulação: k = modelo, p = parâmetros predefinidos */
const D = {
  e_resistor: { k: 'R', p: { R: 1000 } }, e_resistorUS: { k: 'R', p: { R: 1000 } }, e_varres: { k: 'R', p: { R: 1000 } }, e_spk: { k: 'R', p: { R: 8 } },
  e_pot: { k: 'POT', p: { R: 10000, pos: 50 } },
  e_cap: { k: 'C', p: { C: 100e-6 } }, e_capPol: { k: 'C', p: { C: 100e-6 } }, e_ind: { k: 'R', p: { R: .05 } },
  e_diode: { k: 'D', p: { Vf: .7, Imax: 1 } }, e_zener: { k: 'Z', p: { Vf: .7, Vz: 5.1, Imax: .2 } }, e_led: { k: 'LED', p: { Vf: 2, Imax: .03 } },
  e_npn: { k: 'NPN', p: {} }, e_pnp: { k: 'PNP', p: {} }, e_nmos: { k: 'NMOS', p: { Vth: 2 } },
  e_batt: { k: 'V', p: { V: 9, Rint: .5 } }, e_battN: { k: 'V', p: { V: 12, Rint: .1 } }, e_vdc: { k: 'V', p: { V: 12, Rint: .02 } }, e_vac: { k: 'V', p: { V: 230, Rint: .05 } },
  e_isrc: { k: 'I', p: { I: .02 } },
  e_gnd: { k: 'GND' }, e_chassis: { k: 'GND' }, q_earthbar: { k: 'GND' },
  e_fuse: { k: 'FUSE', p: { In: 1 } }, q_fuse: { k: 'FUSE', p: { In: 16 } },
  e_lamp: { k: 'LAMP', p: { Vn: 12, Pn: 5 } }, q_pilot: { k: 'LAMP', p: { Vn: 230, Pn: 2 } },
  e_motor: { k: 'MOTOR', p: { Vn: 12, Pn: 10 } },
  e_sw: { k: 'SW', p: {} }, q_disc: { k: 'SW', p: { on: 1 } }, e_push: { k: 'PUSH', p: {} }, e_spdt: { k: 'SPDT', p: {} },
  e_volt: { k: 'VM' }, e_amp: { k: 'AM' },
  e_junction: { k: 'NODE' }, e_term: { k: 'NODE' }, q_bus: { k: 'NODE' },
  e_xfmr: { k: 'W' }, q_xfmr: { k: 'W' }, q_vfd: { k: 'W' }, q_ups: { k: 'W' }, q_meter: { k: 'METER' },
  q_breaker: { k: 'BRK', p: { In: 16 } }, q_rcd: { k: 'BRK', p: { In: 40 } }, q_thermal: { k: 'BRK', p: { In: 10 } },
  q_no: { k: 'CONT', p: {} }, q_nc: { k: 'CONT', p: { nc: 1 } }, q_start: { k: 'PUSH', p: {} }, q_stop: { k: 'PUSH', p: { nc: 1 } },
  q_coil: { k: 'COIL', p: { Vn: 230, Pn: 8 } },
  q_supply: { k: 'SRC1', p: { V: 230, Rint: .02 } }, q_gen: { k: 'SRC1', p: { V: 230, Rint: .05 } },
  q_load: { k: 'LOAD1', p: { Vn: 230, Pn: 1000 } }, q_motor3: { k: 'LOAD1', p: { Vn: 230, Pn: 2200 }, motor: 1 },
  l_and: { k: 'GATE', f: (a, b) => a & b }, l_or: { k: 'GATE', f: (a, b) => a | b }, l_nand: { k: 'GATE', f: (a, b) => 1 - (a & b) }, l_nor: { k: 'GATE', f: (a, b) => 1 - (a | b) },
  l_xor: { k: 'GATE', f: (a, b) => a ^ b }, l_xnor: { k: 'GATE', f: (a, b) => 1 - (a ^ b) }, l_not: { k: 'GATE1', f: a => 1 - a }, l_buf: { k: 'GATE1', f: a => a },
  l_dff: { k: 'DFF' }, l_in: { k: 'LIN' }, l_out: { k: 'LOUT' }, l_clock: { k: 'CLK', p: { Hz: 1 } }, l_vcc: { k: 'LVCC' },
};
VI.SIMDEF = D;
const PARAMS = {
  R: [['R', 'Resistência', 'Ω']], POT: [['R', 'Resistência total', 'Ω'], ['pos', 'Posição do cursor', '%']], C: [['C', 'Capacidade', 'F']],
  D: [['Vf', 'Tensão direta', 'V'], ['Imax', 'Corrente máxima', 'A']], Z: [['Vf', 'Tensão direta', 'V'], ['Vz', 'Tensão Zener', 'V'], ['Imax', 'Corrente máxima', 'A']], LED: [['Vf', 'Tensão direta', 'V'], ['Imax', 'Corrente máxima', 'A']],
  V: [['V', 'Tensão', 'V'], ['Rint', 'Resistência interna', 'Ω']], SRC1: [['V', 'Tensão', 'V'], ['Rint', 'Resistência interna', 'Ω']], I: [['I', 'Corrente', 'A']],
  FUSE: [['In', 'Calibre', 'A']], BRK: [['In', 'Calibre', 'A']], LAMP: [['Vn', 'Tensão nominal', 'V'], ['Pn', 'Potência nominal', 'W']], MOTOR: [['Vn', 'Tensão nominal', 'V'], ['Pn', 'Potência nominal', 'W']],
  COIL: [['Vn', 'Tensão da bobina', 'V'], ['Pn', 'Consumo', 'W']], LOAD1: [['Vn', 'Tensão nominal', 'V'], ['Pn', 'Potência', 'W']], NMOS: [['Vth', 'Tensão de limiar', 'V']], CLK: [['Hz', 'Frequência', 'Hz']],
};
const INTERACTIVE = new Set(['SW', 'PUSH', 'SPDT', 'BRK', 'FUSE', 'CONT', 'LIN', 'POT', 'LED', 'LAMP', 'D', 'Z']);
const def = s => D[s.type];
const prm = s => ({ ...(def(s)?.p || {}), ...(s.sim || {}) });
VI.simParams = prm;
const kindOf = s => def(s)?.k;
const ref = s => String(s.data?.['Referência'] || VI.plainText(s).split('\n')[0] || '').trim().split(/\s+/)[0].toUpperCase();
const label = s => { const t = VI.plainText(s).split('\n').filter(Boolean).join(' · '); return t || VI.def(s).name; };
const st = s => {
  if (SM.st[s.id]) return SM.st[s.id];
  const k = kindOf(s), p = prm(s);
  return SM.st[s.id] = k === 'SW' ? { closed: !!p.on } : k === 'BRK' ? { closed: true, tripped: false } : k === 'SPDT' ? { pos: 1 } : k === 'CONT' ? { closed: !!p.nc } : {};
};

/* ---------- formatação ---------- */
const fmt = (v, u) => {
  if (!isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a < 1e-9) return '0 ' + u;
  let k = 1, pre = '';
  if (a >= 1e6) { k = 1e-6; pre = 'M'; } else if (a >= 1e3) { k = 1e-3; pre = 'k'; } else if (a < 1e-3) { k = 1e6; pre = 'µ'; } else if (a < 1) { k = 1e3; pre = 'm'; }
  const x = v * k, ax = Math.abs(x);
  return (ax >= 100 ? x.toFixed(0) : ax >= 10 ? x.toFixed(1) : x.toFixed(2)).replace('.', ',') + ' ' + pre + u;
};
VI.simFmt = fmt;

/* ---------- rede de nós ---------- */
function portIndex(c, e, s) {
  const ports = VI.portsOf(s), p = c[e].p;
  if (p) { const i = ports.findIndex(q => Math.abs(q[0] - p[0]) < 1e-3 && Math.abs(q[1] - p[1]) < 1e-3); if (i >= 0) return i; }
  const g = VI.connGeom(c), pt = e === 'a' ? g.A : g.B;
  let best = 0, bd = Infinity;
  ports.forEach((q, i) => { const w = VI.portWorld(s, q), d = Math.hypot(w.x - pt.x, w.y - pt.y); if (d < bd) { bd = d; best = i; } });
  return best;
}
function makeUF() {
  const par = new Map();
  const find = k => { if (!par.has(k)) par.set(k, k); let r = k; while (par.get(r) !== r) r = par.get(r); let x = k; while (par.get(x) !== r) { const n = par.get(x); par.set(x, r); x = n; } return r; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra === rb) return; if (rb === 'GND') par.set(ra, rb); else par.set(rb, ra); };
  return { find, union };
}
const key = (s, i) => s.id + ':' + i;

function buildNet() {
  const shapes = VI.shapes().filter(def);
  const A = makeUF(), Dg = makeUF();
  for (const s of shapes) {
    const k = kindOf(s), n = VI.portsOf(s).length;
    if (k === 'NODE') for (let i = 1; i < n; i++) { A.union(key(s, 0), key(s, i)); Dg.union(key(s, 0), key(s, i)); }
    if (k === 'GND') { A.union('GND', key(s, 0)); Dg.union('GND', key(s, 0)); }
  }
  const wires = [];
  for (const c of VI.conns()) {
    const ends = ['a', 'b'].map(e => { const s = c[e].s ? VI.byId(c[e].s) : null; return s ? key(s, portIndex(c, e, s)) : 'F:' + c.id + e; });
    wires.push({ c, ka: ends[0], kb: ends[1] });
    Dg.union(ends[0], ends[1]);
  }
  // numeração dos nós analógicos
  const idx = new Map([['GND', 0]]); let N = 0;
  const node = k => { const r = A.find(k); if (!idx.has(r)) idx.set(r, ++N); return idx.get(r); };
  node('GND');
  shapes.forEach(s => VI.portsOf(s).forEach((_, i) => node(key(s, i))));
  wires.forEach(w => { w.na = node(w.ka); w.nb = node(w.kb); });
  return { shapes, wires, node: (s, i) => node(key(s, i)), N: () => N, dnet: (s, i) => Dg.find(key(s, i)), dnetKey: k => Dg.find(k) };
}

/* ---------- solução (eliminação de Gauss com pivô) ---------- */
function solve(G, B, N) {
  const n = N, M = G.map((r, i) => [...r, B[i]]);
  for (let c = 1; c <= n; c++) {
    let piv = c, mx = Math.abs(M[c][c]);
    for (let r = c + 1; r <= n; r++) if (Math.abs(M[r][c]) > mx) { mx = Math.abs(M[r][c]); piv = r; }
    if (mx < 1e-30) continue;
    if (piv !== c) [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = c + 1; r <= n; r++) {
      const f = M[r][c] / M[c][c]; if (!f) continue;
      for (let k = c; k <= n + 1; k++) M[r][k] -= f * M[c][k];
    }
  }
  const V = new Array(n + 1).fill(0);
  for (let r = n; r >= 1; r--) { let s = M[r][n + 1]; for (let k = r + 1; k <= n; k++) s -= M[r][k] * V[k]; V[r] = Math.abs(M[r][r]) > 1e-30 ? s / M[r][r] : 0; }
  return V;
}

/* ---------- simulação analógica ---------- */
function analog(net) {
  const { shapes, wires } = net, N = net.N();
  const coilOn = {};
  shapes.filter(s => kindOf(s) === 'COIL').forEach(s => { const r = ref(s); if (r) coilOn[r] = coilOn[r] || !!st(s).on; });
  const hasCoil = r => shapes.some(s => kindOf(s) === 'COIL' && ref(s) === r);
  let V = new Array(N + 1).fill(0), els = [];
  const n = net.node;
  for (let iter = 0; iter < 80; iter++) {
    const G = Array.from({ length: N + 1 }, () => new Array(N + 1).fill(0)), B = new Array(N + 1).fill(0);
    els = [];
    const el = (s, a, b, g, j = 0, tag) => { els.push({ s, a, b, g, j, tag }); if (a) G[a][a] += g; if (b) G[b][b] += g; if (a && b) { G[a][b] -= g; G[b][a] -= g; } if (j) { if (a) B[a] += j; if (b) B[b] -= j; } };
    for (let i = 1; i <= N; i++) G[i][i] += 1e-9; // gmin
    for (const w of wires) el(null, w.na, w.nb, SHORT, 0, { wire: w });
    for (const s of shapes) {
      const k = kindOf(s), p = prm(s), z = st(s);
      switch (k) {
        case 'R': el(s, n(s, 0), n(s, 1), 1 / Math.max(1e-3, p.R)); break;
        case 'POT': { const pos = VI.clamp(p.pos, 0, 100) / 100; el(s, n(s, 0), n(s, 2), 1 / Math.max(1e-3, p.R * pos), 0, { part: 1 }); el(s, n(s, 2), n(s, 1), 1 / Math.max(1e-3, p.R * (1 - pos)), 0, { part: 2 }); break; }
        case 'C': el(s, n(s, 0), n(s, 1), OPEN); break;
        case 'W': case 'METER': case 'AM': el(s, n(s, 0), n(s, 1), SHORT); break;
        case 'VM': el(s, n(s, 0), n(s, 1), 1e-7); break;
        case 'SW': el(s, n(s, 0), n(s, 1), z.closed ? SHORT : OPEN); break;
        case 'PUSH': { const c = p.nc ? !z.pressed : !!z.pressed; el(s, n(s, 0), n(s, 1), c ? SHORT : OPEN); break; }
        case 'SPDT': el(s, n(s, 0), n(s, 1), z.pos === 1 ? SHORT : OPEN); el(s, n(s, 0), n(s, 2), z.pos === 2 ? SHORT : OPEN); break;
        case 'BRK': el(s, n(s, 0), n(s, 1), z.closed && !z.tripped ? SHORT : OPEN); break;
        case 'FUSE': el(s, n(s, 0), n(s, 1), z.blown ? OPEN : SHORT); break;
        case 'CONT': { const r = ref(s), c = r && hasCoil(r) ? (p.nc ? !coilOn[r] : !!coilOn[r]) : z.closed; z.closed = c; el(s, n(s, 0), n(s, 1), c ? SHORT : OPEN); break; }
        case 'COIL': el(s, n(s, 0), n(s, 1), p.Pn / (p.Vn * p.Vn)); break;
        case 'LAMP': el(s, n(s, 0), n(s, 1), z.burned ? OPEN : p.Pn / (p.Vn * p.Vn)); break;
        case 'MOTOR': el(s, n(s, 0), n(s, 1), p.Pn / (p.Vn * p.Vn)); break;
        case 'LOAD1': el(s, n(s, 0), 0, p.Pn / (p.Vn * p.Vn)); break;
        case 'V': { const g = 1 / Math.max(1e-4, p.Rint); el(s, n(s, 0), n(s, 1), g, g * p.V, { src: 1 }); break; }
        case 'SRC1': { const g = 1 / Math.max(1e-4, p.Rint); el(s, n(s, 0), 0, g, g * p.V, { src: 1 }); break; }
        case 'I': el(s, n(s, 0), n(s, 1), OPEN, p.I, { isrc: 1 }); break;
        case 'D': case 'LED': case 'Z': {
          const Ron = k === 'LED' ? 8 : .2;
          if (z.burned) { el(s, n(s, 0), n(s, 1), OPEN); break; }
          if (z.on === 'f') el(s, n(s, 0), n(s, 1), 1 / Ron, p.Vf / Ron);
          else if (z.on === 'r') el(s, n(s, 1), n(s, 0), 1 / Ron, p.Vz / Ron, { rev: 1 });
          else el(s, n(s, 0), n(s, 1), OPEN);
          break;
        }
        case 'NPN': case 'PNP': {
          const [bb, cc, ee] = [n(s, 0), n(s, 1), n(s, 2)];
          if (k === 'NPN') { el(s, bb, ee, z.be ? 1 / 50 : OPEN, z.be ? .7 / 50 : 0, { be: 1 }); el(s, cc, ee, z.on ? 2 : OPEN, 0, { ce: 1 }); }
          else { el(s, ee, bb, z.be ? 1 / 50 : OPEN, z.be ? .7 / 50 : 0, { be: 1 }); el(s, ee, cc, z.on ? 2 : OPEN, 0, { ce: 1 }); }
          break;
        }
        case 'NMOS': el(s, n(s, 1), n(s, 2), z.on ? 10 : OPEN, 0, { ds: 1 }); el(s, n(s, 0), n(s, 2), OPEN); break;
      }
    }
    V = solve(G, B, N);
    const I = e => e.g * (V[e.a] - V[e.b]) - e.j;
    // atualizar elementos não lineares
    let changed = false;
    for (const s of shapes) {
      const k = kindOf(s), p = prm(s), z = st(s);
      const mine = els.filter(e => e.s === s);
      if (k === 'D' || k === 'LED' || k === 'Z') {
        if (z.burned) continue;
        const va = V[n(s, 0)], vk = V[n(s, 1)], e = mine[0], cur = I(e);
        let nx = z.on || '';
        if (nx === 'f' && cur < 0) nx = '';
        else if (nx === 'r' && cur < 0) nx = '';
        else if (!nx && va - vk > p.Vf + 1e-6) nx = 'f';
        else if (!nx && k === 'Z' && vk - va > p.Vz + 1e-6) nx = 'r';
        if (nx !== (z.on || '')) { z.on = nx; changed = true; }
      } else if (k === 'NPN' || k === 'PNP') {
        const be = mine.find(e => e.tag?.be), ib = I(be);
        const vbe = k === 'NPN' ? V[n(s, 0)] - V[n(s, 2)] : V[n(s, 2)] - V[n(s, 0)];
        let nbe = z.be ? ib > 0 : vbe > .7, non = nbe && ib > 1e-5;
        if (!!z.be !== nbe || !!z.on !== non) { z.be = nbe; z.on = non; changed = true; }
      } else if (k === 'NMOS') {
        const on = V[n(s, 0)] - V[n(s, 2)] > p.Vth;
        if (!!z.on !== on) { z.on = on; changed = true; }
      } else if (k === 'COIL') {
        const v = Math.abs(V[n(s, 0)] - V[n(s, 1)]), on = z.on ? v > .4 * p.Vn : v > .65 * p.Vn;
        if (!!z.on !== on) { z.on = on; const r = ref(s); if (r) coilOn[r] = on; changed = true; }
      }
    }
    if (changed) continue;
    // proteções: dispara a mais sobrecarregada de cada vez (seletividade)
    let worst = null, wr = 0;
    for (const s of shapes) {
      const k = kindOf(s), p = prm(s), z = st(s), e = els.find(x => x.s === s);
      if (!e) continue;
      const cur = Math.abs(I(e));
      let r = 0;
      if (k === 'BRK' && z.closed && !z.tripped) r = cur / (p.In * 1.05);
      if (k === 'FUSE' && !z.blown) r = cur / (p.In * 1.1);
      if ((k === 'LED' || k === 'D' || k === 'Z') && !z.burned && z.on) r = cur / (p.Imax * 1.6);
      if (k === 'LAMP' && !z.burned) r = (cur * cur / e.g) / (p.Pn * 1.6);
      if (r > 1 && r > wr) { wr = r; worst = { s, k, cur }; }
    }
    if (!worst) break;
    const z = st(worst.s), nm = label(worst.s);
    if (worst.k === 'BRK') { z.tripped = true; event(`⚡ ${nm} disparou (${fmt(worst.cur, 'A')} > ${fmt(prm(worst.s).In, 'A')})`, 'warn'); }
    else if (worst.k === 'FUSE') { z.blown = true; event(`🔥 ${nm} fundiu (${fmt(worst.cur, 'A')})`, 'warn'); }
    else { z.burned = true; z.on = ''; event(`💥 ${nm} queimou (${fmt(worst.cur, 'A')})`, 'err'); }
  }
  // resultados
  const I = e => e.g * (V[e.a] - V[e.b]) - e.j;
  const comp = {}, wireI = new Map();
  let vmax = 0;
  for (const e of els) {
    if (e.tag?.wire) { wireI.set(e.tag.wire.c.id, I(e)); continue; }
    if (!e.s) continue;
    const r = comp[e.s.id] ??= { v: 0, i: 0, p: 0 };
    const v = V[e.a] - V[e.b], i = I(e), pri = e.tag?.ce || e.tag?.ds ? 2 : e.tag?.be ? 0 : 1;
    r.p += v * i;
    if (r.pri === undefined || pri > r.pri || (pri === r.pri && Math.abs(i) > Math.abs(r.i))) { r.v = v; r.i = i; r.pri = pri; }
  }
  for (const s of shapes) {
    const k = kindOf(s), p = prm(s);
    if (k === 'V' || k === 'SRC1') { vmax = Math.max(vmax, Math.abs(p.V)); const r = comp[s.id]; if (r && Math.abs(r.i) > .5 * p.V / Math.max(1e-4, p.Rint)) event(`⚠ Curto-circuito em ${label(s)} (${fmt(Math.abs(r.i), 'A')})`, 'err', true); }
    if (k === 'SRC1' || k === 'LOAD1') { const r = comp[s.id]; if (r) r.v = V[n(s, 0)]; }
  }
  return { V, comp, wireI, vmax: vmax || Math.max(1, ...V.map(Math.abs)), nodeOfWire: w => w };
}

/* ---------- lógica digital ---------- */
function digital(net) {
  const { shapes, wires } = net, val = new Map();
  const nk = (s, i) => net.dnet(s, i);
  const get = (s, i) => val.get(nk(s, i)) ?? 0;
  const gates = shapes.filter(s => ['GATE', 'GATE1', 'DFF', 'LIN', 'CLK', 'LVCC'].includes(kindOf(s)));
  if (!gates.length && !shapes.some(s => kindOf(s) === 'LOUT')) return null;
  const drive = () => {
    let ch = false;
    const set = (s, i, v) => { const k = nk(s, i); if (val.get(k) !== v) { val.set(k, v); ch = true; } };
    for (const s of gates) {
      const k = kindOf(s), z = st(s), f = def(s).f;
      if (k === 'LIN') set(s, 0, z.v ? 1 : 0);
      else if (k === 'CLK') set(s, 0, z.v ? 1 : 0);
      else if (k === 'LVCC') set(s, 0, 1);
      else if (k === 'GATE') set(s, 2, f(get(s, 0), get(s, 1)));
      else if (k === 'GATE1') set(s, 1, f(get(s, 0)));
      else if (k === 'DFF') { set(s, 2, z.q ? 1 : 0); set(s, 3, z.q ? 0 : 1); }
    }
    return ch;
  };
  for (let i = 0; i < 40 && drive(); i++);
  // flanco ascendente dos flip-flops
  let edge = false;
  for (const s of gates.filter(s => kindOf(s) === 'DFF')) { const z = st(s), c = get(s, 1); if (c && !z.clk) { const d = get(s, 0); if ((z.q || 0) !== d) { z.q = d; edge = true; } } z.clk = c; }
  if (edge) for (let i = 0; i < 40 && drive(); i++);
  const wireVal = new Map();
  for (const w of wires) { const k = net.dnetKey(w.ka); if (val.has(k)) wireVal.set(w.c.id, val.get(k)); }
  const outs = {};
  shapes.filter(s => kindOf(s) === 'LOUT').forEach(s => outs[s.id] = get(s, 0));
  return { wireVal, outs };
}

/* ---------- eventos ---------- */
function event(msg, lvl = 'info', once) {
  if (once && SM.events.some(e => e.msg === msg)) return;
  SM.events.unshift({ msg, lvl, t: new Date() });
  SM.events = SM.events.slice(0, 12);
  if (lvl !== 'info') VI.toast(msg, 3500);
}

/* ---------- executar ---------- */
VI.simRun = () => {
  if (!SM.on) return;
  try {
    const net = buildNet();
    const a = analog(net), d = digital(net);
    SM.res = { net, a, d };
  } catch (e) { console.error(e); VI.toast('Simulação: ' + e.message); }
  VI.renderSim(); VI.emit('simulated');
};
let rq = 0;
const reRun = () => { if (!SM.on || rq) return; rq = requestAnimationFrame(() => { rq = 0; VI.simRun(); }); };
VI.on('change', reRun);
VI.on('page', reRun);
VI.on('doc', () => { if (SM.on) VI.simStop(); });
VI.on('render', () => { if (SM.on) VI.renderSim(); });

VI.simStart = () => {
  VI.finishEdit?.(true);
  SM.on = true; SM.t0 = performance.now(); SM.events = [];
  document.body.classList.add('sim-on');
  VI.clearSelection();
  event('▶ Simulação iniciada');
  clearInterval(SM.timer);
  SM.timer = setInterval(() => {
    const clocks = VI.shapes().filter(s => kindOf(s) === 'CLK'); if (!clocks.length) return;
    const now = performance.now();
    let ch = false;
    clocks.forEach(s => { const z = st(s), half = 500 / Math.max(.1, prm(s).Hz); if (!z.last || now - z.last >= half) { z.v = z.v ? 0 : 1; z.last = now; ch = true; } });
    if (ch) VI.simRun();
  }, 50);
  VI.simRun(); VI.emit('simstate');
};
VI.simStop = () => {
  SM.on = false; clearInterval(SM.timer);
  document.body.classList.remove('sim-on');
  $('simLayer').innerHTML = '';
  VI.requestRender(); VI.emit('simstate'); VI.emit('selection');
};
VI.simReset = () => { SM.st = {}; SM.events = []; event('↺ Estados repostos'); VI.simRun(); };

/* ---------- interação ---------- */
VI.simHit = (x, y) => {
  const s = VI.shapeAt(x, y, 6 / S.view.z);
  return s && INTERACTIVE.has(kindOf(s)) ? s : null;
};
VI.simDown = (e, p) => {
  const s = VI.simHit(p.x, p.y); if (!s) return false;
  const k = kindOf(s), z = st(s), p0 = prm(s), nm = label(s);
  e.preventDefault();
  if (k === 'SW') { z.closed = !z.closed; event(`${nm}: ${z.closed ? 'ligado' : 'desligado'}`); }
  else if (k === 'PUSH') { z.pressed = true; SM.pressed = s.id; }
  else if (k === 'SPDT') { z.pos = z.pos === 1 ? 2 : 1; event(`${nm}: posição ${z.pos}`); }
  else if (k === 'BRK') { if (z.tripped) { z.tripped = false; z.closed = true; event(`${nm} rearmado`); } else { z.closed = !z.closed; event(`${nm}: ${z.closed ? 'ligado' : 'desligado'}`); } }
  else if (k === 'FUSE') { if (z.blown) { z.blown = false; event(`${nm} substituído`); } else return false; }
  else if (k === 'CONT') { const r = ref(s); if (r && VI.shapes().some(x => kindOf(x) === 'COIL' && ref(x) === r)) { VI.toast(`${nm} é comandado pela bobina ${r}`); return true; } z.closed = !z.closed; }
  else if (k === 'LIN') { z.v = z.v ? 0 : 1; }
  else if (k === 'POT') { const pos = ((p0.pos ?? 50) + 25) % 125; s.sim = { ...(s.sim || {}), pos: pos > 100 ? 0 : pos }; event(`${nm}: cursor a ${s.sim.pos}%`); }
  else if (['LED', 'LAMP', 'D', 'Z'].includes(k)) { if (z.burned) { z.burned = false; event(`${nm} substituído`); } else return false; }
  VI.simRun();
  return true;
};
VI.simUp = () => { if (!SM.pressed) return; const s = VI.byId(SM.pressed); SM.pressed = null; if (s) { st(s).pressed = false; VI.simRun(); } };
window.addEventListener('pointerup', () => VI.simUp());

/* ---------- desenho ---------- */
const bw = text => Math.max(18, text.length * 6.2 + 8);
/* posição da etiqueta: texto do símbolo à direita → etiqueta por baixo; texto em baixo → etiqueta por cima */
const badgeAt = (s, text, cls, k = 0) => {
  const b = VI.bbox(s), tb = VI.textBox(s), w = bw(text);
  if (tb.x >= s.w - 1 && !s.rot) return badge(b.x + b.w / 2 - w / 2, b.y + b.h + 12 + k * 17, text, cls);
  return badge(b.x + b.w / 2 - w / 2, b.y - 9 - k * 17, text, cls);
};
const badge = (x, y, text, cls = '') => {
  const w = bw(text);
  return `<g class="sim-badge ${cls}" transform="translate(${VI.r2(x)} ${VI.r2(y)})"><rect x="0" y="-9" width="${VI.r2(w)}" height="15" rx="3"/><text x="${VI.r2(w / 2)}" y="2.5" text-anchor="middle">${VI.esc(text)}</text></g>`;
};
const vColor = (v, vmax) => { const t = VI.clamp(Math.abs(v) / (vmax || 1), 0, 1); return VI.mixHex('#2f6fb5', '#e3352b', t); };
VI.renderSim = () => {
  const L = $('simLayer'); if (!L) return;
  if (!SM.on || !SM.res) { L.innerHTML = ''; return; }
  const { net, a, d } = SM.res, out = [], o = SM.opts;
  const n = net.node;
  // fios
  for (const w of net.wires) {
    const c = w.c, g = VI.connGeom(c);
    let pts = g.curve ? [...Array(17)].map((_, i) => VI.bezierPoint(g.pts, i / 16)) : g.pts;
    const dv = d?.wireVal.get(c.id);
    const path = 'M' + pts.map(p => `${VI.r2(p.x)} ${VI.r2(p.y)}`).join('L');
    if (dv !== undefined) { out.push(`<path d="${path}" class="sim-logic ${dv ? 'hi' : 'lo'}"><title>Lógica: ${dv}</title></path>`); continue; }
    const v = (a.V[w.na] + a.V[w.nb]) / 2, cur = a.wireI.get(c.id) || 0;
    if (o.volt && Math.abs(v) > a.vmax * .005) out.push(`<path d="${path}" class="sim-volt" stroke="${vColor(v, a.vmax)}"><title>${fmt(v, 'V')} · ${fmt(Math.abs(cur), 'A')}</title></path>`);
    if (o.flow && Math.abs(cur) > 1e-5) {
      const rev = cur < 0 ? 'M' + [...pts].reverse().map(p => `${VI.r2(p.x)} ${VI.r2(p.y)}`).join('L') : path;
      const dur = VI.clamp(2.4 - Math.log10(Math.abs(cur) * 1000 + 1) * .55, .25, 2.6);
      out.push(`<path d="${rev}" class="sim-flow" style="animation-duration:${dur.toFixed(2)}s"/>`);
    }
  }
  // componentes
  for (const s of net.shapes) {
    const k = kindOf(s), z = st(s), p = prm(s), r = a.comp[s.id], c = VI.center(s), b = VI.bbox(s);
    const T = i => VI.portWorld(s, VI.portsOf(s)[i]);
    const bx = b.x + b.w + 4, by = b.y + 8; void bx; void by;
    const closedLine = (i, j, on) => { const A = T(i), B = T(j); return on ? `<path d="M${A.x} ${A.y}L${B.x} ${B.y}" class="sim-closed"/>` : ''; };
    switch (k) {
      case 'SW': case 'PUSH': case 'CONT': case 'BRK': case 'FUSE': {
        const on = k === 'SW' ? z.closed : k === 'PUSH' ? (p.nc ? !z.pressed : !!z.pressed) : k === 'CONT' ? z.closed : k === 'BRK' ? z.closed && !z.tripped : !z.blown;
        out.push(closedLine(0, 1, on));
        if (k === 'BRK' && z.tripped) out.push(badgeAt(s, 'DISPAROU', 'err'));
        else if (k === 'FUSE' && z.blown) out.push(badgeAt(s, 'FUNDIDO', 'err'));
        else out.push(`<circle cx="${VI.r2(b.x + b.w)}" cy="${VI.r2(b.y)}" r="4" class="${on ? 'sim-on-dot' : 'sim-off-dot'}"/>`);
        if (o.labels && on && r && Math.abs(r.i) > 1e-4 && k !== 'FUSE') out.push(badgeAt(s, fmt(Math.abs(r.i), 'A'), 'val'));
        break;
      }
      case 'SPDT': out.push(closedLine(0, z.pos === 2 ? 2 : 1, true)); break;
      case 'LAMP': {
        if (z.burned) { out.push(badgeAt(s, 'QUEIMADA', 'err')); break; }
        const P = r ? Math.abs(r.p) : 0, br = VI.clamp(P / p.Pn, 0, 1.2), R = Math.max(b.w, b.h) * .45;
        if (br > .02) out.push(`<circle cx="${c.x}" cy="${c.y}" r="${R * (1.6 + br)}" fill="url(#simGlowY)" opacity="${VI.clamp(br, .15, 1)}" class="sim-glow"/>`);
        if (o.labels && r && br > .02) out.push(badgeAt(s, `${fmt(Math.abs(r.v), 'V')} · ${fmt(P, 'W')}`, 'val'));
        break;
      }
      case 'LED': case 'D': case 'Z': {
        if (z.burned) { out.push(badgeAt(s, 'QUEIMADO', 'err')); break; }
        if (k === 'LED' && r && r.i > 1e-4) { const br = VI.clamp(r.i / .02, .15, 1.2); const col = /verde|green/i.test(VI.plainText(s)) ? 'G' : /azul|blue/i.test(VI.plainText(s)) ? 'B' : 'R'; out.push(`<circle cx="${c.x - b.w * .1}" cy="${c.y + b.h * .1}" r="${b.w * (.55 + br * .4)}" fill="url(#simGlow${col})" opacity="${br}" class="sim-glow"/>`); }
        if (o.labels && r && Math.abs(r.i) > 1e-5) out.push(badgeAt(s, fmt(r.i, 'A'), 'val'));
        break;
      }
      case 'MOTOR': case 'LOAD1': {
        const P = r ? Math.abs(r.p) : 0, run = P > .15 * p.Pn;
        if ((k === 'MOTOR' || def(s).motor) && run) { const R = Math.min(b.w, b.h) * .45, cy = k === 'LOAD1' ? b.y + b.h * .62 : c.y; out.push(`<g transform="translate(${c.x} ${cy})"><g class="sim-spin" style="animation-duration:${VI.clamp(1.2 * p.Pn / P, .4, 4).toFixed(2)}s"><path d="M${R} 0A${R} ${R} 0 1 1 0 ${-R}" class="sim-rot"/><path d="M0 ${-R}l6 -4v8z" class="sim-rotk"/></g></g>`); }
        else if (k === 'LOAD1' && run) out.push(`<rect x="${b.x}" y="${b.y + b.h * .26}" width="${b.w}" height="${b.h * .74}" class="sim-heat"/>`);
        if (o.labels && r && P > 1e-3) out.push(badgeAt(s, `${fmt(P, 'W')} · ${fmt(Math.abs(r.i), 'A')}`, 'val'));
        break;
      }
      case 'COIL': if (z.on) out.push(`<rect x="${b.x - 3}" y="${b.y + b.h * .32}" width="${b.w + 6}" height="${b.h * .36}" class="sim-coil"/>`, badgeAt(s, 'ATRACADO', 'ok')); break;
      case 'VM': out.push(badge(c.x - 26, b.y - 6, r ? fmt(r.v, 'V') : '—', 'lcd')); break;
      case 'AM': out.push(badge(c.x - 26, b.y - 6, r ? fmt(r.i, 'A') : '—', 'lcd')); break;
      case 'METER': { const v0 = a.V[n(s, 0)], P = r ? Math.abs(v0 * r.i) : 0; out.push(badgeAt(s, `${fmt(P, 'W')} · ${fmt(Math.abs(r?.i || 0), 'A')}`, 'lcd')); break; }
      case 'V': case 'SRC1': if (o.labels && r) out.push(badgeAt(s, `${fmt(p.V, 'V')} · ${fmt(Math.abs(r.i), 'A')}`, 'val')); break;
      case 'R': case 'POT': if (o.labels && r && Math.abs(r.i) > 1e-6) out.push(badgeAt(s, `${fmt(Math.abs(r.v), 'V')} · ${fmt(Math.abs(r.i), 'A')}`, 'val')); break;
      case 'C': if (o.labels && r && Math.abs(r.v) > 1e-3) out.push(badgeAt(s, `carregado ${fmt(Math.abs(r.v), 'V')}`, 'val')); break;
      case 'NPN': case 'PNP': case 'NMOS': out.push(badgeAt(s, z.on ? 'CONDUZ' : 'CORTE', z.on ? 'ok' : '')); break;
      case 'LIN': case 'CLK': out.push(badge(b.x - 22, c.y + 1, z.v ? '1' : '0', z.v ? 'hi' : 'lo')); break;
      case 'LOUT': { const v = d?.outs[s.id]; if (v) out.push(`<circle cx="${b.x + b.w}" cy="${c.y}" r="16" fill="url(#simGlowG)" class="sim-glow"/>`); out.push(badge(b.x + b.w + 6, c.y + 1, v ? '1' : '0', v ? 'hi' : 'lo')); break; }
      case 'DFF': out.push(badgeAt(s, 'Q=' + (z.q ? 1 : 0), z.q ? 'hi' : 'lo')); break;
    }
  }
  L.innerHTML = out.join('');
};

/* ---------- painel de resultados ---------- */
const rows = () => {
  if (!SM.res) return '';
  const { a, d, net } = SM.res, list = [];
  for (const s of net.shapes) {
    const k = kindOf(s), r = a.comp[s.id], z = st(s);
    if (['NODE', 'GND', 'W', 'GATE', 'GATE1'].includes(k)) continue;
    let state = '';
    if (k === 'SW' || k === 'CONT') state = z.closed ? 'fechado' : 'aberto';
    if (k === 'BRK') state = z.tripped ? 'disparou' : z.closed ? 'ligado' : 'desligado';
    if (k === 'FUSE') state = z.blown ? 'fundido' : 'ok';
    if (k === 'PUSH') state = z.pressed ? 'premido' : 'solto';
    if (k === 'COIL') state = z.on ? 'atracada' : 'repouso';
    if (z.burned) state = 'queimado';
    if (k === 'LIN' || k === 'CLK') state = 'nível ' + (z.v ? 1 : 0);
    if (k === 'LOUT') state = 'nível ' + (d?.outs[s.id] ?? 0);
    if (k === 'DFF') state = 'Q = ' + (z.q ? 1 : 0);
    const sw = ['SW', 'PUSH', 'SPDT', 'BRK', 'FUSE', 'CONT', 'AM', 'METER'].includes(k), vv = k === 'SRC1' || k === 'LOAD1' ? r?.v : r?.v;
    const P = k === 'METER' ? Math.abs((SM.res.a.V[SM.res.net.node(s, 0)] || 0) * (r?.i || 0)) : r ? Math.abs(r.p) : 0;
    list.push(`<tr data-sel="${s.id}"><td>${VI.esc(label(s))}</td><td>${r && !sw ? fmt(Math.abs(vv), 'V') : ''}</td><td>${r && Math.abs(r.i) > 1e-7 ? fmt(Math.abs(r.i), 'A') : r ? '0 A' : ''}</td><td>${(!sw || k === 'METER') && P > 1e-6 ? fmt(P, 'W') : ''}</td><td>${state}</td></tr>`);
  }
  return list.join('');
};
VI.simPaneHTML = () => {
  const sel = VI.selShapes()[0];
  let html = `<div class="sim-state"><span class="sim-pulse"></span><b>Em simulação</b><small>Clique nos interruptores, botões, disjuntores e entradas lógicas</small></div>`;
  if (sel && def(sel)) html += `<details class="fp-sec" open><summary>${VI.esc(label(sel))}</summary><div class="fp-body">${paramFields(sel)}</div></details>`;
  html += `<details class="fp-sec" open><summary>Eventos</summary><div class="fp-body"><ul class="sim-events">${SM.events.map(e => `<li class="${e.lvl}"><time>${e.t.toLocaleTimeString('pt-PT')}</time>${VI.esc(e.msg)}</li>`).join('') || '<li class="muted">Sem eventos.</li>'}</ul></div></details>`;
  html += `<details class="fp-sec" open><summary>Medições</summary><div class="fp-body"><table class="sim-tbl"><thead><tr><th>Componente</th><th>V</th><th>I</th><th>P</th><th>Estado</th></tr></thead><tbody>${rows()}</tbody></table></div></details>`;
  return html;
};
const paramFields = s => {
  const k = kindOf(s), p = prm(s), list = PARAMS[k] || [];
  if (!list.length) return '<p class="fp-note muted">Sem parâmetros.</p>';
  return list.map(([key, lbl, u]) => `<label class="fp-row"><span>${lbl}</span><span class="fp-num"><input type="number" data-simk="${key}" value="${p[key]}" step="any"><em>${u}</em></span></label>`).join('') + (k === 'CONT' || k === 'COIL' ? `<p class="fp-note muted">Contactos e bobinas com a mesma referência (1.ª palavra do texto, ex.: K1) funcionam juntos.</p>` : '');
};
VI.simFormatSection = s => {
  if (!def(s)) return '';
  const k = kindOf(s);
  if (['NODE', 'GND', 'GATE', 'GATE1', 'LOUT', 'LVCC', 'VM', 'AM', 'W', 'METER'].includes(k) && !PARAMS[k]) return `<details class="fp-sec"><summary>Simulação</summary><div class="fp-body"><p class="fp-note muted">Componente simulado (sem parâmetros).</p></div></details>`;
  return `<details class="fp-sec" open><summary>Parâmetros de simulação</summary><div class="fp-body">${paramFields(s)}</div></details>`;
};
$('fpBody').addEventListener('change', e => {
  const el = e.target; if (!el.dataset?.simk) return;
  e.stopImmediatePropagation();
  const s = VI.selShapes()[0]; if (!s) return;
  const v = parseFloat(String(el.value).replace(',', '.')); if (!isFinite(v)) return;
  VI.commit(); s.sim = { ...(s.sim || {}), [el.dataset.simk]: v };
  // repõe estado de componentes queimados/disparados ao mudar valores
  const z = SM.st[s.id]; if (z) { delete z.burned; delete z.blown; z.tripped = false; }
  VI.changed();
}, true);
$('fpBody').addEventListener('click', e => { const tr = e.target.closest('[data-sel]'); if (tr) { VI.setSelection([tr.dataset.sel]); } });

/* ---------- verificação ---------- */
VI.simCheck = () => {
  const sh = VI.shapes(), sup = sh.filter(def), uns = sh.filter(s => VI.def(s).kind === 'symbol' && !def(s));
  const net = buildNet(), conn = new Set();
  net.wires.forEach(w => { conn.add(w.ka); conn.add(w.kb); });
  const loose = sup.filter(s => !['NODE', 'GND'].includes(kindOf(s)) && VI.portsOf(s).some((_, i) => !conn.has(key(s, i))));
  const srcs = sup.filter(s => ['V', 'SRC1', 'I'].includes(kindOf(s)));
  const logic = sup.filter(s => ['LIN', 'CLK', 'LVCC'].includes(kindOf(s)));
  const items = [];
  items.push(`<li class="${srcs.length || logic.length ? 'ok' : 'err'}">${srcs.length} fonte(s) de energia${logic.length ? ` e ${logic.length} entrada(s) lógica(s)` : ''}${srcs.length || logic.length ? '' : ' — acrescente uma bateria, fonte ou alimentação da rede'}</li>`);
  items.push(`<li class="ok">${sup.length} componente(s) simuláveis · ${net.wires.length} fio(s)</li>`);
  if (loose.length) items.push(`<li class="warn">Terminais sem fio: ${loose.slice(0, 12).map(s => VI.esc(label(s))).join(', ')}${loose.length > 12 ? '…' : ''}</li>`);
  if (uns.length) items.push(`<li class="warn">Não simulados (só desenho): ${[...new Set(uns.map(s => VI.def(s).name))].join(', ')}</li>`);
  const coils = sup.filter(s => kindOf(s) === 'COIL').map(ref), conts = sup.filter(s => kindOf(s) === 'CONT');
  conts.forEach(s => { if (!coils.includes(ref(s))) items.push(`<li class="warn">Contacto «${VI.esc(label(s))}» sem bobina com a mesma referência — funciona como interruptor manual.</li>`); });
  VI.modal('Verificar circuito', `<ul class="sim-check">${items.join('')}</ul><p class="muted">A simulação calcula o regime estacionário (corrente contínua; fontes CA com o valor eficaz). Condensadores ficam em aberto e bobinas em curto.</p>`);
};
VI.simTableCSV = () => {
  if (!SM.res) VI.simRun();
  const { a, net } = SM.res || {}; if (!a) return;
  const lines = ['Componente;Tensão (V);Corrente (A);Potência (W)'];
  for (const s of net.shapes) { const r = a.comp[s.id]; if (!r) continue; lines.push([label(s), r.v.toFixed(4), r.i.toFixed(6), r.p.toFixed(4)].map(x => String(x).replace('.', ',')).join(';')); }
  VI.download('﻿' + lines.join('\r\n'), 'medicoes-simulacao.csv', 'text/csv;charset=utf-8');
};
})();
