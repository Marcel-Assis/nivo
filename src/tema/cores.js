/* As cores do Nivo: "papel, tinta e um degrau lima" (proposta de visual v1 do Marcel, 22/12/2026). Claro é o padrão; o escuro (Noite)
   segue o celular. As classes (bg-fundo, text-texto…) leem variáveis CSS (src/global.css), então trocam de tema sozinhas; o código
   (ícones, estilos) lê o tema certo por useCores() (src/tema/useCores.ts). Use só estes nomes.
   - lima: a única cor forte, só no que avança (aba ativa, cartão principal do Hoje, nível atual, o símbolo). Sempre com tinta por cima
     (sobre-lima); nunca texto lima em fundo claro.
   - acao: o botão principal e o menu (tinta no claro, papel no escuro), com sobre-acao por cima.
   - p1 a p4: a cor de cada plano (Lilás, Céu, Pêssego, Menta), sempre com tinta por cima.
   Contraste AA: texto 17:1, apagado 6,3:1 (claro) e 7,6:1 (escuro), perigo 5,9:1 e 6:1. */
const CLARO = {
  fundo: '#F4F2EC',
  cartao: '#FFFFFF',
  sup2: '#EAE7DE',
  borda: '#15140F1F',
  linha: '#15140F14',
  texto: '#15140F',
  apagado: '#5C5A52',
  lima: '#D7FF3C',
  'sobre-lima': '#15140F',
  acao: '#15140F',
  'sobre-acao': '#FFFFFF',
  p1: '#C9B8FF',
  p2: '#A9D8FF',
  p3: '#FFC9A3',
  p4: '#B9EBC8',
  ok: '#2E6B00',
  perigo: '#B42318',
};
const ESCURO = {
  fundo: '#100F0C',
  cartao: '#1C1B17',
  sup2: '#2A2823',
  borda: '#FFFFFF24',
  linha: '#FFFFFF14',
  texto: '#F2F0E8',
  apagado: '#A9A699',
  lima: '#D7FF3C',
  'sobre-lima': '#15140F',
  acao: '#F2F0E8',
  'sobre-acao': '#100F0C',
  p1: '#C9B8FF',
  p2: '#A9D8FF',
  p3: '#FFC9A3',
  p4: '#B9EBC8',
  ok: '#B6F26A',
  perigo: '#FF8A80',
};
/* nomes antigos, para o que ainda não passou para o visual novo */
const ANTIGOS = { nivel: 'lima', 'sobre-nivel': 'sobre-lima', 'nivel-forte': 'texto', 'nivel-suave': 'sup2', alerta: 'p3' };
const COR = Object.fromEntries([...Object.keys(CLARO), ...Object.keys(ANTIGOS)].map(k => [k, `var(--cor-${ANTIGOS[k] || k})`]));
module.exports = { COR, CLARO, ESCURO };
