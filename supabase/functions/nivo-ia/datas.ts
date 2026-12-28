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

/* o começo de um contador ("parei de fumar em 10 de março", "faz 20 dias"), no código: a IA diz o dia e o mês (e o ano, se a pessoa disse)
   ou há quantos dias; sem o ano, vale o último que já passou. Devolve AAAA-MM-DD até hoje, ou null se não deu para ler ou é depois de hoje. */
export function desdeQuando(hoje: string, v: unknown): string | null {
  if (!v || typeof v !== 'object') return null;
  const x = v as Record<string, unknown>;
  const int = (n: unknown, min: number, max: number) => (Number.isInteger(n) && (n as number) >= min && (n as number) <= max ? (n as number) : null);
  const atras = int(x.dias_atras, 0, 36500);
  if (atras !== null) return somarDias(hoje, -atras);
  const dia = int(x.dia, 1, 31), mes = int(x.mes, 1, 12);
  if (dia === null || mes === null) return null;
  if (x.ano !== null && x.ano !== undefined && int(x.ano, 1900, Number(hoje.slice(0, 4))) === null) return null; // ano depois de hoje ou que não dá para ler
  const ano = int(x.ano, 1900, Number(hoje.slice(0, 4)));
  const fmt = (a: number) => `${a}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  const real = (a: number) => new Date(Date.UTC(a, mes - 1, dia)).getUTCDate() === dia;
  if (!real(2024)) return null; // 31/04 não existe em ano nenhum
  if (ano !== null) return real(ano) && fmt(ano) <= hoje ? fmt(ano) : null;
  let a = Number(hoje.slice(0, 4));
  if (fmt(a) > hoje) a -= 1;
  while (!real(a)) a -= 1; // 29/02 sem ano: o último ano bissexto que passou
  return fmt(a);
}

/* na montagem do plano (ferramenta strict, que aceita no máximo 16 campos com união) o começo vem em texto: "" = do começo do plano,
   "10/03", "10/03/2025" ou "20d" (20 dias atrás) */
export function desdeDoTexto(hoje: string, v: unknown): string | null {
  const s = typeof v === 'string' ? v.trim() : '';
  const atras = s.match(/^(\d{1,5})\s*d$/i);
  if (atras) return desdeQuando(hoje, { dias_atras: Number(atras[1]) });
  const m = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/);
  return m ? desdeQuando(hoje, { dia: Number(m[1]), mes: Number(m[2]), ano: m[3] ? Number(m[3]) : null }) : null;
}

/* o esquema do começo no criar por frase (sem strict) */
export const ESQUEMA_DESDE = {
  type: ['object', 'null'],
  description:
    'Só no hábito de jeito parar (contador de dias): desde quando conta, se a pessoa disse uma data ou há quanto tempo. Dia e mês (e o ano, só se ela disse), ou dias_atras ("faz 20 dias" = 20). Nunca calcule a data. null = a partir de hoje.',
  additionalProperties: false,
  required: ['dia', 'mes', 'ano', 'dias_atras'],
  properties: {
    dia: { type: ['integer', 'null'] },
    mes: { type: ['integer', 'null'] },
    ano: { type: ['integer', 'null'] },
    dias_atras: { type: ['integer', 'null'] },
  },
} as const;
