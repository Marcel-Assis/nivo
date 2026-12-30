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
   - vidro, vidro-borda, vidro-topo, menu, superficie: só o Seda usa (cartão de vidro, menu flutuante); no Caderno são transparentes.
   - marca: a faixa do marca-texto no claro (lima no Caderno, a cor do Seda a 24% no Seda). simbolo e sobre-simbolo: o quadrado e a escada.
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
  vidro: '#00000000',
  'vidro-borda': '#00000000',
  'vidro-topo': '#00000000',
  menu: '#F4F2EC',
  superficie: '#F4F2EC',
  marca: '#D7FF3C',
  simbolo: '#15140F',
  'sobre-simbolo': '#D7FF3C',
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
  vidro: '#00000000',
  'vidro-borda': '#00000000',
  'vidro-topo': '#00000000',
  menu: '#100F0C',
  superficie: '#100F0C',
  marca: '#D7FF3C',
  simbolo: '#15140F',
  'sobre-simbolo': '#D7FF3C',
};

/* Seda (frente 06, tema extra; Gus 24/12/2026 23:12Z: igual ao Homya Seda, com as telas do Nivo; prints v2 aprovados 23:19Z).
   Cores de src/tema/seda.ts do homya-app. Escuro é o padrão do Seda. A cor de destaque (no lugar do lima) é à escolha:
   Verde (padrão), Azul, Âmbar, Ametista; no claro, os tons fortes. Ela pinta só a luz do fundo, o símbolo e a palavra em destaque.
   No claro, as áreas usam tons fortes (os do Nivo ficam abaixo de 3:1 no fundo claro). O anel do marcar é o cinza do texto secundário. */
const CORES_SEDA = {
  verde: { nome: 'Verde', escuro: '#4CC38A', claro: '#087450' },
  azul: { nome: 'Azul', escuro: '#7AAEFF', claro: '#2A62C9' },
  ambar: { nome: 'Âmbar', escuro: '#F0A35E', claro: '#A64F0A' },
  ametista: { nome: 'Ametista', escuro: '#B79CFF', claro: '#7A4FD1' },
};
const SEDA_ESCURO = {
  fundo: '#050607',
  texto: '#ECECEC',
  apagado: '#A8A8A8',
  fraco: '#2E2E2E',
  anel: '#A8A8A8',
  linha: '#FFFFFF12',
  lima: '#4CC38A',
  'sobre-lima': '#0D0D0D',
  acao: '#ECECEC',
  'sobre-acao': '#0D0D0D',
  a1: '#3D8BDB',
  a2: '#E07A3A',
  a3: '#3FA866',
  a4: '#8A6CF0',
  ok: '#4CC38A',
  perigo: '#FF8A80',
  vidro: '#1414149E',
  'vidro-borda': '#FFFFFF14',
  'vidro-topo': '#FFFFFF24',
  menu: '#1E1E1EB8',
  superficie: '#1E1E1E',
  marca: '#4CC38A',
  simbolo: '#4CC38A',
  'sobre-simbolo': '#0D0D0D',
};
const SEDA_CLARO = {
  fundo: '#F7F8F8',
  texto: '#0D0D0D',
  apagado: '#5D5D5D',
  fraco: '#E6E6E9',
  anel: '#5D5D5D',
  linha: '#00000012',
  lima: '#087450',
  'sobre-lima': '#FFFFFF',
  acao: '#0D0D0D',
  'sobre-acao': '#FFFFFF',
  a1: '#2F6FDB',
  a2: '#B4570B',
  a3: '#0A7F5A',
  a4: '#7A4FD1',
  ok: '#087450',
  perigo: '#B42318',
  vidro: '#FFFFFFB3',
  'vidro-borda': '#0000000F',
  'vidro-topo': '#FFFFFF',
  menu: '#FFFFFFC7',
  superficie: '#FFFFFF',
  marca: '#0874503D',
  simbolo: '#087450',
  'sobre-simbolo': '#FFFFFF',
};
/* o Seda na cor escolhida: o destaque entra no lugar do lima, do símbolo e da faixa (24% = 3D no fim do hexadecimal) */
const seda = (cor, modo) => {
  const base = modo === 'escuro' ? SEDA_ESCURO : SEDA_CLARO;
  const c = (CORES_SEDA[cor] ?? CORES_SEDA.verde)[modo];
  return { ...base, lima: c, marca: modo === 'escuro' ? c : `${c}3D`, simbolo: c };
};

