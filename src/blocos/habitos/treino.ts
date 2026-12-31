/* Frente 02 · Treino (Marcel, 27/12/2026: a página de treino para quem vem do Homya): as fichas, os exercícios, as séries e a carga,
   sem tela e sem banco. Mesmo jeito do treino do Homya (src/dados/regras/habitos/treino.ts do homya-app), para o Trazer do Homya
   chegar inteiro: cada exercício tem um id (a evolução segue o id, mesmo que o nome mude), cada ficha tem os dias da semana
   (0 = domingo) e os exercícios, e cada dia guarda as séries de cada exercício (kg e repetições).
   Fica nos extras do hábito (src/blocos/habitos/guardar.ts, chave plano:hábito): `treino` (as fichas) e `series` (o que foi feito),
   em JSON, como os pesos e os dias sem. */

export type Exercicio = { id: string; nome: string; reps?: number; series?: number }; // reps: as repetições que quer fazer em cada série; series: quantas (a IA diz ao montar)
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
  u?.s.length ? u.s.map(x => ({ ...x })) : Array.from({ length: e?.series ?? 3 }, () => ({ kg: 0, r: e?.reps ?? 10 }));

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

/* ---------- a evolução (Marcel, 31/12/2026: "organizar visualmente os treinos como o Homya fazia") ---------- */
/* volume = peso × repetições de cada série (sem peso, conta as repetições, como no Homya) */
export const volume = (s: Serie[]) => s.reduce((t, x) => t + (x.kg > 0 ? x.kg * x.r : 0), 0);
const comPeso = (h: FeitoTreino[], ex: string) => h.some(x => x.ex === ex && x.s.some(y => y.kg > 0));

/* o melhor de cada vez: o maior peso (sem peso nenhum, o maior número de repetições numa série) */
const melhorDe = (s: Serie[], peso: boolean) => Math.max(0, ...s.map(x => (peso ? x.kg : x.r)));

/* o recorde de um exercício e o dia em que veio; un = kg ou repetições */
export function recorde(h: FeitoTreino[], ex: string): { v: number; dia: string; un: 'kg' | 'repetições' } | null {
  const peso = comPeso(h, ex);
  let r: { v: number; dia: string } | null = null;
  for (const x of h) if (x.ex === ex && x.s.length) {
    const v = melhorDe(x.s, peso);
    if (v > 0 && (!r || v > r.v)) r = { v, dia: x.dia }; // empate: fica o primeiro dia em que chegou
  }
  return r ? { ...r, un: peso ? 'kg' : 'repetições' } : null;
}

/* os pontos do gráfico: o melhor de cada treino, os n mais novos, do mais velho para o mais novo; recorde = a vez que bateu o recorde */
export function evolucao(h: FeitoTreino[], ex: string, n = 10) {
  const peso = comPeso(h, ex);
  const vezes = h.filter(x => x.ex === ex && x.s.length).sort((a, b) => a.dia.localeCompare(b.dia));
  let maior = 0;
  const pontos = vezes.map(x => {
    const v = melhorDe(x.s, peso);
    const bateu = v > maior;
    if (bateu) maior = v;
    return { dia: x.dia, v, recorde: bateu, vol: volume(x.s) };
  });
  return { pontos: pontos.slice(-n), un: peso ? ('kg' as const) : ('repetições' as const), vezes: vezes.length };
}

/* a semana (de domingo) e o mês do dia: treinos (dias com séries), séries e volume */
export function resumoDoPeriodo(h: FeitoTreino[], dia: string, periodo: 'semana' | 'mes') {
  const d = new Date(`${dia}T12:00:00`);
  if (periodo === 'semana') d.setDate(d.getDate() - d.getDay());
  else d.setDate(1);
  const desde = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const L = h.filter(x => x.dia >= desde && x.dia <= dia);
  return { treinos: new Set(L.map(x => x.dia)).size, series: L.reduce((t, x) => t + x.s.length, 0), volume: L.reduce((t, x) => t + volume(x.s), 0) };
}

/* "4.250 kg"; acima de 10 t, "12,5 t" */
export const pesoTexto = (kg: number) =>
  kg >= 10000 ? `${virgula(kg / 1000)} t` : `${Math.round(kg).toLocaleString('pt-BR')} kg`;
export const valorTexto = (v: number, un: 'kg' | 'repetições') => (un === 'kg' ? `${virgula(v)} kg` : `${v} ${v === 1 ? 'repetição' : 'repetições'}`);

/* ---------- o descanso que começa ao marcar a série ---------- */
export const DESCANSO_PADRAO = 90;
/* "1:05" */
export const relogio = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

/* ---------- a ficha que a IA monta pela conversa ---------- */
export type FichaDaIA = { nome: string; dias: number[]; exercicios: { nome: string; series?: number; reps?: number }[] };
export type TreinoDaIA = { descanso_s?: number | null; fichas: FichaDaIA[] };
/* limpa o que a IA mandou (pode vir a mais ou fora do formato): até 6 fichas, 10 exercícios cada, um dia da semana numa ficha só;
   exercício de mesmo nome em duas fichas é o mesmo (a evolução segue junto) */
export function treinoDaIA(ia: TreinoDaIA | null | undefined, id: () => string): Treino | null {
  if (!ia || !Array.isArray(ia.fichas)) return null;
  let t: Treino = { ex: [], fichas: [] };
  const usados = new Set<number>();
  for (const f of ia.fichas.slice(0, 6)) {
    const nome = String(f?.nome ?? '').trim().slice(0, 40);
    const dias = [...new Set((Array.isArray(f?.dias) ? f.dias : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6 && !usados.has(d)))].sort();
    dias.forEach(d => usados.add(d));
    const ex: string[] = [];
    for (const e of (Array.isArray(f?.exercicios) ? f.exercicios : []).slice(0, 10)) {
      const n = String(e?.nome ?? '').trim().slice(0, 60);
      if (!n) continue;
      t = novoExercicio(t, n, id());
      const eid = idDoExercicio(t, n)!;
      const reps = Math.round(Number(e?.reps));
      const series = Math.round(Number(e?.series));
      t = { ...t, ex: t.ex.map(x => (x.id === eid ? { ...x, ...(reps > 0 && reps <= 100 ? { reps } : {}), ...(series > 0 && series <= MAX_SERIES ? { series } : {}) } : x)) };
      if (!ex.includes(eid)) ex.push(eid);
    }
    if (ex.length) t = { ...t, fichas: [...t.fichas, { id: id(), nome: nome || `Treino ${String.fromCharCode(65 + t.fichas.length)}`, dias, ex }] };
  }
  if (!t.fichas.length) return null;
  const d = Math.round(Number(ia.descanso_s));
  return d > 0 && d <= 600 ? { ...t, descanso: d } : t;
}

/* "3×10" de um exercício da ficha (o que a IA propôs) */
export const metaDoExercicio = (e: Exercicio | undefined) => (e?.reps ? `${e.series ?? 3}×${e.reps}` : '');
