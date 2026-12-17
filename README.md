# Visio ISQAPAVE

Editor de diagramas ao estilo do Microsoft Visio para a ISQAPAVE: organigramas, fluxogramas, fluxogramas interfuncionais, diagramas de rede e TI, esquemas elétricos e diagramas de circuitos. Corre no navegador, sem instalação, e grava automaticamente no próprio computador (IndexedDB). Substitui o **Organigrama Studio ISQAPAVE**: os projetos antigos (.json ou o .html com o organigrama incorporado) abrem diretamente.

## Funcionalidades

- **Friso** com separadores Ficheiro, Base, Inserir, Design, Dispor, Dados e Ver.
- **Painel de formas**: Básico, Fluxograma, Organigrama, Setas, Rede e TI (servidor, router, switch, firewall, NAS, impressora, Wi‑Fi, CCTV, terminal biométrico, UPS, rack…), Anotações e Contentores. Arrastar e largar ou clicar.
- **Conectores colados** às formas (ângulo reto, reto, curvo), com pontos de ligação, ligação dinâmica, segmento do meio ajustável, setas, rótulos e cantos arredondados.
- **Esquemas elétricos e circuitos** (símbolos IEC): Elétrico básico (resistências, condensadores, díodos, LED, transístores, MOSFET, amp. operacional, fontes, terra, fusível, interruptores, instrumentos, transformador…), Circuitos e lógica (AND, OR, NOT, NAND, NOR, XOR, XNOR, flip-flop, CI 8/14 pinos), Quadro elétrico e controlo (disjuntor, diferencial, seccionador, contactos NA/NF, bobina, relé térmico, motor trifásico, contador kWh, variador, barramento…) e Instalação elétrica em planta (tomadas, interruptores, pontos de luz, quadro, AC, dados, TV, detetor). Fios desenhados a partir dos terminais.
- **Simulação elétrica interativa** (separador ⚡ Simular): análise nodal em regime estacionário com interruptores, botões de pressão, disjuntores/térmicos/fusíveis que disparam, contactores com auto-retenção (bobina e contactos pela mesma referência), lâmpadas e LED que acendem e queimam, motores, voltímetros, amperímetros, contador de energia, transístores e lógica digital (portas, flip-flop D, relógio). Fluxo de corrente animado, cores de tensão, painel de eventos e medições, exportação CSV. Exemplos: arranque de motor, circuito LED e lâmpada, quadro elétrico, meio somador.
- **Ligação automática**: setas azuis à volta da forma criam e ligam a forma seguinte.
- **Texto rico** diretamente na forma: negrito, itálico, sublinhado, cor e tamanho por trecho.
- Guias dinâmicas, ajuste à grelha, réguas em mm, rotação, inversão, grupos, bloqueio, ordem, alinhar, distribuir e igualar tamanhos.
- **Organigramas ISQAPAVE**: Nominal Geral 16-05-2026 (predefinido), Geral Funcional 24-10-2023 (angolanização, com gradientes amarelo/verde e percentagens), Geral Funcional 31-12-2026 (percentagens recalculadas a partir dos Indicadores RH, sem o Departamento de Formação) e Rev. 27 de 2024 — todos editáveis.
- **Esquema automático**: organigrama horizontal, compacto (subordinados em coluna) e fluxo da esquerda para a direita.
- Várias **páginas** (separadores em baixo), tamanhos A5 a A1, Carta, Ofício e personalizado.
- **Temas**, pincel de formatação, dados da forma (campos personalizados), procurar e substituir, panorâmica.
- **Importar**: Visio .vsdx, Organigrama Studio, lista CSV/Excel (id; superior; função; nome), imagens.
- **Exportar**: PDF/impressão em tamanho real, PNG (até 300 ppp), SVG, projeto .json, relatório CSV.

## Estrutura

```
index.html            interface
css/app.css           estilos
js/core.js            estado, documento, histórico
js/shapes.js          biblioteca de formas
js/electrical.js      símbolos elétricos e de circuitos
js/text.js            texto rico e quebra de linha
js/geometry.js        pontos de ligação e encaminhamento dos conectores
js/render.js          desenho SVG, seleção, réguas
js/editor.js          edição de texto na forma
js/interact.js        rato, teclado, arrastar
js/arrange.js         comandos e esquema automático
js/sim.js             simulação elétrica e lógica
js/legacy.js          conversão do Organigrama Studio
js/vsdx.js            importação Visio
js/io.js              gravação, abrir, exportar, CSV
js/template-isqapave-2026.js / -2023.js  organigramas ISQAPAVE reconstruídos dos PDFs
js/templates.js       modelos (organigramas ISQAPAVE 2026, 2023 Funcional e 2024)
js/ui.js, js/main.js  painéis, diálogos, arranque
sw.js                 funcionamento offline
```

Não há passo de compilação: o site é estático e a Vercel publica a pasta tal como está.

## Versão num só ficheiro

```
node tools/build-standalone.mjs
```

Gera `dist/Visio-ISQAPAVE.html`, que abre com duplo clique, sem Internet.

## Desenvolvimento local

```
python3 -m http.server 8080
```

e abrir http://localhost:8080.
