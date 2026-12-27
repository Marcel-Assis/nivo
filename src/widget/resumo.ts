/* Regras do widget do Hoje, sem tela (testadas em testes/widget/resumo.test.mjs). A frase segue a do Hoje: "Faltam 4 passos",
   "Tudo feito.", "Dia livre". Dado de saúde não vai para o widget: o remédio aparece só como "Remédio" e a hora. */
import type { DiaWidget, PassoWidget } from './tipos';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const MAX_PASSOS = 4;

/* um item do dia, já juntado das lojas: o nome, a cor da área, se está feito, se conta na frase e se é de saúde */
export type ItemWidget = { nome: string; cor: string | null; feito: boolean; conta: boolean; saude?: boolean; hora?: string | null };

export function rotuloDoDia(dia: string) {
  const [a, m, d] = dia.split('-').map(Number);
  return `${DIAS[new Date(a, m - 1, d).getDay()]}, ${d}`;
}

export function montarDia(dia: string, itens: ItemWidget[]): DiaWidget {
  const contam = itens.filter(i => i.conta);
  const faltam = contam.filter(i => !i.feito);
  const passos: PassoWidget[] = faltam.slice(0, MAX_PASSOS).map(i => ({
    n: i.saude ? (i.hora ? `Remédio das ${i.hora}` : 'Remédio') : i.nome,
    c: i.cor,
  }));
  const feitos = contam.length - faltam.length;
  return { dia, rotulo: rotuloDoDia(dia), feitos, total: contam.length, frase: fraseDoDia({ feitos, total: contam.length }), passos, mais: Math.max(0, faltam.length - passos.length) };
}

/* a frase grande do widget: a primeira parte em texto normal, a segunda com o marca-texto (vazia quando não há) */
export function fraseDoDia(d: Pick<DiaWidget, 'feitos' | 'total'>): [string, string] {
  const falta = d.total - d.feitos;
  if (!d.total) return ['Dia livre', 'nos seus planos.'];
  if (!falta) return ['Tudo feito.', 'O dia está em dia.'];
  return [falta === 1 ? 'Falta' : 'Faltam', falta === 1 ? '1\u00a0passo' : `${falta}\u00a0passos`];
}
