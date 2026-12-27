/* Repetir uma tarefa, como no Pessoal do Homya (nextDue e occursOn do PWA): a cada N dias, dias da semana a cada N semanas,
   um dia do mês (-1 = o último), todo ano, ou N dias depois de feita. */
import { diaDaSemana, entre, somarDias } from '../../dados/datas';

export type Repetir =
  | { tipo: 'dias'; cada: number } // a cada N dias, contando da data marcada (1 = todo dia)
  | { tipo: 'depois'; cada: number } // N dias depois de feita (conta do dia em que foi feita)
  | { tipo: 'semana'; dias: number[]; cada: number } // dias da semana (0 = domingo), a cada N semanas
  | { tipo: 'mes'; dia: number } // todo dia X do mês; -1 = último dia; 31 em mês curto cai no último
  | { tipo: 'ano' }; // todo ano no mesmo dia (29/02 cai em 28/02 nos anos sem ele)

const partes = (dia: string) => dia.split('-').map(Number);
const ultimoDoMes = (a: number, m: number) => new Date(a, m, 0).getDate(); // m de 1 a 12
const domingoDa = (dia: string) => somarDias(dia, -diaDaSemana(dia));
const semanaCerta = (inicio: string, dia: string, cada: number) => Math.floor(entre(domingoDa(inicio), dia) / 7) % Math.max(1, cada) === 0;

function diaDoMes(a: number, m: number, d: number) {
  const ult = ultimoDoMes(a, m);
  const x = d === -1 ? ult : Math.min(d, ult);
  return `${a}-${String(m).padStart(2, '0')}-${String(x).padStart(2, '0')}`;
}

/* a tarefa que começa em inicio cai neste dia? (antes do início, nunca) */
export function caiEm(r: Repetir, inicio: string, dia: string): boolean {
  if (dia < inicio) return false;
  if (r.tipo === 'dias') return entre(inicio, dia) % Math.max(1, r.cada) === 0;
  if (r.tipo === 'depois') return dia === inicio; // só sabe a próxima depois de feita
  if (r.tipo === 'semana') return r.dias.includes(diaDaSemana(dia)) && semanaCerta(inicio, dia, r.cada);
  const [a, m, d] = partes(dia);
  if (r.tipo === 'mes') return diaDoMes(a, m, r.dia) === dia;
  const [, mi, di] = partes(inicio);
  return mi === m && diaDoMes(a, m, di) === dia;
}

/* a próxima vez depois de base (estritamente depois). inicio = a data marcada da tarefa, que dá a grade */
export function proxima(r: Repetir, inicio: string, base: string): string {
  if (r.tipo === 'depois') return somarDias(base, Math.max(1, r.cada));
  if (r.tipo === 'dias') {
    const cada = Math.max(1, r.cada);
    if (base < inicio) return inicio;
    return somarDias(inicio, (Math.floor(entre(inicio, base) / cada) + 1) * cada);
  }
  if (r.tipo === 'semana' && r.dias.length === 0) return somarDias(base, 7 * Math.max(1, r.cada));
  // semana, mês e ano: anda dia a dia até achar (no máximo ~2 anos, para o 29/02)
  for (let i = 1, d = somarDias(base, 1); i <= 800; i++, d = somarDias(d, 1)) if (caiEm(r, inicio, d)) return d;
  return somarDias(base, 365);
}

const NOMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const ORDEM = [1, 2, 3, 4, 5, 6, 0]; // a semana começa na segunda
const juntar = (a: string[]) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0] ?? '');
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/* "Todo dia", "Seg, qua e sex", "Dias úteis", "Todo dia 5", "Todo ano, 12 de março", "3 dias depois de feita" */
export function textoRepetir(r: Repetir | null, inicio?: string): string {
  if (!r) return 'Não repete';
  if (r.tipo === 'dias') return r.cada === 1 ? 'Todo dia' : r.cada === 7 ? 'Toda semana' : `A cada ${r.cada} dias`;
  if (r.tipo === 'depois') return `${r.cada === 1 ? '1 dia' : `${r.cada} dias`} depois de feita`;
  if (r.tipo === 'mes') return r.dia === -1 ? 'Último dia do mês' : `Todo dia ${r.dia}`;
  if (r.tipo === 'ano') {
    if (!inicio) return 'Todo ano';
    const [, m, d] = partes(inicio);
    return `Todo ano, ${d} de ${MESES[m - 1]}`;
  }
  const w = [...new Set(r.dias)].sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b));
  const k = w.join('');
  const base =
    w.length === 7 ? 'Todo dia' : k === '12345' ? 'Dias úteis' : k === '60' ? 'Fim de semana'
    : w.length === 1 ? `${w[0] === 0 || w[0] === 6 ? 'Todo' : 'Toda'} ${NOMES[w[0]]}`
    : (s => s[0].toUpperCase() + s.slice(1))(juntar(w.map(i => CURTOS[i])));
  return r.cada > 1 ? `A cada ${r.cada} semanas: ${base[0].toLowerCase() + base.slice(1)}` : base;
}

/* confere o que veio do Nivo ou de um pacote do Homya; devolve null quando não dá para usar */
export function repetirValido(r: unknown): Repetir | null {
  if (!r || typeof r !== 'object') return null;
  const x = r as Record<string, unknown>;
  const n = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
  if ((x.tipo === 'dias' || x.tipo === 'depois') && n(x.cada, 1, 365)) return { tipo: x.tipo, cada: x.cada as number };
  if (x.tipo === 'semana' && Array.isArray(x.dias) && x.dias.length > 0 && x.dias.every(d => n(d, 0, 6)) && n(x.cada ?? 1, 1, 12))
    return { tipo: 'semana', dias: [...new Set(x.dias as number[])].sort(), cada: (x.cada as number) ?? 1 };
  if (x.tipo === 'mes' && (x.dia === -1 || n(x.dia, 1, 31))) return { tipo: 'mes', dia: x.dia as number };
  if (x.tipo === 'ano') return { tipo: 'ano' };
  return null;
}
