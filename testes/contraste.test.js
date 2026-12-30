/* Teste de contraste AA de todos os temas do Nivo (frente 06): Caderno claro e escuro, e o Seda claro e escuro nas 4 cores.
   Regra das duas casas: texto 4,5:1; texto grande e o que se toca (o anel do marcar, o botão) 3:1. Modelo: __tests__/seda.test.ts do homya-app.
   Rode com `npm test` (node --test, sem biblioteca nova). Cor nova em src/tema/cores.js: acrescente o par aqui. */
const { test } = require('node:test');
const assert = require('node:assert');
const { TEMAS, CORES_SEDA, seda, DESTAQUES_LINHO, linho } = require('../src/tema/cores');

/* #RGB(AA) → [r, g, b, a] */
const rgba = h => {
  const x = h.replace('#', '');
  const n = i => parseInt(x.slice(i, i + 2), 16);
  return [n(0), n(2), n(4), x.length === 8 ? n(6) / 255 : 1];
};
/* a cor meio transparente pintada sobre outra (o vidro sobre o fundo) */
const sobre = (cima, baixo) => {
  const [r, g, b, a] = rgba(cima);
  const [R, G, B] = rgba(baixo);
  const m = (c, C) => Math.round(c * a + C * (1 - a));
  return '#' + [m(r, R), m(g, G), m(b, B)].map(v => v.toString(16).padStart(2, '0')).join('');
};
const lum = h => {
  const f = v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = rgba(h);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const razao = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const conferir = (nome, frente, fundo, minimo) => {
  const r = razao(frente, fundo);
  assert.ok(r >= minimo, `${nome}: ${frente} sobre ${fundo} dá ${r.toFixed(2)}:1 (precisa ${minimo}:1)`);
};

/* o ponto mais claro (escuro) ou mais escuro (claro) do papel de parede Vidro de cada cor, medido nas fotos de assets/fundos
   (desfoque de 4 px, 0,5% dos pontos): o pior lugar para o texto que fica direto no papel (título, data) e sob o vidro */
const PIOR_PAPEL = {
  escuro: { verde: '#042619', azul: '#04163E', ambar: '#441400', ametista: '#271432' },
  claro: { verde: '#D8E4E0', azul: '#D2E1FB', ambar: '#FCD9C3', ametista: '#E3DFED' },
};

const comum = (nome, t) => {
  conferir(`${nome} texto`, t.texto, t.fundo, 4.5);
  conferir(`${nome} secundário`, t.apagado, t.fundo, 4.5);
  conferir(`${nome} perigo`, t.perigo, t.fundo, 4.5);
  conferir(`${nome} texto do botão`, t['sobre-acao'], t.acao, 4.5);
  conferir(`${nome} botão sobre o fundo`, t.acao, t.fundo, 3);
  conferir(`${nome} anel do marcar`, t.anel, t.fundo, 3);
  conferir(`${nome} escada sobre o quadrado do símbolo`, t['sobre-simbolo'], t.simbolo, 3);
};

for (const modo of ['claro', 'escuro']) {
  test(`Caderno ${modo}`, () => {
    const t = TEMAS.caderno[modo];
    comum(`Caderno ${modo}`, t);
    if (modo === 'escuro') conferir('Caderno escuro palavra em lima', t.lima, t.fundo, 4.5);
    else conferir('Caderno claro texto sobre a faixa lima', t.texto, sobre(t.marca, t.fundo), 4.5);
    /* os pontos das áreas no Caderno são enfeite ao lado do nome da área (o nome diz a área): ficam fora da regra de 3:1 */
  });

  for (const cor of Object.keys(CORES_SEDA)) {
    test(`Seda ${modo} ${cor}`, () => {
      const t = seda(cor, modo);
      const nome = `Seda ${modo} ${cor}`;
      comum(nome, t);
      if (modo === 'escuro') conferir(`${nome} palavra na cor`, t.lima, t.fundo, 4.5);
      else {
        conferir(`${nome} texto sobre a faixa`, t.texto, sobre(t.marca, t.fundo), 4.5);
        conferir(`${nome} cor forte como texto`, t.lima, t.fundo, 4.5);
      }
      /* a faixa das áreas na linha precisa se ver (3:1), sobre o fundo e sobre o vidro */
      for (const a of ['a1', 'a2', 'a3', 'a4']) conferir(`${nome} faixa ${a}`, t[a], sobre(t.vidro, t.fundo), 3);
      /* direto no papel (título, data) e no vidro sobre o pior ponto do papel */
      const papel = PIOR_PAPEL[modo][cor];
      const vidro = sobre(t.vidro, papel);
      const menu = sobre(t.menu, papel);
      conferir(`${nome} texto no papel`, t.texto, papel, 4.5);
      conferir(`${nome} secundário no papel`, t.apagado, papel, 4.5);
      conferir(`${nome} texto no vidro`, t.texto, vidro, 4.5);
      conferir(`${nome} secundário no vidro`, t.apagado, vidro, 4.5);
      conferir(`${nome} anel do marcar no vidro`, t.anel, vidro, 3);
      conferir(`${nome} palavra do menu`, t.apagado, menu, 4.5);
      conferir(`${nome} botão no vidro`, t.acao, vidro, 3);
      if (modo === 'escuro') conferir(`${nome} palavra na cor no vidro`, t.lima, vidro, 4.5);
    });
  }
}

/* Linho (proposta de 30/12/2026): cartão liso; o texto vale no papel e no cartão, a faixa da área precisa de 3:1 no cartão */
for (const modo of ['claro', 'escuro'])
  for (const d of Object.keys(DESTAQUES_LINHO))
    test(`Linho ${modo} ${d}`, () => {
      const t = linho(d, modo);
      const nome = `Linho ${modo} ${d}`;
      comum(nome, t);
      for (const sup of [t.fundo, t.vidro]) {
        conferir(`${nome} texto`, t.texto, sup, 4.5);
        conferir(`${nome} secundário`, t.apagado, sup, 4.5);
      }
      if (modo === 'escuro') conferir(`${nome} palavra no destaque`, t.lima, t.fundo, 4.5);
      else conferir(`${nome} texto sobre a faixa`, t.texto, sobre(t.marca, t.vidro), 4.5);
      for (const a of ['a1', 'a2', 'a3', 'a4']) conferir(`${nome} faixa ${a}`, t[a], t.vidro, 3);
    });
