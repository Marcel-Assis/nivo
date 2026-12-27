/* Frente 02 · Rotina e escala: as regras puras, sem tela e sem banco.
   A escala diz, para cada dia, se a pessoa trabalha e em qual turno. Serve para quem trabalha de segunda a sexta (semana fixa)
   e para quem trabalha em escala: 12x36, 24x48, 6x1, 4x4, turnos que giram. É o público de nicho do Nivo, então as contas ficam aqui,
   no código, e não na IA (o Nivo pergunta a escala e grava estes dados; quem calcula o dia é esta função).

   Regras:
   - Trocar a escala nunca reescreve o passado: a escala nova entra no histórico com "desde" e só vale dali para a frente.
   - Mudar um dia (imprevisto, folga extra, plantão extra, trocar dois dias, atrasar) é uma exceção daquele dia; a escala não muda.
   - Datas em texto AAAA-MM-DD, no fuso do aparelho (como em src/dados/datas.ts). */

/* um turno de trabalho; fim menor que o início = vira a noite (19:00 → 07:00) */
export type Turno = { id: string; nome: string; inicio: string; fim: string };

export type Escala =
  /* semana fixa: os dias da semana em que trabalha (0 = domingo), sempre no mesmo turno */
  | { tipo: 'semana'; dias: number[]; turno: Turno }
  /* ciclo que se repete a partir de um dia: cada posição é o id de um turno ou null (folga). 12x36 = [plantão, folga] */
  | { tipo: 'ciclo'; nome: string; turnos: Turno[]; ciclo: (string | null)[]; inicio: string };

/* o histórico: cada escala vale do "desde" até a próxima. Lista em qualquer ordem. */
export type HistoricoEscala = { desde: string; escala: Escala }[];

export type Mudanca =
  | { tipo: 'folga'; nota?: string } // folga extra, atestado, imprevisto
  | { tipo: 'turno'; turno: string; nota?: string } // plantão extra ou troca de turno (id de um turno da escala do dia)
  | { tipo: 'troca'; com: string; nota?: string } // trocou este dia com outro: cada um fica com o turno do outro
  | { tipo: 'atrasar'; minutos: number; nota?: string }; // o mesmo turno, mais tarde (ou mais cedo, com minutos negativos)

export type Mudancas = Record<string, Mudanca>;

export type DiaDeTrabalho = {
  dia: string;
  turno: Turno | null; // null = folga
  vira: boolean; // o turno passa da meia-noite
  saidaDaNoite: boolean; // o dia começa saindo de um turno que virou a noite (o descanso pesa mais)
  mudou: Mudanca | null; // a exceção aplicada neste dia, se houver
};

/* ---------- datas (as mesmas contas de src/dados/datas.ts, aqui para a regra rodar sozinha nos testes) ---------- */
const partes = (dia: string) => dia.split('-').map(Number);
const data = (dia: string) => { const [a, m, d] = partes(dia); return new Date(a, m - 1, d); };
const dois = (n: number) => String(n).padStart(2, '0');
const texto = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
export const somar = (dia: string, n: number) => { const [a, m, d] = partes(dia); return texto(new Date(a, m - 1, d + n)); };
/* dias de diferença; Date.UTC para não errar por causa do horário de verão */
export const entre = (de: string, ate: string) => {
  const [a1, m1, d1] = partes(de), [a2, m2, d2] = partes(ate);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 864e5);
};
export const minutos = (hora: string) => { const [h, m] = hora.split(':').map(Number); return h * 60 + (m || 0); };
export const hora = (min: number) => { const t = ((Math.round(min) % 1440) + 1440) % 1440; return `${dois(Math.floor(t / 60))}:${dois(t % 60)}`; };
export const vira = (t: Turno) => minutos(t.fim) <= minutos(t.inicio);
/* duração do turno em minutos (o que vira a noite soma o pedaço do dia seguinte) */
export const duracao = (t: Turno) => (minutos(t.fim) - minutos(t.inicio) + 1440) % 1440 || 1440;

/* ---------- escalas prontas (a pessoa escolhe uma e só diz o primeiro dia de trabalho e o horário) ---------- */
export type Pronta = { id: string; nome: string; explica: string; montar: (inicio: string, turno: Turno) => Escala };
const ciclo = (nome: string, padrao: (0 | 1)[]) => (inicio: string, turno: Turno): Escala =>
  ({ tipo: 'ciclo', nome, turnos: [turno], ciclo: padrao.map(p => (p ? turno.id : null)), inicio });

export const PRONTAS: Pronta[] = [
  { id: '5x2', nome: 'Segunda a sexta', explica: 'Trabalha de segunda a sexta e folga no fim de semana.',
    montar: (_i, turno) => ({ tipo: 'semana', dias: [1, 2, 3, 4, 5], turno }) },
  { id: '12x36', nome: '12x36', explica: 'Trabalha 12 horas e descansa 36: um dia sim, um dia não.', montar: ciclo('12x36', [1, 0]) },
  { id: '24x48', nome: '24x48', explica: 'Trabalha 24 horas e descansa 48: um dia sim, dois não.', montar: ciclo('24x48', [1, 0, 0]) },
  { id: '6x1', nome: '6x1', explica: 'Trabalha 6 dias e folga 1.', montar: ciclo('6x1', [1, 1, 1, 1, 1, 1, 0]) },
  { id: '5x1', nome: '5x1', explica: 'Trabalha 5 dias e folga 1: a folga cai num dia diferente a cada semana.', montar: ciclo('5x1', [1, 1, 1, 1, 1, 0]) },
  { id: '4x4', nome: '4x4', explica: 'Trabalha 4 dias e folga 4.', montar: ciclo('4x4', [1, 1, 1, 1, 0, 0, 0, 0]) },
];

