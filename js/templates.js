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
