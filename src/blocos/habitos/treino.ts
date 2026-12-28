/* Frente 02 · Treino (Marcel, 27/12/2026: a página de treino para quem vem do Homya): as fichas, os exercícios, as séries e a carga,
   sem tela e sem banco. Mesmo jeito do treino do Homya (src/dados/regras/habitos/treino.ts do homya-app), para o Trazer do Homya
   chegar inteiro: cada exercício tem um id (a evolução segue o id, mesmo que o nome mude), cada ficha tem os dias da semana
   (0 = domingo) e os exercícios, e cada dia guarda as séries de cada exercício (kg e repetições).
   Fica nos extras do hábito (src/blocos/habitos/guardar.ts, chave plano:hábito): `treino` (as fichas) e `series` (o que foi feito),
   em JSON, como os pesos e os dias sem. */

export type Exercicio = { id: string; nome: string; reps?: number }; // reps: as repetições que a pessoa quer fazer em cada série
export type FichaTreino = { id: string; nome: string; dias: number[]; ex: string[] };
export type Treino = { ex: Exercicio[]; fichas: FichaTreino[]; descanso?: number };
export type Serie = { kg: number; r: number };
export type FeitoTreino = { dia: string; ex: string; s: Serie[] };

export const TREINO_VAZIO: Treino = { ex: [], fichas: [] };
export const MAX_SERIES = 12;
export const MAX_HISTORICO = 3000; // dias × exercícios guardados (os mais novos ficam)

const diaDaSemana = (dia: string) => new Date(`${dia}T12:00:00`).getDay();
const virgula = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

export function lerTreino(v: unknown): Treino {
  try {
    const t = v ? (JSON.parse(String(v)) as Partial<Treino>) : {};
    return { ex: Array.isArray(t.ex) ? t.ex : [], fichas: Array.isArray(t.fichas) ? t.fichas : [], ...(t.descanso ? { descanso: t.descanso } : {}) };
  } catch {
    return TREINO_VAZIO;
  }
}
export function lerSeries(v: unknown): FeitoTreino[] {
  try {
    const l = v ? (JSON.parse(String(v)) as FeitoTreino[]) : [];
    return Array.isArray(l) ? l : [];
  } catch {
    return [];
  }
}

export const nomeDo = (t: Treino, ex: string) => t.ex.find(x => x.id === ex)?.nome ?? 'Exercício';

/* a ficha do dia: a que tem o dia da semana; sem nenhuma, a primeira. Sem fichas, todos os exercícios */
export function fichaDoDia(t: Treino, dia: string): FichaTreino | null {
  if (!t.fichas.length) return t.ex.length ? { id: 'todos', nome: 'Exercícios', dias: [], ex: t.ex.map(x => x.id) } : null;
  const wd = diaDaSemana(dia);
  return t.fichas.find(f => f.dias.includes(wd)) ?? null;
}

/* a última vez de um exercício antes de um dia (ou de qualquer dia, sem `antes`) */
export function ultimaVez(h: FeitoTreino[], ex: string, antes?: string): FeitoTreino | null {
  let u: FeitoTreino | null = null;
  for (const x of h) if (x.ex === ex && x.s.length && (!antes || x.dia < antes) && (!u || x.dia > u.dia)) u = x;
  return u;
}
export const doDia = (h: FeitoTreino[], ex: string, dia: string) => h.find(x => x.ex === ex && x.dia === dia) ?? null;

/* "3×10 · 40 kg"; pesos diferentes: "3 séries · até 45 kg"; só as repetições mudam: "10, 10, 8 · 40 kg" (como o Homya mostra) */
export function seriesTexto(s: Serie[]): string {
  if (!s.length) return '';
  const max = Math.max(...s.map(x => x.kg));
  if (new Set(s.map(x => x.kg)).size > 1) return `${s.length} ${s.length === 1 ? 'série' : 'séries'} · até ${virgula(max)} kg`;
  const peso = max ? ` · ${virgula(max)} kg` : '';
  if (new Set(s.map(x => x.r)).size > 1) return `${s.map(x => x.r).join(', ')}${peso}`;
  return `${s.length}×${s[0].r}${peso}`;
}

