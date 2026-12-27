/* Compromissos da frente 03: dia, hora, fim, lugar, aviso e "todo ano" (aniversário, renovação).
   Compromisso não se conclui nem se marca (como no Homya): aparece no Hoje na hora e some quando o dia passa. */
import { novoId, somarDias } from '../../dados/datas';
import { diaValido, hora, horaCurta, horaValida, minutos, type ItemHoje } from '../tarefas/comum';

export type Compromisso = {
  id: string;
  area: string | null;
  nome: string;
  dia: string; // AAAA-MM-DD
  hora: string | null; // null = o dia todo
  fim: string | null; // HH:MM; com fim antes do início, termina no dia seguinte (plantão)
  lugar: string | null;
  aviso: number | null; // minutos antes; 0 = na hora; sem hora, avisa às 9h do dia (ou na véspera, com 1440)
  todoAno: boolean;
  atualizado: number;
};

export const AVISOS: [number | null, string][] = [
  [null, 'Sem aviso'], [0, 'Na hora'], [15, '15 min antes'], [30, '30 min antes'], [60, '1 hora antes'], [120, '2 horas antes'], [1440, '1 dia antes'],
];

export const novo = (nome: string, dia: string, o: Partial<Compromisso> = {}): Compromisso => ({
  id: novoId(), area: null, nome: nome.trim(), dia, hora: null, fim: null, lugar: null, aviso: null, todoAno: false, atualizado: Date.now(), ...o,
});

const md = (d: string) => d.slice(5);
const ultimoDoMes = (a: number, m: number) => new Date(a, m, 0).getDate();

/* acontece neste dia? O "todo ano" de 29/02 cai em 28/02 nos anos sem ele */
export function ocorreEm(c: Compromisso, dia: string): boolean {
  if (dia === c.dia) return true;
  if (!c.todoAno || dia < c.dia) return false;
  if (md(dia) === md(c.dia)) return true;
  const [a, m, d] = dia.split('-').map(Number);
  return md(c.dia) === '02-29' && m === 2 && d === 28 && ultimoDoMes(a, 2) === 28;
}

/* a próxima vez a partir de dia (inclusive), ou null se já passou e não repete */
export function proximaVez(c: Compromisso, dia: string): string | null {
  if (c.dia >= dia) return c.dia;
  if (!c.todoAno) return null;
  const a = Number(dia.slice(0, 4));
  for (const ano of [a, a + 1]) {
    const [, m, d] = c.dia.split('-').map(Number);
    const x = `${ano}-${String(m).padStart(2, '0')}-${String(Math.min(d, ultimoDoMes(ano, m))).padStart(2, '0')}`;
    if (x >= dia) return x;
  }
  return null;
}

/* os próximos, em ordem (dia e hora), a partir de hoje e por até "dias" dias */
export function proximos(lista: Compromisso[], hoje: string, dias = 30): { c: Compromisso; dia: string }[] {
  const fim = somarDias(hoje, dias);
  return lista
    .map(c => ({ c, dia: proximaVez(c, hoje) }))
    .filter((x): x is { c: Compromisso; dia: string } => !!x.dia && x.dia <= fim)
    .sort((a, b) => (a.dia === b.dia ? (a.c.hora ? minutos(a.c.hora) : -1) - (b.c.hora ? minutos(b.c.hora) : -1) : a.dia < b.dia ? -1 : 1));
}

/* "14h às 15h30 · Clínica", "O dia todo", "19h às 7h (termina amanhã)" */
export function detalhe(c: Compromisso): string {
  const h = !c.hora ? 'O dia todo' : c.fim ? `${horaCurta(c.hora)} às ${horaCurta(c.fim)}${minutos(c.fim) <= minutos(c.hora) ? ' (termina no dia seguinte)' : ''}` : horaCurta(c.hora);
  return c.lugar ? `${h} · ${c.lugar}` : h;
}

/* no Hoje: os de hoje, que não se marcam */
export const noHoje = (lista: Compromisso[], hoje: string): ItemHoje[] =>
  lista.filter(c => ocorreEm(c, hoje)).map(c => ({
    id: 'compromisso:' + c.id, origem: 'compromisso', area: c.area, titulo: c.nome, detalhe: detalhe(c), hora: c.hora, feito: false, marcavel: false,
  }));

/* quando avisar, na vez deste dia: { dia, hora } no fuso do aparelho, ou null */
export function quandoAvisar(c: Compromisso, dia: string): { dia: string; hora: string } | null {
  if (c.aviso === null || !ocorreEm(c, dia)) return null;
  const base = c.hora ? minutos(c.hora) : 9 * 60;
  const t = base - c.aviso;
  const desloca = Math.floor(t / 1440);
  return { dia: somarDias(dia, desloca), hora: hora(t - desloca * 1440) };
}

/* aniversário: quantos anos faz nesta vez (para "Ana faz 30") quando o primeiro dia é o nascimento */
export function anos(c: Compromisso, dia: string) {
  if (!c.todoAno || dia < c.dia) return 0;
  const n = Number(dia.slice(0, 4)) - Number(c.dia.slice(0, 4));
  return dia.slice(5) < c.dia.slice(5) && !ocorreEm(c, dia) ? n - 1 : n;
}

/* compromisso de fora (Nivo ou pacote do Homya) */
export function deFora(x: Record<string, unknown>, area: string | null): Compromisso | null {
  const nome = typeof x.nome === 'string' ? x.nome.trim().slice(0, 200) : '';
  if (!nome || !diaValido(x.dia)) return null;
  const h = horaValida(x.hora) ? x.hora : null;
  return novo(nome, x.dia, {
    area, hora: h, fim: h && horaValida(x.fim) ? x.fim : null,
    lugar: typeof x.lugar === 'string' && x.lugar.trim() ? x.lugar.trim().slice(0, 120) : null,
    aviso: typeof x.aviso === 'number' && AVISOS.some(([v]) => v === x.aviso) ? x.aviso : null,
    todoAno: x.todoAno === true,
  });
}
