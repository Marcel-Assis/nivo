/* As áreas prontas para tocar (Marcel, 27/12/2026: "deixe áreas pré-prontas para o usuário escolher, como Saúde, Profissional,
   Espiritual, Relacionamento…"). Aparecem em "Em qual área?" e em Nova área, só as que a pessoa ainda não tem. */
export const AREAS_PRONTAS = ['Saúde', 'Profissional', 'Estudo', 'Dinheiro', 'Espiritual', 'Relacionamentos', 'Família', 'Saúde mental', 'Lazer', 'Casa', 'Leitura'];

const igual = (a: string, b: string) => a.trim().toLocaleLowerCase('pt-BR') === b.trim().toLocaleLowerCase('pt-BR');
/* as prontas que ainda não existem entre as áreas da pessoa */
export const prontasQueFaltam = (areas: { nome: string }[]) => AREAS_PRONTAS.filter(p => !areas.some(a => igual(a.nome, p)));

/* o que combina com cada área pronta (Marcel, 27/12/2026: "por ter as áreas escolhidas antes, poderia segmentar essas opções"):
   as medidas do hábito que aparecem primeiro (unidades de PRONTAS e 'quit' = Parar de…) e se o plano costuma ser de juntar dinheiro.
   O resto fica em "Ver todas". Área com outro nome (criada pela pessoa) mostra tudo. */
type Jeito = { medidas: string[]; juntar: boolean };
const JEITOS: Record<string, Jeito> = {
  'saúde': { medidas: ['ml', 'min', 'km', 'h', 'quit'], juntar: false },
  'saúde mental': { medidas: ['min', 'h', 'vezes', 'quit'], juntar: false },
  estudo: { medidas: ['páginas', 'min', 'vezes'], juntar: false },
  profissional: { medidas: ['vezes', 'min', 'páginas'], juntar: false },
  leitura: { medidas: ['páginas', 'min'], juntar: false },
  dinheiro: { medidas: ['vezes', 'quit'], juntar: true },
  espiritual: { medidas: ['min', 'vezes', 'páginas'], juntar: false },
  relacionamentos: { medidas: ['vezes', 'min'], juntar: false },
  'família': { medidas: ['vezes', 'min'], juntar: false },
  lazer: { medidas: ['min', 'vezes', 'h'], juntar: false },
  casa: { medidas: ['vezes', 'min'], juntar: true },
};
export const jeitoDaArea = (nome?: string): Jeito | null => (nome ? (JEITOS[nome.trim().toLocaleLowerCase('pt-BR')] ?? null) : null);