/* subir a carga (dupla progressão, como no Homya): fez as repetições que queria em todas as séries da última vez → +2,5 kg;
   sem peso (barra, flexão), +1 repetição. Sem as repetições que queria, não sugere nada */
export function sugestao(e: Exercicio | undefined, u: FeitoTreino | null): string | null {
  if (!e?.reps || !u?.s.length || !u.s.every(x => x.r >= e.reps!)) return null;
  const kg = Math.max(...u.s.map(x => x.kg));
  return kg > 0 ? `tente ${virgula(kg + 2.5)} kg` : `tente ${e.reps + 1} repetições`;
}

/* as séries para começar a anotar hoje: as da última vez; sem última vez, 3 séries com as repetições que quer */
export const seriesIniciais = (e: Exercicio | undefined, u: FeitoTreino | null): Serie[] =>
  u?.s.length ? u.s.map(x => ({ ...x })) : Array.from({ length: 3 }, () => ({ kg: 0, r: e?.reps ?? 10 }));

/* anota (ou troca) as séries de um exercício num dia; séries sem repetição saem; o histórico fica dos mais novos */
export function anotar(h: FeitoTreino[], dia: string, ex: string, s: Serie[]): FeitoTreino[] {
  const limpas = s
    .filter(x => Number.isFinite(x.r) && x.r > 0)
    .slice(0, MAX_SERIES)
    .map(x => ({ kg: Number.isFinite(x.kg) && x.kg > 0 ? Math.round(x.kg * 10) / 10 : 0, r: Math.round(x.r) }));
  const resto = h.filter(x => !(x.ex === ex && x.dia === dia));
  const novo = limpas.length ? [...resto, { dia, ex, s: limpas }] : resto;
  return novo.sort((a, b) => a.dia.localeCompare(b.dia)).slice(-MAX_HISTORICO);
}

/* os últimos dias de treino, do mais novo para o mais velho */
export function ultimosDias(h: FeitoTreino[], n = 5): { dia: string; itens: FeitoTreino[] }[] {
  const dias = [...new Set(h.map(x => x.dia))].sort().reverse().slice(0, n);
  return dias.map(dia => ({ dia, itens: h.filter(x => x.dia === dia) }));
}

/* ---------- mudar as fichas (o Editar do hábito) ---------- */
export const novoExercicio = (t: Treino, nome: string, id: string): Treino => {
  const n = nome.trim().slice(0, 60);
  if (!n) return t;
  /* exercício de mesmo nome é reaproveitado (a evolução continua) */
  const igual = t.ex.find(x => x.nome.toLowerCase() === n.toLowerCase());
  return igual ? t : { ...t, ex: [...t.ex, { id, nome: n }] };
};
export const idDoExercicio = (t: Treino, nome: string) => t.ex.find(x => x.nome.toLowerCase() === nome.trim().toLowerCase())?.id ?? null;
export const mudarFicha = (t: Treino, id: string, patch: Partial<Omit<FichaTreino, 'id'>>): Treino => ({
  ...t,
  fichas: t.fichas.map(f => (f.id === id ? { ...f, ...patch, ...(patch.nome !== undefined ? { nome: patch.nome.slice(0, 40) } : {}) } : f)),
});
/* um dia da semana fica em uma ficha só (é o que diz qual é o treino de hoje) */
export function alternarDia(t: Treino, id: string, wd: number): Treino {
  const f = t.fichas.find(x => x.id === id);
  if (!f) return t;
  const tem = f.dias.includes(wd);
  return {
    ...t,
    fichas: t.fichas.map(x =>
      x.id === id ? { ...x, dias: tem ? x.dias.filter(d => d !== wd) : [...x.dias, wd].sort() } : tem ? x : { ...x, dias: x.dias.filter(d => d !== wd) },
    ),
  };
}
/* os dias de treinar do hábito: os das fichas (sem nenhum, todo dia) */
export const diasDoTreino = (t: Treino) => {
  const d = [...new Set(t.fichas.flatMap(f => f.dias))].sort();
  return d.length ? d : [0, 1, 2, 3, 4, 5, 6];
};
