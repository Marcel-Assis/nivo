/* Remédios da frente 03: horários do dia, prazo (até quando) e parar o tratamento.
   Dado de saúde é sensível: nada daqui vai para o Nivo sem a pessoa saber (aceite da frente 09). */
import { novoId, somarDias } from '../../dados/datas';
import { horaCurta, horaValida, minutos, type ItemHoje } from '../tarefas/comum';

export type Remedio = {
  id: string;
  area: string | null;
  nome: string;
  dose: string | null; // "1 comprimido", "10 gotas"
  horarios: string[]; // HH:MM, em ordem
  dias: number[] | null; // dias da semana (0 = domingo); null = todo dia
  inicio: string;
  ate: string | null; // último dia do tratamento; null = uso contínuo
  parado: string | null; // dia em que a pessoa parou (some do Hoje a partir dele)
  tomadas: Record<string, string[]>; // dia -> horários tomados (guarda os últimos 60 dias)
  atualizado: number;
};

export const novo = (nome: string, horarios: string[], inicio: string, o: Partial<Remedio> = {}): Remedio => ({
  id: novoId(), area: null, nome: nome.trim(), dose: null, dias: null, inicio, ate: null, parado: null, tomadas: {}, atualizado: Date.now(),
  ...o, horarios: [...new Set(horarios.filter(horaValida))].sort((a, b) => minutos(a) - minutos(b)),
});

const mudou = (r: Remedio, m: Partial<Remedio>): Remedio => ({ ...r, ...m, atualizado: Date.now() });

/* "por 7 dias" a partir do início: o último dia */
export const ateDepoisDe = (inicio: string, dias: number) => somarDias(inicio, Math.max(1, Math.round(dias)) - 1);

export function ativoEm(r: Remedio, dia: string): boolean {
  if (dia < r.inicio || (r.ate && dia > r.ate) || (r.parado && dia >= r.parado)) return false;
  return !r.dias || r.dias.includes(new Date(dia + 'T12:00:00').getDay());
}

export const doses = (r: Remedio, dia: string) =>
  ativoEm(r, dia) ? r.horarios.map(h => ({ hora: h, tomada: (r.tomadas[dia] ?? []).includes(h) })) : [];

/* marcar ou desmarcar a dose deste horário */
export function tomar(r: Remedio, dia: string, h: string): Remedio {
  const ja = r.tomadas[dia] ?? [];
  const nova = ja.includes(h) ? ja.filter(x => x !== h) : [...ja, h];
  const tomadas: Record<string, string[]> = {};
  for (const d of Object.keys({ ...r.tomadas, [dia]: nova }).sort().slice(-60)) {
    const v = d === dia ? nova : r.tomadas[d];
    if (v.length) tomadas[d] = v;
  }
  return mudou(r, { tomadas });
}

/* parar o tratamento a partir de hoje (sem apagar o que já foi tomado; volta pelo Desfazer ou por retomar) */
export const parar = (r: Remedio, hoje: string) => mudou(r, { parado: hoje });
export const retomar = (r: Remedio) => mudou(r, { parado: null });
export const terminou = (r: Remedio, hoje: string) => !!r.parado && r.parado <= hoje || (!!r.ate && r.ate < hoje);

/* "Até 12 mar", "Uso contínuo", "Último dia hoje" */
export function textoPrazo(r: Remedio, hoje: string): string {
  if (r.parado) return 'Parado';
  if (!r.ate) return 'Uso contínuo';
  if (r.ate === hoje) return 'Último dia hoje';
  if (r.ate < hoje) return 'Terminou';
  const [, m, d] = r.ate.split('-').map(Number);
  return `Até ${d} ${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][m - 1]}`;
}

/* no Hoje: uma linha por dose, na hora dela */
export const noHoje = (lista: Remedio[], hoje: string): ItemHoje[] =>
  lista.flatMap(r => doses(r, hoje).map(d => ({
    id: `remedio:${r.id}:${d.hora}`, origem: 'remedio' as const, area: r.area, titulo: r.nome,
    detalhe: [horaCurta(d.hora), r.dose].filter(Boolean).join(' · '), hora: d.hora, feito: d.tomada, marcavel: true,
  })));
