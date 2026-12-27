/* O objetivo de dinheiro de um plano (Marcel, 27/12/2026: o Nivo apoia o plano, não vira app de finanças). "Juntar R$ 5 mil até
   junho" é um plano como outro qualquer: etapas (cada uma com quanto ter guardado ao fim dela), hábitos e tarefas, e aqui só
   quanto já foi guardado e o ritmo até o mês escolhido. Valores em centavos. Regras puras, sem tela. O antigo "Guardar para algo"
   do Dinheiro (frente 04) e o "Juntar dinheiro" do Homya viram planos assim (planoDoObjetivo, src/importar/mapear.ts). */
import { reais, ritmo as ritmoDoObjetivo, type Objetivo } from '../blocos/dinheiro/regras';
import type { Etapa, Juntar, Plano } from './tipos';

export { reais };
export const juntado = (j: Juntar) => j.lancamentos.reduce((s, l) => s + l.valor, 0);
/* "R$ 1.200 de R$ 5.000" */
export const quantoDe = (j: Juntar) => `${reais(juntado(j))} de ${reais(j.alvo)}`;

/* o ritmo até o mês escolhido: quanto por mês e se está adiantado, no ritmo ou atrás (a mesma conta do Dinheiro) */
export const ritmo = (p: Pick<Plano, 'inicio'> & { juntar: Juntar }, hoje: string) =>
  ritmoDoObjetivo({ id: '', nome: '', alvo: p.juntar.alvo, prazo: p.juntar.ate, reserva: false, lancamentos: p.juntar.lancamentos, criado: p.inicio, atualizado: 0 }, hoje);

/* guardar (valor positivo) ou tirar (negativo; não tira mais do que tem) */
export function lancar(j: Juntar, dia: string, valor: number): Juntar {
  const v = valor < 0 ? -Math.min(-valor, juntado(j)) : valor;
  return v ? { ...j, lancamentos: [...j.lancamentos, { dia, valor: Math.round(v) }] } : j;
}

/* a etapa já tem o que devia ter guardado (para o "Você já juntou o desta etapa" ao lado do "Cheguei nesta etapa") */
export const etapaJuntada = (j: Juntar | undefined, e: Pick<Etapa, 'juntado'>) => !!j && !!e.juntado && juntado(j) >= e.juntado;

/* o que veio de fora (a IA em reais, a pessoa, o Homya): alvo positivo, mês AAAA-MM, lançamentos com dia */
export function limparJuntar(alvo: unknown, ate: unknown, lancamentos: unknown = []): Juntar | undefined {
  const a = Math.round(Number(alvo));
  if (!(a > 0 && a < 1e12)) return undefined;
  const mes = typeof ate === 'string' && /^\d{4}-(0[1-9]|1[0-2])/.test(ate) ? ate.slice(0, 7) : null;
  const ls = (Array.isArray(lancamentos) ? lancamentos : [])
    .filter((l): l is { dia: string; valor: number } => !!l && /^\d{4}-\d\d-\d\d$/.test(String(l.dia)) && Number.isFinite(Number(l.valor)) && Number(l.valor) !== 0)
    .map(l => ({ dia: l.dia, valor: Math.round(Number(l.valor)) }));
  return { alvo: a, ate: mes, lancamentos: ls };
}

/* o "Guardar para algo" do Dinheiro antigo vira um plano de juntar (id próprio: virar de novo não duplica) */
export const planoDoObjetivoId = (id: string) => `juntar-${id}`.slice(0, 40);
export function planoDoObjetivo(o: Objetivo, area: string | undefined, agora: number): Plano {
  const j = limparJuntar(o.alvo, o.prazo, o.lancamentos) ?? { alvo: Math.max(1, o.alvo), ate: null, lancamentos: [] };
  return {
    id: planoDoObjetivoId(o.id), nome: o.nome || 'Juntar dinheiro', objetivo: `Juntar ${reais(j.alvo)}${j.ate ? ` até ${j.ate.slice(5)}/${j.ate.slice(0, 4)}` : ''}.`,
    semanas: semanasAte(o.criado, j.ate), inicio: o.criado, status: 'ativo', habitos: [], tarefas: [], rotina: [], dicas: [], area, juntar: j, atualizado: agora,
  };
}
/* as semanas do plano: até o fim do mês escolhido; sem mês, um ano */
export function semanasAte(inicio: string, ate: string | null) {
  if (!ate) return 52;
  const fim = Date.parse(`${ate}-28T12:00:00Z`) + 4 * 864e5;
  const dias = (fim - Date.parse(`${inicio}T12:00:00Z`)) / 864e5;
  return Math.max(1, Math.min(104, Math.ceil(dias / 7)));
}
