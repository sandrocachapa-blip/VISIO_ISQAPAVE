/* Símbolos elétricos e de circuitos (norma IEC 60617 / estilo Visio) */
'use strict';
(() => {
const NS = 'vector-effect="non-scaling-stroke"';
const f4 = v => Math.round(v * 10000) / 10000;
/* desenho num referencial natural W×H; b = corpo preenchido, o = traço, d = traço tracejado,
   k = preenchido a tinta, c = círculos [cx,cy,r,modo], t = textos [x,y,texto,tamanho] */
const sym = (W, H, sp) => (w, h, A) => {
  const ink = A.stroke === 'none' ? '#111111' : A.stroke, sw = A.s.sw || 1;
  let g = `<g transform="scale(${f4(w / W)} ${f4(h / H)})" stroke-linecap="round" stroke-linejoin="round">`;
  if (sp.b) g += `<path d="${sp.b}" fill="${A.fill}" stroke="${ink}" stroke-width="${sw}" ${NS}/>`;
  if (sp.c) g += sp.c.map(([cx, cy, r, m]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${m === 'k' ? ink : m === 'b' ? A.fill : 'none'}" stroke="${ink}" stroke-width="${sw}" ${NS}/>`).join('');
  if (sp.o) g += `<path d="${sp.o}" fill="none" stroke="${ink}" stroke-width="${sw}" ${NS}/>`;
  if (sp.d) g += `<path d="${sp.d}" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-dasharray="3 2.5" ${NS}/>`;
  if (sp.k) g += `<path d="${sp.k}" fill="${ink}" stroke="${ink}" stroke-width="${sw * .6}" ${NS}/>`;
  if (sp.t) g += sp.t.map(([x, y, t, s]) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${s || 12}" fill="${ink}" stroke="none">${t}</text>`).join('');
  return g + '</g>';
};
const STYLE = () => ({ fill: '#ffffff', fill2: '#cccccc', grad: 'none', stroke: '#111111', sw: 1.06, fc: '#111111', fs: VI.fromPt(8), font: 'Arial' });
const BELOW = { tb: (w, h) => ({ x: -40, y: h + 2, w: w + 80, h: 26 }), valign: 'top' };
const RIGHT = { tb: (w, h) => ({ x: w + 3, y: 0, w: 120, h }), valign: 'middle', align: 'left' };
const H2 = [[0, .5], [1, .5]], V2 = [[.5, 0], [.5, 1]];
const REF = () => ({ Referência: '', Valor: '' });
const PROT = () => ({ Referência: '', 'Calibre (A)': '', 'Curva': '', 'Poder de corte (kA)': '' });

const out = [];
const add = (cat, type, name, W, H, sp, ports, o = {}) => out.push({
  cat, type, name, w: W, h: H, draw: sym(W, H, sp), ports, kind: 'symbol', aspect: o.aspect ?? true,
  text: () => [{ r: [{ t: '' }] }], style: STYLE, data: o.data || REF, ...(o.side ? RIGHT : BELOW), ...o,
});

/* ---------------- Elétrico básico ---------------- */
const EB = 'Elétrico básico';
add(EB, 'e_resistor', 'Resistência', 80, 20, { b: 'M20 4H60V16H20Z', o: 'M0 10H20M60 10H80' }, H2);
add(EB, 'e_resistorUS', 'Resistência (ANSI)', 80, 20, { o: 'M0 10H16L19 3L25 17L31 3L37 17L43 3L49 17L55 3L61 17L64 10H80' }, H2);
add(EB, 'e_varres', 'Resistência variável', 80, 40, { b: 'M20 14H60V26H20Z', o: 'M0 20H20M60 20H80M24 34L54 8', k: 'M58 4l-8 2 6 6z' }, H2);
add(EB, 'e_pot', 'Potenciómetro', 80, 40, { b: 'M20 24H60V36H20Z', o: 'M0 30H20M60 30H80M40 0V16', k: 'M40 23l-5-8h10z' }, [[0, .75], [1, .75], [.5, 0]]);
add(EB, 'e_cap', 'Condensador', 60, 40, { o: 'M0 20H26M34 20H60M26 6V34M34 6V34' }, H2);
add(EB, 'e_capPol', 'Condensador eletrolítico', 60, 40, { o: 'M0 20H26M26 6V34M37 20H60M13 9h6M16 6v6', k: 'M33 6h4v28h-4z' }, H2);
add(EB, 'e_ind', 'Bobina / indutância', 80, 20, { o: 'M0 10H12A7 7 0 0 1 26 10A7 7 0 0 1 40 10A7 7 0 0 1 54 10A7 7 0 0 1 68 10H80' }, H2);
add(EB, 'e_diode', 'Díodo', 60, 40, { o: 'M0 20H20M40 20H60M40 8V32', k: 'M20 8L40 20L20 32Z' }, H2);
add(EB, 'e_zener', 'Díodo Zener', 60, 40, { o: 'M0 20H20M40 20H60M44 6L40 8V32L36 34', k: 'M20 8L40 20L20 32Z' }, H2);
add(EB, 'e_led', 'LED', 60, 50, { o: 'M0 30H20M40 30H60M40 18V42M36 14L46 4M44 18L54 8', k: 'M20 18L40 30L20 42ZM48 2l-7 2 5 5zM56 6l-7 2 5 5z' }, [[0, .6], [1, .6]]);
add(EB, 'e_npn', 'Transístor NPN', 60, 60, { c: [[30, 30, 22]], o: 'M0 30H22M22 16V44M22 24L40 12V0M22 36L40 48V60', k: 'M36 45.4L27.4 43.9L31.3 38.1Z' }, [[0, .5], [2 / 3, 0], [2 / 3, 1]]);
add(EB, 'e_pnp', 'Transístor PNP', 60, 60, { c: [[30, 30, 22]], o: 'M0 30H22M22 16V44M22 24L40 12V0M22 36L40 48V60', k: 'M27.4 39.6L32.1 46.9L35.9 41.1Z' }, [[0, .5], [2 / 3, 0], [2 / 3, 1]]);
add(EB, 'e_nmos', 'MOSFET canal N', 60, 60, { o: 'M0 40H16M16 22V40M22 16V24M22 26V34M22 36V44M22 20H40V0M22 40H40V60M22 30H40V40', k: 'M23 30l7-3.5v7z' }, [[0, 2 / 3], [2 / 3, 0], [2 / 3, 1]]);
add(EB, 'e_opamp', 'Amplificador operacional', 80, 60, { b: 'M12 0L72 30L12 60Z', o: 'M0 20H12M0 40H12M72 30H80M16 20h8M20 16v8M16 40h8' }, [[0, 1 / 3], [0, 2 / 3], [1, .5]]);
add(EB, 'e_batt', 'Bateria', 60, 40, { o: 'M0 20H24M36 20H60M24 6V34M36 13V27M10 6h6M13 3v6' }, H2);
add(EB, 'e_battN', 'Bateria (várias células)', 80, 40, { o: 'M0 20H18M18 8V32M26 14V26M34 8V32M42 14V26M50 8V32M58 14V26M58 20H80M6 6h6M9 3v6' }, H2);
add(EB, 'e_vdc', 'Fonte de tensão CC', 40, 60, { c: [[20, 30, 16]], o: 'M20 0V14M20 46V60M16 22h8M20 18v8M16 38h8' }, V2, { side: true });
add(EB, 'e_vac', 'Fonte de tensão CA', 40, 60, { c: [[20, 30, 16]], o: 'M20 0V14M20 46V60M10 30C13 22 17 22 20 30S27 38 30 30' }, V2, { side: true });
add(EB, 'e_isrc', 'Fonte de corrente', 40, 60, { c: [[20, 30, 16]], o: 'M20 0V14M20 46V60M20 42V24', k: 'M20 18l-5 8h10z' }, V2, { side: true });
add(EB, 'e_gnd', 'Terra', 40, 40, { o: 'M20 0V18M6 18H34M11 25H29M16 32H24' }, [[.5, 0]], { side: true });
add(EB, 'e_chassis', 'Massa', 40, 40, { o: 'M20 0V18M6 18H34M8 18L3 28M18 18L13 28M28 18L23 28' }, [[.5, 0]], { side: true });
add(EB, 'e_fuse', 'Fusível', 80, 20, { b: 'M20 4H60V16H20Z', o: 'M0 10H80' }, H2);
add(EB, 'e_lamp', 'Lâmpada', 60, 40, { c: [[30, 20, 14]], o: 'M0 20H16M44 20H60M20 10L40 30M40 10L20 30' }, H2);
add(EB, 'e_sw', 'Interruptor', 80, 40, { o: 'M0 30H20M20 30L56 12M60 30H80M60 30V24' }, [[0, .75], [1, .75]]);
add(EB, 'e_push', 'Botão de pressão (NA)', 80, 40, { o: 'M0 30H20M60 30H80M20 30V26M60 30V26M18 20H62M40 20V6M32 6H48' }, [[0, .75], [1, .75]]);
add(EB, 'e_spdt', 'Comutador', 80, 40, { o: 'M0 20H20L58 4M60 0H80M60 40H80M60 40V34' }, [[0, .5], [1, 0], [1, 1]]);
add(EB, 'e_volt', 'Voltímetro', 60, 40, { c: [[30, 20, 16]], o: 'M0 20H14M46 20H60', t: [[30, 25, 'V', 14]] }, H2);
add(EB, 'e_amp', 'Amperímetro', 60, 40, { c: [[30, 20, 16]], o: 'M0 20H14M46 20H60', t: [[30, 25, 'A', 14]] }, H2);
add(EB, 'e_motor', 'Motor', 60, 40, { c: [[30, 20, 16]], o: 'M0 20H14M46 20H60', t: [[30, 25, 'M', 14]] }, H2);
add(EB, 'e_xfmr', 'Transformador', 60, 80, { c: [[30, 28, 18], [30, 52, 18]], o: 'M30 0V10M30 70V80' }, V2, { side: true });
add(EB, 'e_xtal', 'Cristal (quartzo)', 60, 40, { b: 'M24 10H36V30H24Z', o: 'M0 20H20M40 20H60M20 8V32M40 8V32' }, H2);
add(EB, 'e_spk', 'Altifalante', 40, 60, { b: 'M8 20H18V40H8ZM18 20L32 8V52L18 40Z', o: 'M0 26H8M0 34H8' }, [[0, 26 / 60], [0, 34 / 60]], { side: true });
add(EB, 'e_ant', 'Antena', 40, 60, { o: 'M20 60V16M4 0L20 16L36 0' }, [[.5, 1]], { side: true });
add(EB, 'e_junction', 'Ponto de junção', 10, 10, { c: [[5, 5, 3, 'k']] }, [[.5, .5]]);
add(EB, 'e_term', 'Terminal / borne', 20, 20, { c: [[10, 10, 5, 'b']] }, [[.5, .5]]);

/* ---------------- Circuitos e lógica ---------------- */
const CL = 'Circuitos e lógica';
const G3 = [[0, .25], [0, .75], [1, .5]];
add(CL, 'l_and', 'Porta AND', 80, 40, { b: 'M20 0H40A20 20 0 0 1 40 40H20Z', o: 'M0 10H20M0 30H20M60 20H80' }, G3);
add(CL, 'l_or', 'Porta OR', 80, 40, { b: 'M16 0H34Q56 2 64 20Q56 38 34 40H16Q24 20 16 0Z', o: 'M0 10H19M0 30H19M64 20H80' }, G3);
add(CL, 'l_not', 'Porta NOT (inversor)', 80, 40, { b: 'M20 2L54 20L20 38Z', c: [[58, 20, 4, 'b']], o: 'M0 20H20M62 20H80' }, H2);
add(CL, 'l_buf', 'Buffer', 80, 40, { b: 'M20 2L58 20L20 38Z', o: 'M0 20H20M58 20H80' }, H2);
add(CL, 'l_nand', 'Porta NAND', 80, 40, { b: 'M16 0H36A20 20 0 0 1 36 40H16Z', c: [[60, 20, 4, 'b']], o: 'M0 10H16M0 30H16M64 20H80' }, G3);
add(CL, 'l_nor', 'Porta NOR', 80, 40, { b: 'M12 0H30Q52 2 60 20Q52 38 30 40H12Q20 20 12 0Z', c: [[64, 20, 4, 'b']], o: 'M0 10H15M0 30H15M68 20H80' }, G3);
add(CL, 'l_xor', 'Porta XOR', 80, 40, { b: 'M16 0H34Q56 2 64 20Q56 38 34 40H16Q24 20 16 0Z', o: 'M10 0Q18 20 10 40M0 10H13M0 30H13M64 20H80' }, G3);
add(CL, 'l_xnor', 'Porta XNOR', 80, 40, { b: 'M12 0H30Q52 2 60 20Q52 38 30 40H12Q20 20 12 0Z', c: [[64, 20, 4, 'b']], o: 'M6 0Q14 20 6 40M0 10H9M0 30H9M68 20H80' }, G3);
add(CL, 'l_dff', 'Flip-flop D', 80, 100, { b: 'M20 0H60V100H20Z', o: 'M0 20H20M0 80H20M60 20H80M60 80H80M20 72L28 80L20 88M48 69H56', t: [[29, 25, 'D', 12], [52, 25, 'Q', 12], [52, 85, 'Q', 12]] }, [[0, .2], [0, .8], [1, .2], [1, .8]]);
add(CL, 'l_ic8', 'Circuito integrado (8 pinos)', 100, 100, { b: 'M20 0H80V100H20Z', o: 'M44 0A6 6 0 0 0 56 0M0 20H20M0 40H20M0 60H20M0 80H20M80 20H100M80 40H100M80 60H100M80 80H100' }, [[0, .2], [0, .4], [0, .6], [0, .8], [1, .2], [1, .4], [1, .6], [1, .8]]);
add(CL, 'l_ic14', 'Circuito integrado (14 pinos)', 100, 160, { b: 'M20 0H80V160H20Z', o: 'M44 0A6 6 0 0 0 56 0' + [20, 40, 60, 80, 100, 120, 140].map(y => `M0 ${y}H20M80 ${y}H100`).join('') }, [20, 40, 60, 80, 100, 120, 140].flatMap(y => [[0, y / 160], [1, y / 160]]));
add(CL, 'l_clock', 'Relógio / gerador de impulsos', 60, 40, { b: 'M0 4H44V36H0Z', o: 'M44 20H60M8 28H16V12H24V28H32V12H38' }, [[1, .5]]);
add(CL, 'l_in', 'Entrada lógica', 60, 20, { b: 'M0 2H40L48 10L40 18H0Z', o: 'M48 10H60' }, [[1, .5]]);
add(CL, 'l_out', 'Saída lógica', 60, 20, { b: 'M20 2H52L60 10L52 18H20Z', o: 'M0 10H20' }, [[0, .5]]);
add(CL, 'l_vcc', 'Alimentação (+Vcc)', 40, 40, { o: 'M20 40V12M8 12H32' }, [[.5, 1]], { side: true });

/* ---------------- Quadro elétrico e controlo ---------------- */
const QE = 'Quadro elétrico e controlo';
const QV = { side: true };
add(QE, 'q_supply', 'Alimentação (rede)', 60, 60, { c: [[30, 24, 20, 'b']], o: 'M30 44V60', t: [[30, 30, '~', 18]] }, [[.5, 1]], QV);
add(QE, 'q_load', 'Carga (potência)', 60, 60, { b: 'M8 16H52V56H8Z', o: 'M30 0V16M16 46L44 26', k: 'M44 26l-8 1 4 5z' }, [[.5, 0]], QV);
add(QE, 'q_breaker', 'Disjuntor', 40, 80, { o: 'M20 0V26M20 54V80M20 54L8 30M16 22L24 30M24 22L16 30' }, V2, { ...QV, data: PROT });
add(QE, 'q_rcd', 'Disjuntor diferencial', 40, 80, { o: 'M20 0V26M20 54V80M20 54L8 30M16 22L24 30M24 22L16 30', d: 'M13 42H34V62', b: 'M28 62H40V72H28Z' }, V2, { ...QV, data: () => ({ ...PROT(), 'Sensibilidade (mA)': '' }) });
add(QE, 'q_disc', 'Interruptor seccionador', 40, 80, { o: 'M20 0V26M20 54V80M20 54L8 30M14 26H26' }, V2, { ...QV, data: PROT });
add(QE, 'q_fuse', 'Fusível (vertical)', 40, 80, { b: 'M12 24H28V56H12Z', o: 'M20 0V80' }, V2, { ...QV, data: PROT });
add(QE, 'q_no', 'Contacto NA', 40, 80, { o: 'M20 0V28M20 52V80M20 52L8 30M20 28H14' }, V2, QV);
add(QE, 'q_nc', 'Contacto NF', 40, 80, { o: 'M20 0V28M20 52V80M20 52L32 26M20 28H34' }, V2, QV);
add(QE, 'q_stop', 'Botão de paragem (NF)', 40, 80, { o: 'M20 0V28M20 52V80M20 52L32 26M20 28H34', d: 'M26 39H6', k: 'M2 33h4v12h-4z' }, V2, QV);
add(QE, 'q_start', 'Botão de arranque (NA)', 40, 80, { o: 'M20 0V28M20 52V80M20 52L8 30M20 28H14', d: 'M13 41H2', k: 'M-2 35h4v12h-4z' }, V2, QV);
add(QE, 'q_coil', 'Bobina (contactor / relé)', 40, 80, { b: 'M8 28H32V52H8Z', o: 'M20 0V28M20 52V80' }, V2, QV);
add(QE, 'q_thermal', 'Relé térmico', 40, 80, { b: 'M8 28H32V52H8Z', o: 'M20 0V28M20 52V80M13 46V36H20V46H27V36' }, V2, QV);
add(QE, 'q_surge', 'Descarregador de sobretensões', 40, 80, { b: 'M10 24H30V56H10Z', o: 'M20 0V24M20 56V80M20 30V44', k: 'M20 50l-5-7h10z' }, V2, QV);
add(QE, 'q_pilot', 'Sinalizador luminoso', 40, 80, { c: [[20, 40, 14]], o: 'M20 0V26M20 54V80M10 30L30 50M30 30L10 50' }, V2, QV);
add(QE, 'q_motor3', 'Motor trifásico', 60, 80, { c: [[30, 50, 22]], o: 'M30 0V28', t: [[30, 50, 'M', 16], [30, 65, '3~', 11]] }, [[.5, 0]], QV);
add(QE, 'q_gen', 'Gerador', 60, 80, { c: [[30, 50, 22]], o: 'M30 0V28', t: [[30, 50, 'G', 16], [30, 65, '~', 13]] }, [[.5, 0]], QV);
add(QE, 'q_meter', 'Contador de energia (kWh)', 60, 80, { b: 'M6 24H54V56H6Z', o: 'M30 0V24M30 56V80', t: [[30, 45, 'kWh', 12]] }, V2, QV);
add(QE, 'q_vfd', 'Variador de frequência', 60, 80, { b: 'M6 20H54V60H6Z', o: 'M30 0V20M30 60V80M6 60L54 20', t: [[18, 36, '~', 13], [42, 55, '~', 13]] }, V2, QV);
add(QE, 'q_xfmr', 'Transformador de potência', 60, 80, { c: [[30, 28, 18], [30, 52, 18]], o: 'M30 0V10M30 70V80' }, V2, QV);
add(QE, 'q_ups', 'UPS', 60, 80, { b: 'M6 20H54V60H6Z', o: 'M30 0V20M30 60V80', t: [[30, 45, 'UPS', 12]] }, V2, QV);
add(QE, 'q_bus', 'Barramento', 200, 10, { k: 'M0 3H200V7H0Z' }, [...Array(11)].map((_, i) => [i / 10, .5]), { aspect: false, autoDir: true, tb: (w, h) => ({ x: 0, y: -24, w, h: 22 }), valign: 'bottom', align: 'left' });
add(QE, 'q_earthbar', 'Ligação à terra (elétrodo)', 40, 60, { o: 'M20 0V30M6 30H34M11 38H29M16 46H24', c: [[20, 14, 5]] }, [[.5, 0]], QV);

/* ---------------- Instalação elétrica (planta) ---------------- */
const IE = 'Instalação elétrica (planta)';
const P4 = [[.5, 0], [1, .5], [.5, 1], [0, .5]];
add(IE, 'p_socket', 'Tomada', 40, 40, { o: 'M6 26A14 14 0 0 1 34 26M4 26H36M20 12V2' }, P4);
add(IE, 'p_socketE', 'Tomada com terra', 40, 40, { o: 'M6 24A14 14 0 0 1 34 24M4 24H36M4 30H36M20 10V2' }, P4);
add(IE, 'p_socket2', 'Tomada dupla', 40, 40, { o: 'M6 26A14 14 0 0 1 34 26M4 26H36M16 12V2M24 12V2' }, P4);
add(IE, 'p_light', 'Ponto de luz', 40, 40, { c: [[20, 20, 14, 'b']], o: 'M10 10L30 30M30 10L10 30' }, P4);
add(IE, 'p_wall', 'Aplique de parede', 40, 40, { b: 'M6 30A14 14 0 0 1 34 30Z', o: 'M4 30H36M14 22L26 30M26 22L20 26' }, P4);
add(IE, 'p_fluo', 'Armadura fluorescente / LED', 80, 20, { b: 'M0 7H80V13H0Z', o: 'M0 0V20M80 0V20' }, [[0, .5], [1, .5], [.5, 0], [.5, 1]]);
add(IE, 'p_sw', 'Interruptor simples', 40, 40, { c: [[14, 26, 5, 'b']], o: 'M17.5 22.5L32 8L37 13' }, P4);
add(IE, 'p_sw2', 'Interruptor duplo', 40, 40, { c: [[14, 26, 5, 'b']], o: 'M17.5 22.5L32 8L37 13M28 12L33 17' }, P4);
add(IE, 'p_sw3', 'Comutador de escada', 40, 40, { c: [[20, 20, 5, 'b']], o: 'M23.5 16.5L34 6L38 10M16.5 23.5L6 34L2 30' }, P4);
add(IE, 'p_bell', 'Botão de campainha', 40, 40, { c: [[20, 20, 10, 'b'], [20, 20, 4, 'k']] }, P4);
add(IE, 'p_panel', 'Quadro de distribuição', 60, 30, { b: 'M0 0H60V30H0Z', k: 'M0 30L60 0V30Z' }, [[.5, 0], [1, .5], [.5, 1], [0, .5]]);
add(IE, 'p_ac', 'Ar condicionado', 60, 30, { b: 'M0 0H60V30H0Z', t: [[30, 20, 'AC', 12]] }, [[.5, 0], [1, .5], [.5, 1], [0, .5]]);
add(IE, 'p_data', 'Tomada de dados (RJ45)', 40, 40, { b: 'M6 34L20 6L34 34Z', t: [[20, 30, 'D', 10]] }, P4);
add(IE, 'p_tv', 'Tomada de TV', 40, 40, { b: 'M6 34L20 6L34 34Z', t: [[20, 30, 'TV', 8]] }, P4);
add(IE, 'p_smoke', 'Detetor de fumo', 40, 40, { c: [[20, 20, 14, 'b']], t: [[20, 25, 'S', 13]] }, P4);
add(IE, 'p_fan', 'Extrator / ventilador', 40, 40, { c: [[20, 20, 14, 'b']], o: 'M20 20C14 10 22 6 24 12M20 20C30 18 32 26 26 28M20 20C12 26 8 20 12 16' }, P4);

VI.SHAPES.push(...out);
VI.SHAPE = Object.fromEntries(VI.SHAPES.map(d => [d.type, d]));
VI.STENCILS.splice(VI.STENCILS.indexOf('Anotações'), 0, EB, CL, QE, IE);
VI.LINE_ITEMS.push({ type: '@wire', name: 'Fio', arrow: 'none', wire: true, cat: EB }, { type: '@wire2', name: 'Fio', arrow: 'none', wire: true, cat: QE });
VI.isElec = s => !!s && VI.def(s).kind === 'symbol';
})();
