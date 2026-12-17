/* Modelos */
'use strict';
(() => {
const S = VI.state;
const build = (title, fn) => {
  const d = VI.newDoc(title), prev = S.doc, pi = S.pageIndex;
  S.doc = d; S.pageIndex = 0;
  try { fn(d, d.pages[0]); } finally { S.doc = prev; S.pageIndex = pi; }
  return d;
};
const T2 = (a, b) => b ? [{ r: [{ t: a, b: true }] }, { r: [{ t: b }] }] : [{ r: [{ t: a }] }];
const add = (pg, type, x, y, w, h, text) => { const s = VI.makeShape(type, x, y, w, h); if (text) s.text = Array.isArray(text) ? text : T2(text); pg.shapes.push(s); return s; };
const link = (pg, a, b, o = {}) => { const c = VI.makeConn({ s: a.id, p: o.pa || null }, { s: b.id, p: o.pb || null }, o); delete c.pa; delete c.pb; pg.conns.push(c); return c; };

const T1 = t => [{ r: [{ t }] }];
const TL = (...lines) => lines.map((t, i) => ({ r: [{ t, b: i === 0 }] }));
const sym = (pg, type, x, y, text, w, h) => { const s = VI.makeShape(type, x, y, w, h); if (text) s.text = text; pg.shapes.push(s); return s; };
const wire = (pg, a, pa, b, pb, o = {}) => { const c = VI.makeConn(a.id ? { s: a.id, p: pa } : a, b.id ? { s: b.id, p: pb } : b, { ...VI.WIRE(), ...o }); pg.conns.push(c); return c; };
const heading = (pg, t, sub) => { const h = add(pg, 'title', 60, 34, 700, 44, [{ r: [{ t, b: true }] }]); h.align = 'left'; h.fs = VI.fromPt(18); if (sub) { const s2 = add(pg, 'text', 60, 76, 700, 26, [{ r: [{ t: sub }] }]); s2.align = 'left'; s2.fc = '#55635b'; } };
const block = (pg, a, b) => { const tb = sym(pg, 'titleBlock', 868, 748, TL('ISQAPAVE', a), 300, 72); tb.data = { Desenhou: '', Verificou: '', Data: new Date().toLocaleDateString('pt-PT'), Revisão: '0' }; void b; };

VI.TEMPLATES = [
  { id: 'blank', name: 'Desenho em branco', desc: 'Página A4 horizontal vazia', make: () => build('Desenho1', () => { }) },
  {
    id: 'org-isqapave', name: 'Organigrama ISQAPAVE', desc: 'Organigrama Nominal Geral · 16-05-2026', make: () => {
      const d = VI.validateDoc(VI.copy(VI.ORG_ISQAPAVE_2026));
      d.id = VI.uid('d'); d.created = d.updated = new Date().toISOString();
      return d;
    },
  },
  {
    id: 'org-isqapave-2026-all', name: 'Organigramas ISQAPAVE 2026', desc: 'Nominal 16-05-2026 + Geral Funcional 31-12-2026 (2 páginas)', make: () => {
      const a = VI.copy(VI.ORG_ISQAPAVE_2026), b = VI.copy(VI.ORG_ISQAPAVE_FUNC_2026);
      a.pages.push(...b.pages); Object.assign(a.assets, b.assets);
      a.title = 'Organigramas ISQAPAVE 2026';
      const d = VI.validateDoc(a);
      d.id = VI.uid('d'); d.created = d.updated = new Date().toISOString();
      return d;
    },
  },
  {
    id: 'org-isqapave-func-2026', name: 'Organigrama Geral Funcional (2026)', desc: 'Angolanização · Indicadores RH 31-12-2026', make: () => {
      const d = VI.validateDoc(VI.copy(VI.ORG_ISQAPAVE_FUNC_2026));
      d.id = VI.uid('d'); d.created = d.updated = new Date().toISOString();
      return d;
    },
  },
  {
    id: 'org-isqapave-2023', name: 'Organigrama Geral Funcional (2023)', desc: 'Angolanização das posições · 24-10-2023', make: () => {
      const d = VI.validateDoc(VI.copy(VI.ORG_ISQAPAVE_2023));
      d.id = VI.uid('d'); d.created = d.updated = new Date().toISOString();
      return d;
    },
  },
  {
    id: 'org-isqapave-2024', name: 'Organigrama ISQAPAVE (2024)', desc: 'Versão anterior · Rev. 27 · 13-11-2024', make: () => {
      const d = VI.convertLegacy(VI.LEGACY_ISQAPAVE);
      d.title = 'Organigrama ISQAPAVE — Rev. 27 (2024)';
      d.pages[0].name = 'Nominal Geral · 13-11-2024';
      return d;
    },
  },
  {
    id: 'org', name: 'Organigrama', desc: 'Estrutura hierárquica simples', make: () => build('Organigrama', (d, pg) => {
      pg.name = 'Organigrama';
      const t = add(pg, 'title', 394, 40, 400, 50, [{ r: [{ t: 'Organigrama da Empresa', b: true }] }]); t.fs = VI.fromPt(20);
      const ceo = add(pg, 'orgcard', 519, 130, 150, 56, T2('Gerência', 'Nome'));
      const dirs = [['Direção Administrativa e Financeira', 'Nome'], ['Direção Operacional', 'Nome'], ['Direção Comercial', 'Nome']].map((x, i) => add(pg, 'orgcard', 200 + i * 320, 270, 170, 56, T2(...x)));
      dirs.forEach(dd => link(pg, ceo, dd, { pa: [.5, 1], pb: [.5, 0], ae: 'none', stroke: '#e3352b', sw: 1, mid: 228 }));
      dirs.forEach((dd, i) => [0, 1, 2].forEach(k => { const s = add(pg, 'orgcard', dd.x + 22, 372 + k * 62, 150, 46, T2(['Contabilidade', 'Tesouraria', 'Compras', 'Inspeção', 'Logística', 'Manutenção', 'Vendas', 'Marketing', 'Apoio ao Cliente'][i * 3 + k], 'Nome')); s.grad = 'none'; link(pg, dd, s, { pa: [.065, 1], pb: [0, .5], ae: 'none', stroke: '#e3352b', sw: 1 }); }));
      const asst = add(pg, 'orgassist', 740, 140, 130, 40, T2('Assistente', 'Nome'));
      link(pg, ceo, asst, { ae: 'none', dash: 'dash', stroke: '#e3352b', sw: 1 });
    }),
  },
  {
    id: 'flow', name: 'Fluxograma', desc: 'Processo com decisão', make: () => build('Fluxograma', (d, pg) => {
      pg.name = 'Processo';
      const a = add(pg, 'terminator', 120, 360, 130, 56, 'Início');
      const b = add(pg, 'process', 320, 353, 140, 70, 'Receber pedido');
      const c = add(pg, 'decision', 530, 345, 140, 86, 'Aprovado?');
      const e = add(pg, 'process', 740, 353, 140, 70, 'Executar inspeção');
      const f = add(pg, 'document', 740, 520, 140, 80, 'Emitir relatório');
      const g = add(pg, 'terminator', 950, 360, 130, 56, 'Fim');
      const r = add(pg, 'process', 530, 180, 140, 70, 'Pedir correções');
      link(pg, a, b); link(pg, b, c); link(pg, c, e, { label: 'Sim' }); link(pg, e, f); link(pg, f, g, { pa: [1, .4], pb: [.5, 1] });
      link(pg, c, r, { label: 'Não' }); link(pg, r, b, { pa: [0, .5], pb: [.5, 0] });
      const tt = add(pg, 'title', 80, 60, 500, 50, [{ r: [{ t: 'Fluxograma do processo', b: true }] }]); tt.align = 'left'; tt.fs = VI.fromPt(18);
    }),
  },
  {
    id: 'cross', name: 'Fluxograma interfuncional', desc: 'Raias por departamento', make: () => build('Fluxograma interfuncional', (d, pg) => {
      pg.name = 'Interfuncional';
      const lanes = ['Cliente', 'Comercial', 'Operações'].map((n, i) => { const l = add(pg, 'swimlane', 60, 110 + i * 220, 1070, 220, [{ r: [{ t: n, b: true }] }]); return l; });
      const s1 = add(pg, 'terminator', 140, 190, 130, 56, 'Pedido de inspeção');
      const s2 = add(pg, 'process', 340, 400, 140, 70, 'Preparar proposta');
      const s3 = add(pg, 'decision', 560, 170, 140, 90, 'Aceita?');
      const s4 = add(pg, 'process', 790, 400, 140, 70, 'Agendar trabalho');
      const s5 = add(pg, 'process', 790, 620, 140, 70, 'Executar inspeção');
      const s6 = add(pg, 'document', 990, 612, 120, 80, 'Relatório');
      link(pg, s1, s2); link(pg, s2, s3, { pa: [1, .5], pb: [.5, 1] }); link(pg, s3, s4, { label: 'Sim', pa: [1, .5], pb: [.5, 0] }); link(pg, s4, s5); link(pg, s5, s6);
      const tt = add(pg, 'title', 60, 50, 520, 46, [{ r: [{ t: 'Fluxograma interfuncional', b: true }] }]); tt.align = 'left'; tt.fs = VI.fromPt(18);
    }),
  },
  {
    id: 'unifilar', name: 'Esquema elétrico unifilar', desc: 'Quadro elétrico com disjuntores', make: () => build('Esquema unifilar QE1', (d, pg) => {
      pg.name = 'Unifilar QE1';
      heading(pg, 'Esquema unifilar — Quadro elétrico QE1', 'Alimentação trifásica 400/230 V · 50 Hz');
      const net = add(pg, 'text', 210, 102, 180, 24, T1('Rede 400/230 V')); net.fs = VI.fromPt(9); net.bold = true;
      const meter = sym(pg, 'q_meter', 270, 130, T1('Contador'));
      const q0 = sym(pg, 'q_disc', 280, 240, TL('Q0', 'Interruptor geral 40 A'));
      const id = sym(pg, 'q_rcd', 280, 350, TL('ID', '40 A · 30 mA'));
      const bus = sym(pg, 'q_bus', 230, 480, T1('Barramento 230 V'), 700, 10);
      const sup = { x: 300, y: 100 };
      wire(pg, sup, null, meter, [.5, 0]); wire(pg, meter, [.5, 1], q0, [.5, 0]); wire(pg, q0, [.5, 1], id, [.5, 0]); wire(pg, id, [.5, 1], bus, [.1, .5]);
      const circ = [['Q1', '10 A', 'Iluminação', '3G1,5 mm²'], ['Q2', '16 A', 'Tomadas', '3G2,5 mm²'], ['Q3', '20 A', 'Ar condicionado', '3G4 mm²'], ['Q4', '16 A', 'Bomba de água', '5G2,5 mm²']];
      circ.forEach((c, i) => {
        const px = .2 + i * .2, cx = 230 + 700 * px;
        const q = sym(pg, 'q_breaker', cx - 20, 560, TL(c[0], c[1]));
        wire(pg, bus, [VI.r2(px), .5], q, [.5, 0]);
        if (i === 3) { const m = sym(pg, 'q_motor3', cx - 30, 690, T1('M1')); wire(pg, q, [.5, 1], m, [.5, 0]); }
        else { wire(pg, q, [.5, 1], { x: cx, y: 700 }); const l = add(pg, 'text', cx - 65, 704, 130, 36, TL(c[2], c[3])); l.fs = VI.fromPt(8); }
      });
      const pe = sym(pg, 'q_earthbar', 100, 540, TL('PE', 'Terra de proteção'));
      wire(pg, bus, [0, .5], pe, [.5, 0], { dash: 'dash' });
      block(pg, 'Esquema unifilar QE1');
    }),
  },
  {
    id: 'circuito', name: 'Circuito eletrónico', desc: 'Bateria, interruptor, resistência e LED', make: () => build('Circuito eletrónico', (d, pg) => {
      pg.name = 'Circuito';
      heading(pg, 'Circuito eletrónico — indicador LED', 'Símbolos IEC · arraste dos terminais (círculos vermelhos) para desenhar fios');
      const b = sym(pg, 'e_batt', 200, 200, TL('B1', '9 V'));
      const s = sym(pg, 'e_sw', 320, 190, T1('S1'));
      const r = sym(pg, 'e_resistor', 460, 210, TL('R1', '470 Ω'));
      const led = sym(pg, 'e_led', 600, 190, TL('D1', 'LED vermelho'));
      wire(pg, b, [1, .5], s, [0, .75]); wire(pg, s, [1, .75], r, [0, .5]); wire(pg, r, [1, .5], led, [0, .6]);
      wire(pg, led, [1, .6], b, [0, .5], { mid: 340 });
      const c = sym(pg, 'e_cap', 470, 420, TL('C1', '100 µF'));
      const g = sym(pg, 'e_gnd', 480, 520, T1('GND'));
      const j = sym(pg, 'e_junction', 595, 335, null);
      wire(pg, c, [1, .5], j, [.5, .5]); wire(pg, c, [0, .5], g, [.5, 0], { mid: 440 });
      block(pg, 'Circuito eletrónico');
    }),
  },
  {
    id: 'logica', name: 'Circuito lógico', desc: 'Meio somador com portas lógicas', make: () => build('Circuito lógico', (d, pg) => {
      pg.name = 'Meio somador';
      heading(pg, 'Circuito lógico — meio somador', 'S = A ⊕ B · C = A · B');
      const A = sym(pg, 'l_in', 200, 200, T1('A')), B = sym(pg, 'l_in', 200, 300, T1('B'));
      const X = sym(pg, 'l_xor', 400, 200, T1('U1')), N = sym(pg, 'l_and', 400, 320, T1('U2'));
      const So = sym(pg, 'l_out', 560, 210, T1('S (soma)')), Co = sym(pg, 'l_out', 560, 330, T1('C (transporte)'));
      wire(pg, A, [1, .5], X, [0, .25]); wire(pg, A, [1, .5], N, [0, .25], { mid: 300 });
      wire(pg, B, [1, .5], X, [0, .75], { mid: 320 }); wire(pg, B, [1, .5], N, [0, .75], { mid: 320 });
      wire(pg, X, [1, .5], So, [0, .5]); wire(pg, N, [1, .5], Co, [0, .5]);
      sym(pg, 'e_junction', 295, 205, null); sym(pg, 'e_junction', 315, 305, null);
      block(pg, 'Meio somador');
    }),
  },
  {
    id: 'sim-motor', name: 'Simulação: arranque de motor', desc: 'Contactor com auto-retenção (interativo)', make: () => build('Arranque de motor com contactor', (d, pg) => {
      pg.name = 'Arranque direto';
      heading(pg, 'Arranque direto de motor com contactor K1', 'Separador ⚡ Simular › Iniciar · carregue em S1 (arranque) e S0 (paragem)');
      const Y = 20, P = (t, x, y, text, sim, w, h) => { const q = sym(pg, t, x, y + Y, text, w, h); if (sim) q.sim = sim; return q; };
      const t1 = add(pg, 'text', 90, 112 + Y, 220, 22, T1('Circuito de comando')); t1.bold = true; t1.align = 'left';
      const t2 = add(pg, 'text', 500, 112 + Y, 220, 22, T1('Circuito de potência')); t2.bold = true; t2.align = 'left';
      const sup1 = P('q_supply', 100, 140, TL('Rede', '230 V'));
      const f1 = P('q_fuse', 110, 230, TL('F1', 'Fusível 2 A'), { In: 2 });
      const s0 = P('q_stop', 110, 340, TL('S0', 'Paragem'));
      const s1 = P('q_start', 110, 450, TL('S1', 'Arranque'));
      const k1a = P('q_no', 210, 450, TL('K1', 'auto-retenção'));
      const k1 = P('q_coil', 110, 570, TL('K1', 'Contactor'), { Vn: 230, Pn: 8 });
      const g1 = P('e_gnd', 110, 680, T1('N'));
      const h1 = P('q_pilot', 290, 570, TL('H1', 'Em marcha'));
      const g2 = P('e_gnd', 290, 680, T1('N'));
      wire(pg, sup1, [.5, 1], f1, [.5, 0]); wire(pg, f1, [.5, 1], s0, [.5, 0]); wire(pg, s0, [.5, 1], s1, [.5, 0]); wire(pg, s0, [.5, 1], k1a, [.5, 0]);
      wire(pg, s1, [.5, 1], k1, [.5, 0]); wire(pg, k1a, [.5, 1], k1, [.5, 0]); wire(pg, k1a, [.5, 1], h1, [.5, 0]);
      wire(pg, k1, [.5, 1], g1, [.5, 0]); wire(pg, h1, [.5, 1], g2, [.5, 0]);
      const sup2 = P('q_supply', 520, 140, TL('Rede', '230 V'));
      const q1 = P('q_breaker', 530, 230, TL('Q1', '16 A'), { In: 16 });
      const k1m = P('q_no', 530, 340, TL('K1', 'contacto principal'));
      const f2 = P('q_thermal', 530, 450, TL('F2', 'Térmico 10 A'), { In: 10 });
      const m1 = P('q_motor3', 520, 560, TL('M1', '2,2 kW'), { Vn: 230, Pn: 2200 });
      wire(pg, sup2, [.5, 1], q1, [.5, 0]); wire(pg, q1, [.5, 1], k1m, [.5, 0]); wire(pg, k1m, [.5, 1], f2, [.5, 0]); wire(pg, f2, [.5, 1], m1, [.5, 0]);
      const n = add(pg, 'note', 790, 150, 330, 230, [{ r: [{ t: 'Para testar', b: true }] }, { r: [{ t: '1. Separador ⚡ Simular › Iniciar simulação.' }] }, { r: [{ t: '2. Carregue em S1: a bobina K1 atraca, o contacto de auto-retenção mantém-na ligada, o motor roda e H1 acende.' }] }, { r: [{ t: '3. Carregue em S0 para parar.' }] }, { r: [{ t: '4. Selecione M1 e mude a potência para 3000 W: o térmico F2 dispara. Clique em F2 para rearmar.' }] }]);
      n.fs = VI.fromPt(8.5);
    }),
  },
  {
    id: 'sim-led', name: 'Simulação: LED e lâmpada', desc: 'Interruptores, fusível e aparelhos de medida', make: () => build('Circuito LED e lâmpada', (d, pg) => {
      pg.name = 'Circuito de teste';
      heading(pg, 'Circuito de teste — LED e lâmpada', 'Separador ⚡ Simular › Iniciar · clique em S1 e S2');
      const b1 = sym(pg, 'e_vdc', 100, 330, TL('B1', '12 V')); b1.sim = { V: 12, Rint: .05 };
      const f1 = sym(pg, 'e_fuse', 160, 250, TL('F1', '1 A')); f1.sim = { In: 1 };
      const j1 = sym(pg, 'e_junction', 295, 255, null);
      const s1 = sym(pg, 'e_sw', 340, 230, T1('S1'));
      const r1 = sym(pg, 'e_resistor', 460, 250, TL('R1', '470 Ω')); r1.sim = { R: 470 };
      const d1 = sym(pg, 'e_led', 580, 230, TL('D1', 'LED vermelho'));
      const j4 = sym(pg, 'e_junction', 715, 255, null);
      const s2 = sym(pg, 'e_sw', 340, 370, T1('S2'));
      const l1 = sym(pg, 'e_lamp', 460, 380, TL('L1', '12 V · 5 W'));
      const a1 = sym(pg, 'e_amp', 580, 380, T1('A1'));
      const j6 = sym(pg, 'e_junction', 715, 395, null), j5 = sym(pg, 'e_junction', 715, 515, null);
      const v1 = sym(pg, 'e_volt', 470, 160, T1('V1'));
      wire(pg, b1, [.5, 0], f1, [0, .5]); wire(pg, f1, [1, .5], j1, [.5, .5]); wire(pg, j1, [.5, .5], s1, [0, .75]); wire(pg, s1, [1, .75], r1, [0, .5]); wire(pg, r1, [1, .5], d1, [0, .6]); wire(pg, d1, [1, .6], j4, [.5, .5]);
      wire(pg, j1, [.5, .5], s2, [0, .75]); wire(pg, s2, [1, .75], l1, [0, .5]); wire(pg, l1, [1, .5], a1, [0, .5]); wire(pg, a1, [1, .5], j6, [.5, .5]);
      wire(pg, j4, [.5, .5], j6, [.5, .5]); wire(pg, j6, [.5, .5], j5, [.5, .5]); wire(pg, j5, [.5, .5], b1, [.5, 1]);
      wire(pg, r1, [0, .5], v1, [0, .5]); wire(pg, r1, [1, .5], v1, [1, .5]);
      const n = add(pg, 'note', 800, 150, 320, 250, [{ r: [{ t: 'Para testar', b: true }] }, { r: [{ t: '1. Simular › Iniciar simulação.' }] }, { r: [{ t: '2. Clique em S1: o LED acende (≈ 21 mA); V1 mede a tensão em R1.' }] }, { r: [{ t: '3. Clique em S2: a lâmpada acende e A1 mede a corrente.' }] }, { r: [{ t: '4. Selecione R1 e mude para 10 Ω: o LED queima. Clique no LED para o substituir.' }] }, { r: [{ t: '5. Mude a lâmpada para 24 W: o fusível F1 funde.' }] }]);
      n.fs = VI.fromPt(8.5);
    }),
  },
  {
    id: 'sim-quadro', name: 'Simulação: quadro elétrico', desc: 'Disjuntores e cargas — teste de sobrecarga', make: () => build('Quadro elétrico — simulação', (d, pg) => {
      pg.name = 'Quadro QE1';
      heading(pg, 'Quadro elétrico QE1 — teste de cargas', 'Separador ⚡ Simular › Iniciar · clique nos disjuntores para ligar e desligar circuitos');
      const sup = sym(pg, 'q_supply', 270, 110, TL('Rede', '230 V'));
      const mt = sym(pg, 'q_meter', 270, 190, T1('Contador'));
      const q0 = sym(pg, 'q_breaker', 280, 300, TL('Q0', 'Geral 40 A')); q0.sim = { In: 40 };
      const id = sym(pg, 'q_rcd', 280, 410, TL('ID', '40 A · 30 mA')); id.sim = { In: 40 };
      const bus = sym(pg, 'q_bus', 230, 530, T1('Barramento'), 700, 10);
      wire(pg, sup, [.5, 1], mt, [.5, 0]); wire(pg, mt, [.5, 1], q0, [.5, 0]); wire(pg, q0, [.5, 1], id, [.5, 0]); wire(pg, id, [.5, 1], bus, [.1, .5]);
      [['Q1', 10, 'Iluminação', 1000], ['Q2', 16, 'Tomadas', 3000], ['Q3', 16, 'Ar condicionado', 2500], ['Q4', 16, 'Forno', 4500]].forEach(([q, In, nm, P], i) => {
        const px = .3 + i * .2, cx = 230 + 700 * px;
        const br = sym(pg, 'q_breaker', cx - 20, 580, TL(q, In + ' A')); br.sim = { In };
        const ld = sym(pg, 'q_load', cx - 30, 700, TL(nm, (P / 1000).toLocaleString('pt-PT') + ' kW')); ld.sim = { Vn: 230, Pn: P };
        wire(pg, bus, [VI.r2(px), .5], br, [.5, 0]); wire(pg, br, [.5, 1], ld, [.5, 0]);
      });
      const n = add(pg, 'note', 790, 130, 330, 230, [{ r: [{ t: 'Para testar', b: true }] }, { r: [{ t: '1. Simular › Iniciar simulação: Q4 dispara (4,5 kW / 230 V ≈ 19,6 A > 16 A).' }] }, { r: [{ t: '2. Selecione Q4 e mude o calibre para 25 A, ou reduza a potência do forno; clique em Q4 para rearmar.' }] }, { r: [{ t: '3. Ligue tudo e aumente as cargas: o disjuntor geral Q0 (40 A) dispara.' }] }, { r: [{ t: 'O contador mostra a potência total.' }] }]);
      n.fs = VI.fromPt(8.5);
    }),
  },
  {
    id: 'network', name: 'Diagrama de rede', desc: 'Rede de escritório', make: () => build('Diagrama de rede', (d, pg) => {
      pg.name = 'Rede';
      const net = add(pg, 'cloud', 548, 70, 92, 64, 'Internet');
      const fw = add(pg, 'firewall', 566, 200, 56, 56, 'Firewall');
      const rt = add(pg, 'router', 566, 320, 56, 56, 'Router');
      const sw = add(pg, 'switch', 556, 440, 76, 56, 'Switch principal');
      const kids = [['server', 'Servidor de ficheiros'], ['nas', 'NAS de cópias'], ['pc', 'Postos de trabalho'], ['printer', 'Impressoras'], ['ap', 'Wi-Fi'], ['camera', 'CCTV']].map(([t, n], i) => add(pg, t, 150 + i * 170, 620, 56, 56, n));
      link(pg, net, fw, { ae: 'none' }); link(pg, fw, rt, { ae: 'none' }); link(pg, rt, sw, { ae: 'none' });
      kids.forEach(k => link(pg, sw, k, { ae: 'none', mid: 560, pa: [.5, 1], pb: [.5, 0] }));
      const c = add(pg, 'container', 110, 410, 980, 330, [{ r: [{ t: 'Sede — LAN 192.168.10.0/24', b: true }] }]);
      pg.shapes.splice(pg.shapes.indexOf(c), 1); pg.shapes.unshift(c);
      const tt = add(pg, 'title', 60, 40, 420, 46, [{ r: [{ t: 'Diagrama de rede', b: true }] }]); tt.align = 'left'; tt.fs = VI.fromPt(18);
    }),
  },
];
})();