/* Linho (proposta, 30/12/2026; inspirado no visual do app do Claude, sem a marca dele): papel quente e neutro, cartões lisos de
   contorno fino (sem vidro nem foto), títulos com serifa. O destaque é à escolha: Lima (a cor do Nivo) ou Terracota. Usa as peças
   do Seda (cartão e linha); o vidro vira superfície lisa. */
const LINHO_CLARO = {
  fundo: '#F7F6F1',
  texto: '#1F1E1B',
  apagado: '#66645D',
  fraco: '#ECEAE2',
  anel: '#8E8B82',
  linha: '#1F1E1B1A',
  lima: '#D7FF3C',
  'sobre-lima': '#1F1E1B',
  acao: '#1F1E1B',
  'sobre-acao': '#FFFFFF',
  a1: '#2F6FDB',
  a2: '#B4570B',
  a3: '#0A7F5A',
  a4: '#7A4FD1',
  ok: '#2E6B00',
  perigo: '#B42318',
  vidro: '#FFFFFF',
  'vidro-borda': '#1F1E1B1F',
  'vidro-topo': '#1F1E1B1F',
  menu: '#FFFFFF',
  superficie: '#FFFFFF',
  marca: '#D7FF3C',
  simbolo: '#1F1E1B',
  'sobre-simbolo': '#D7FF3C',
};
const LINHO_ESCURO = {
  fundo: '#262522',
  texto: '#F3F1EA',
  apagado: '#B3B0A6',
  fraco: '#3A3934',
  anel: '#8A877E',
  linha: '#FFFFFF17',
  lima: '#D7FF3C',
  'sobre-lima': '#1F1E1B',
  acao: '#F3F1EA',
  'sobre-acao': '#1F1E1B',
  a1: '#3D8BDB',
  a2: '#E07A3A',
  a3: '#3FA866',
  a4: '#8A6CF0',
  ok: '#B6F26A',
  perigo: '#FF8A80',
  vidro: '#302F2B',
  'vidro-borda': '#FFFFFF14',
  'vidro-topo': '#FFFFFF14',
  menu: '#1E1D1A',
  superficie: '#302F2B',
  marca: '#D7FF3C',
  simbolo: '#15140F',
  'sobre-simbolo': '#D7FF3C',
};
/* o destaque do Linho: Lima (como o Caderno: faixa no claro, palavra no escuro) ou Terracota (no claro, faixa a 24%; o símbolo continua lima sobre tinta) */
const DESTAQUES_LINHO = {
  lima: { nome: 'Lima', escuro: '#D7FF3C', claro: '#D7FF3C' },
  terracota: { nome: 'Terracota', escuro: '#E3916B', claro: '#B5532F' },
};
const linho = (destaque, modo) => {
  const base = modo === 'escuro' ? LINHO_ESCURO : LINHO_CLARO;
  if (destaque !== 'terracota') return base;
  const c = DESTAQUES_LINHO.terracota[modo];
  return { ...base, lima: c, 'sobre-lima': '#FFFFFF', marca: modo === 'escuro' ? c : `${c}3D` };
};

const TEMAS = { caderno: { claro: CADERNO_CLARO, escuro: CADERNO_ESCURO }, seda: { claro: SEDA_CLARO, escuro: SEDA_ESCURO }, linho: { claro: LINHO_CLARO, escuro: LINHO_ESCURO } };
const CLARO = CADERNO_CLARO;
const ESCURO = CADERNO_ESCURO;
const COR = Object.fromEntries(Object.keys(CLARO).map(k => [k, `var(--cor-${k})`]));
module.exports = { COR, CLARO, ESCURO, TEMAS, CORES_SEDA, seda, DESTAQUES_LINHO, linho };
