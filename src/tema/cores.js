/* As cores do Nivo, tema escuro primeiro (Marcel, 22/12/2026). A fonte única: o tailwind.config.js e o código (ícones, menu) leem daqui.
   O verde-limão (nivel) é preenchimento, com o texto sobre-nivel (escuro) por cima; texto e ícone verdes usam nivel-forte.
   Contraste AA no fundo e no cartão: texto 15:1, apagado 7:1, nivel-forte 11:1, perigo 5:1. */
const COR = {
  fundo: '#0E1116',
  cartao: '#171B22',
  borda: '#2A303A',
  texto: '#F2F4F7',
  apagado: '#9AA3B2',
  nivel: '#C6F432',
  'sobre-nivel': '#12161C',
  'nivel-suave': '#1C2410',
  'nivel-forte': '#C6F432',
  alerta: '#F5B544',
  perigo: '#FF7A7A',
};
module.exports = { COR };
