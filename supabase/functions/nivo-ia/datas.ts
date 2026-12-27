// Datas do Nivo, no código (a IA nunca calcula data): o dia de hoje em São Paulo e a data de chegada de um plano.
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/* AAAA-MM-DD e o dia da semana em São Paulo */
export function hojeSP(agora = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(agora)
      .map(x => [x.type, x.value]),
  );
  const dia = `${p.year}-${p.month}-${p.day}`;
  return { dia, semana: DIAS[new Date(`${dia}T12:00:00Z`).getUTCDay()] };
}

export function somarDias(dia: string, n: number) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/* semanas do plano: a soma das etapas quando há etapas, senão as semanas do plano; entre 1 e 104 */
export function semanasDoPlano(p: { semanas?: unknown; etapas?: { semanas?: unknown }[] }) {
  const soma = (p.etapas ?? []).reduce((t, e) => t + (Number.isFinite(Number(e.semanas)) ? Math.max(1, Math.round(Number(e.semanas))) : 0), 0);
  const base = soma || Math.round(Number(p.semanas) || 0);
  return Math.min(Math.max(base, 1), 104);
}

/* a data de chegada se começar no dia dado (o app recalcula a partir do dia em que a pessoa aceitar) */
export const chegada = (inicio: string, semanas: number) => somarDias(inicio, semanas * 7 - 1);
