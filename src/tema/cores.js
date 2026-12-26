/* As cores do Nivo, por tema. Hoje há um tema, o Caderno (padrão oficial, Gus 24/12/2026; nome em 25/12), em claro e escuro;
   a frente 06 acrescenta o Seda aqui, com os mesmos nomes. Claro é o padrão; o escuro segue o celular.
   As classes (bg-fundo, text-texto…) leem variáveis CSS (src/global.css, gerado por `node tools/cores-css.js`), então trocam de tema
   sozinhas; o código (ícones, estilos) lê o tema certo por useCores() (src/tema/useCores.ts). Use só estes nomes.
   - Caderno: quase só texto, nada de cartão, contorno ou sombra.
   - lima: a única cor forte, o marca-texto do que avança (o quanto falta, a aba aberta, a escolha feita). No claro, faixa atrás da
     palavra com o texto em tinta; no escuro, a palavra em lima. Nunca texto lima sobre fundo claro.
   - fraco: o círculo de marcar vazio; anel: o contorno fino dele, com 3:1 sobre o fundo (Marcel, 26/12/2026: o que se toca tem 3:1).
   - acao: o botão cheio do passo final (tinta no claro, papel no escuro), com sobre-acao por cima.
   - a1 a a4: a cor de cada área (Céu, Pêssego, Menta, Lilás), só num ponto de 8 px.
   Contraste AA: texto 17:1, apagado 6,3:1 (claro) e 7,6:1 (escuro), anel 3,1:1 e 3,6:1, perigo 5,9:1 e 6:1. */
const CADERNO_CLARO = {
  fundo: '#F4F2EC',
  texto: '#15140F',
  apagado: '#5C5A52',
  fraco: '#E4E1D8',
  anel: '#8C897E',
  linha: '#15140F14',
  lima: '#D7FF3C',
  'sobre-lima': '#15140F',
  acao: '#15140F',
  'sobre-acao': '#FFFFFF',
  a1: '#3D8BDB',
  a2: '#E07A3A',
  a3: '#3FA866',
  a4: '#8A6CF0',
  ok: '#2E6B00',
  perigo: '#B42318',
};
const CADERNO_ESCURO = {
  fundo: '#100F0C',
  texto: '#F2F0E8',
  apagado: '#A9A699',
  fraco: '#24231F',
  anel: '#6E6B62',
  linha: '#FFFFFF14',
  lima: '#D7FF3C',
  'sobre-lima': '#15140F',
  acao: '#F2F0E8',
  'sobre-acao': '#100F0C',
  a1: '#3D8BDB',
  a2: '#E07A3A',
  a3: '#3FA866',
  a4: '#8A6CF0',
  ok: '#B6F26A',
  perigo: '#FF8A80',
};
const TEMAS = { caderno: { claro: CADERNO_CLARO, escuro: CADERNO_ESCURO } };
const CLARO = CADERNO_CLARO;
const ESCURO = CADERNO_ESCURO;
const COR = Object.fromEntries(Object.keys(CLARO).map(k => [k, `var(--cor-${k})`]));
module.exports = { COR, CLARO, ESCURO, TEMAS };