/* turnos que giram (ex.: 2 manhãs, 2 tardes, 2 noites, 2 folgas): cada bloco com o turno e quantos dias */
export function turnosQueGiram(nome: string, inicio: string, blocos: { turno: Turno | null; dias: number }[]): Escala {
  const turnos: Turno[] = [];
  const seq: (string | null)[] = [];
  for (const b of blocos) {
    if (b.turno && !turnos.some(t => t.id === b.turno!.id)) turnos.push(b.turno);
    for (let i = 0; i < Math.max(0, Math.floor(b.dias)); i++) seq.push(b.turno ? b.turno.id : null);
  }
  return { tipo: 'ciclo', nome, turnos, ciclo: seq, inicio };
}

/* ---------- o dia ---------- */

/* a escala que vale num dia: a de "desde" mais recente que não passa do dia; antes da primeira, nenhuma */
export function escalaNoDia(hist: HistoricoEscala, dia: string): Escala | null {
  let melhor: { desde: string; escala: Escala } | null = null;
  for (const h of hist) if (h.desde <= dia && (!melhor || h.desde >= melhor.desde)) melhor = h;
  return melhor ? melhor.escala : null;
}

/* trocar a escala a partir de um dia: o que vale antes continua igual (o passado não muda) */
export function trocarEscala(hist: HistoricoEscala, desde: string, escala: Escala): HistoricoEscala {
  return [...hist.filter(h => h.desde !== desde), { desde, escala }].sort((a, b) => (a.desde < b.desde ? -1 : 1));
}

/* o turno pela escala, sem as mudanças do dia */
export function turnoDaEscala(e: Escala | null, dia: string): Turno | null {
  if (!e) return null;
  if (e.tipo === 'semana') return e.dias.includes(data(dia).getDay()) ? e.turno : null;
  if (!e.ciclo.length) return null;
  const n = e.ciclo.length;
  const pos = ((entre(e.inicio, dia) % n) + n) % n; // antes do início o ciclo também vale, contado para trás
  const id = e.ciclo[pos];
  return id ? e.turnos.find(t => t.id === id) ?? null : null;
}

const turnoSemMudanca = (hist: HistoricoEscala, dia: string) => turnoDaEscala(escalaNoDia(hist, dia), dia);

/* o turno do dia, já com a mudança daquele dia */
function turnoComMudanca(hist: HistoricoEscala, mud: Mudancas, dia: string): { turno: Turno | null; mudou: Mudanca | null } {
  const m = mud[dia];
  const base = turnoSemMudanca(hist, dia);
  if (!m) return { turno: base, mudou: null };
  if (m.tipo === 'folga') return { turno: null, mudou: m };
  if (m.tipo === 'turno') {
    const e = escalaNoDia(hist, dia);
    const todos = e ? (e.tipo === 'semana' ? [e.turno] : e.turnos) : [];
    return { turno: todos.find(t => t.id === m.turno) ?? base, mudou: m };
  }
  if (m.tipo === 'troca') return { turno: turnoSemMudanca(hist, m.com), mudou: m };
  if (!base) return { turno: null, mudou: m }; // atrasar uma folga não faz nada
  const ini = minutos(base.inicio) + m.minutos;
  return { turno: { ...base, inicio: hora(ini), fim: hora(ini + duracao(base)) }, mudou: m };
}

export function diaDeTrabalho(hist: HistoricoEscala, mud: Mudancas, dia: string): DiaDeTrabalho {
  const { turno, mudou } = turnoComMudanca(hist, mud, dia);
  const ontem = turnoComMudanca(hist, mud, somar(dia, -1)).turno;
  return { dia, turno, vira: !!turno && vira(turno), saidaDaNoite: !!ontem && vira(ontem), mudou };
}

/* trocar dois dias: grava a troca nos dois (cada um aponta para o outro) */
export function trocarDias(mud: Mudancas, a: string, b: string, nota?: string): Mudancas {
  if (a === b) return mud;
  return { ...mud, [a]: { tipo: 'troca', com: b, nota }, [b]: { tipo: 'troca', com: a, nota } };
}

/* desfazer a mudança de um dia (a troca desfaz dos dois lados) */
export function desfazerDia(mud: Mudancas, dia: string): Mudancas {
  const m = mud[dia];
  const resto = { ...mud };
  delete resto[dia];
  if (m?.tipo === 'troca') {
    const outro = resto[m.com];
    if (outro?.tipo === 'troca' && outro.com === dia) delete resto[m.com];
  }
  return resto;
}

/* os próximos dias de folga a partir de um dia (inclui o próprio): "sua próxima folga é sábado" */
export function proximasFolgas(hist: HistoricoEscala, mud: Mudancas, de: string, quantas = 3, limite = 60): string[] {
  const out: string[] = [];
  for (let i = 0; i < limite && out.length < quantas; i++) {
    const d = somar(de, i);
    if (!diaDeTrabalho(hist, mud, d).turno) out.push(d);
  }
  return out;
}

/* horas de trabalho num período (para a carga da semana do plano): soma a duração dos turnos que começam em cada dia */
export function horasNoPeriodo(hist: HistoricoEscala, mud: Mudancas, de: string, dias: number): number {
  let min = 0;
  for (let i = 0; i < dias; i++) {
    const t = diaDeTrabalho(hist, mud, somar(de, i)).turno;
    if (t) min += duracao(t);
  }
  return min / 60;
}

/* texto curto do dia, para a linha da rotina no Hoje */
export function frase(d: DiaDeTrabalho): string {
  if (!d.turno) return d.saidaDaNoite ? 'Folga, saindo do plantão' : 'Folga';
  return `${d.turno.nome}, das ${d.turno.inicio} às ${d.turno.fim}${d.vira ? ' do dia seguinte' : ''}`;
}
