/* Constância: os dias em que a pessoa fez algum passo, sem sequência que zera (Marcel, 22/12/2026: nada de culpa nem de dias perfeitos),
   e o placar de um plano (previstos e feitos num intervalo). Saiu da antiga aba Evolução, que agora mora em Você. */
import { diaDaSemana, diaDe, entre, somarDias } from './datas';
import { fimDoPlano, valeNoDia } from './etapas';
import { chaveHabito, chaveTarefa } from './loja';
import type { Plano } from './tipos';

export const diasComFeito = (feitos: Record<string, number>) => new Set(Object.values(feitos).map(t => diaDe(new Date(t))));

/* as últimas N semanas, de domingo a sábado, terminando na semana de hoje */
export function semanas(dia: string, n: number) {
  const inicio = somarDias(dia, -diaDaSemana(dia) - (n - 1) * 7);
  return Array.from({ length: n }, (_, s) => Array.from({ length: 7 }, (_, d) => somarDias(inicio, s * 7 + d)));
}

/* previstos e feitos de um plano entre dois dias (inclusive), contando só os dias em que o plano valia */
export function placar(p: Plano, de: string, ate: string, feitos: Record<string, number>) {
  let previstos = 0;
  let feitosN = 0;
  for (let dia = de; dia <= ate; dia = somarDias(dia, 1)) {
    if (dia < p.inicio || dia > fimDoPlano(p)) continue;
    for (const h of p.habitos) {
      if (!h.dias.includes(diaDaSemana(dia)) || !valeNoDia(p, h.etapa, dia)) continue;
      previstos++;
      if (chaveHabito(dia, p.id, h.id) in feitos) feitosN++;
    }
    for (const t of p.tarefas) {
      if (somarDias(p.inicio, t.dia) !== dia) continue;
      previstos++;
      if (chaveTarefa(p.id, t.id) in feitos) feitosN++;
    }
  }
  return { previstos, feitos: feitosN };
}

/* em que semana o plano está (1 a semanas) e o dia em que ele chega */
export const semanaDoPlano = (p: Plano, dia: string) => Math.min(p.semanas, Math.max(1, Math.floor(entre(p.inicio, dia) / 7) + 1));
export const chegada = (p: Plano) => somarDias(p.inicio, p.semanas * 7 - 1);
