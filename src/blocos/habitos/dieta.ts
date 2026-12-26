/* Frente 02 · Dieta: as contas, sem tela e sem banco (habitos.dieta.* no Homya).
   Refeições do dia e extras, alimentos com medidas caseiras e kcal, "Comi isto" com gramas e macros,
   calorias de hoje (meta, comeu, gastou no treino, resta) e o custo da dieta pelo preço que a pessoa pagou.
   A base de alimentos ainda não está aqui (fonte a decidir; proposta: TACO, da Unicamp). */

/* valores por 100 g; medidas caseiras em gramas ("1 colher de sopa" = 15 g) */
export type Alimento = {
  id: string; nome: string;
  kcal: number; proteina: number; carbo: number; gordura: number;
  medidas?: { nome: string; gramas: number }[];
  preco?: { valor: number; gramas: number }; // ex.: R$ 8,90 o pacote de 500 g
};
export type Comido = { alimento: string; gramas: number; refeicao: string; dia: string };
export type Refeicao = { id: string; nome: string; hora?: string };
export type Totais = { kcal: number; proteina: number; carbo: number; gordura: number };

export const REFEICOES: Refeicao[] = [
  { id: 'cafe', nome: 'Café da manhã', hora: '07:00' },
  { id: 'almoco', nome: 'Almoço', hora: '12:00' },
  { id: 'lanche', nome: 'Lanche', hora: '16:00' },
  { id: 'jantar', nome: 'Jantar', hora: '19:30' },
  { id: 'extra', nome: 'Extras' },
];

const zero = (): Totais => ({ kcal: 0, proteina: 0, carbo: 0, gordura: 0 });
const r1 = (n: number) => Math.round(n * 10) / 10;

/* gramas de uma medida caseira ("2 colheres de sopa"); sem a medida, null */
export function gramasDaMedida(a: Alimento, medida: string, quantas = 1): number | null {
  const m = a.medidas?.find(x => x.nome === medida);
  return m && quantas > 0 ? r1(m.gramas * quantas) : null;
}

/* "Comi isto": o que um tanto de gramas de um alimento dá */
export function deGramas(a: Alimento, gramas: number): Totais {
  const f = Math.max(0, gramas) / 100;
  return { kcal: Math.round(a.kcal * f), proteina: r1(a.proteina * f), carbo: r1(a.carbo * f), gordura: r1(a.gordura * f) };
}

/* soma o que foi comido (num dia, numa refeição); alimento que sumiu da base não conta */
export function somar(itens: Comido[], base: Alimento[], filtro: (c: Comido) => boolean = () => true): Totais {
  const t = zero();
  for (const c of itens) {
    if (!filtro(c)) continue;
    const a = base.find(x => x.id === c.alimento);
    if (!a) continue;
    const v = deGramas(a, c.gramas);
    t.kcal += v.kcal; t.proteina += v.proteina; t.carbo += v.carbo; t.gordura += v.gordura;
  }
  return { kcal: t.kcal, proteina: r1(t.proteina), carbo: r1(t.carbo), gordura: r1(t.gordura) };
}

/* calorias de hoje: a meta mais o que gastou no treino, menos o que comeu. "resta" negativo = passou (sem bronca: a tela diz quanto passou) */
export function caloriasDoDia(meta: number, comeu: number, gastou = 0) {
  const resta = Math.round(meta + gastou - comeu);
  return { meta, comeu, gastou, resta, passou: resta < 0 ? -resta : 0 };
}

/* meta de calorias pelo corpo (Mifflin-St Jeor, 1990) × atividade; objetivo: perder (-15%), manter, ganhar (+10%) */
export type Atividade = 'parado' | 'leve' | 'moderado' | 'intenso';
const FATOR: Record<Atividade, number> = { parado: 1.2, leve: 1.375, moderado: 1.55, intenso: 1.725 };
export function metaDeCalorias(p: { kg: number; cm: number; idade: number; sexo: 'f' | 'm'; atividade: Atividade; objetivo: 'perder' | 'manter' | 'ganhar' }): number | null {
  if (!(p.kg > 30 && p.kg < 250 && p.cm > 120 && p.cm < 230 && p.idade >= 14 && p.idade < 100)) return null;
  const tmb = 10 * p.kg + 6.25 * p.cm - 5 * p.idade + (p.sexo === 'm' ? 5 : -161);
  const ajuste = p.objetivo === 'perder' ? 0.85 : p.objetivo === 'ganhar' ? 1.1 : 1;
  return Math.round((tmb * FATOR[p.atividade] * ajuste) / 50) * 50;
}

/* custo: pelo preço pago (por grama) × o que foi comido; alimento sem preço fica fora e é contado à parte */
export function custo(itens: Comido[], base: Alimento[]) {
  let valor = 0, semPreco = 0;
  for (const c of itens) {
    const a = base.find(x => x.id === c.alimento);
    if (!a) continue;
    if (a.preco && a.preco.gramas > 0) valor += (a.preco.valor / a.preco.gramas) * c.gramas;
    else semPreco++;
  }
  return { valor: Math.round(valor * 100) / 100, semPreco };
}

/* a mesma refeição de ontem, para "Repetir ontem" (os itens copiados para o dia novo) */
export const repetir = (itens: Comido[], de: string, para: string, refeicao?: string): Comido[] =>
  itens.filter(c => c.dia === de && (!refeicao || c.refeicao === refeicao)).map(c => ({ ...c, dia: para }));

/* ---------- a base de alimentos (TACO, em src/blocos/habitos/taco.ts) ---------- */
export const deTaco = (linhas: [string, number, number, number, number, number][]): Alimento[] =>
  linhas.map((l, i) => ({ id: `taco${i}`, nome: l[0], kcal: l[2], proteina: l[3], carbo: l[4], gordura: l[5] }));

const sem = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/* busca pelo nome, sem acento; todas as palavras precisam aparecer; o que começa pela primeira palavra vem antes */
export function buscarAlimento(base: Alimento[], texto: string, quantos = 8): Alimento[] {
  const ps = sem(texto).split(/[\s,]+/).filter(p => p.length > 1);
  if (!ps.length) return [];
  const achou = base.filter(a => { const n = sem(a.nome); return ps.every(p => n.includes(p)); });
  return achou.sort((a, b) => Number(!sem(b.nome).startsWith(ps[0])) - Number(!sem(a.nome).startsWith(ps[0])) || a.nome.length - b.nome.length).slice(0, quantos);
}
