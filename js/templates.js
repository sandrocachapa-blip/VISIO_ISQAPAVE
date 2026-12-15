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
    id: 'org-isqapave', name: 'Organigrama ISQAPAVE', desc: 'Organigrama Nominal Geral · Rev. 27', make: () => {
      const d = VI.convertLegacy(VI.LEGACY_ISQAPAVE);
      d.title = 'Organigrama Nominal Geral ISQAPAVE';
      d.pages[0].name = 'Nominal Geral';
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
