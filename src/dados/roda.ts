/* A Roda da Vida (Marcel, 30/12/2026: o Nivo centrado na roda; "cada plano fazer subir cada nível dessas áreas"; "que fique
   facilmente entendível visualmente"). As fatias são as próprias áreas da pessoa: nada de um segundo tipo de área.
   UM número por área, de 0 a 10 ("Saúde está em 7"):
   - começa na nota que a pessoa deu ("como está hoje?", a roda clássica; sem nota, começa em 0);
   - os passos dos planos da área somam a partir da nota: cada 30 pontos = +1. Ponto: hábito marcado num dia ou tarefa feita = 1,
     etapa em que a pessoa disse "cheguei" = 5, plano terminado = 10. Um plano com 2 hábitos por dia soma perto de +2 por mês;
   - no máximo 3 pontos por objetivo por dia (Marcel, 30/12/2026: "o sistema mapear errado as pontuações"): dez hábitos fáceis
     não valem mais que três; etapa e plano terminado ficam fora do teto;
   - parar não faz descer (um dia parado não tira nada, sem culpa). Corrigir corrige: desmarcar, apagar um objetivo ou mudar ele
     de área recalcula, porque o número é sempre a conta do que está marcado hoje. A proposta que a pessoa não começou não conta;
   - a pessoa manda na base: quando dá a nota de novo (uma vez por mês, se quiser), a nota nova vira a base e os pontos voltam a
     somar dali. Fazer muito numa área sem a vida melhorar ali se corrige assim.
   Na roda, a parte cheia da fatia é a nota e a parte clara em cima é o que os planos somaram. Conta tudo no aparelho, sem tabela
   nova: os feitos já sobem para o banco. */
import { etapasDe } from './etapas';
import { entre, somarDias } from './datas';
import type { Area, Plano } from './tipos';

export const PONTOS_POR_UM = 30;
export const TETO_DIA = 3; // pontos por objetivo por dia
export const MAX = 10;

export type NaRoda = {
  area: Area;
  nota: number | null; // a última nota que a pessoa deu (null = nunca deu)
  base: number; // a nota, ou 0
  somou: number; // o que os planos somaram desde a nota (na escala da roda, com fração)
  valor: number; // base + somou, até 10
  subiu: boolean; // passou para o número inteiro seguinte nos últimos 7 dias
};

export const notaDe = (a: Area) => a.notas?.[a.notas.length - 1] ?? null;

const planoDe = (chave: string) => (chave.startsWith('h:') ? chave.split(':')[2] : chave.startsWith('t:') ? chave.split(':')[1] : null);
const diaDaChave = (chave: string, quando: number) => (chave.startsWith('h:') ? chave.split(':')[1] : new Date(quando).toISOString().slice(0, 10));

export type Ponto = { plano: string; dia: string; n: number };

/* os pontos de cada área, com o objetivo e o dia de onde vieram (é o que a área mostra em "De onde veio") */
export function pontosPorArea(planos: Plano[], feitos: Record<string, number>) {
  const valem = new Map(planos.filter(p => p.status !== 'proposta').map(p => [p.id, p]));
  const porDia = new Map<string, number>(); // objetivo|dia → passos
  for (const [chave, quando] of Object.entries(feitos)) {
    const p = planoDe(chave);
    if (!p || !valem.has(p)) continue;
    const k = `${p}|${diaDaChave(chave, quando)}`;
    porDia.set(k, (porDia.get(k) ?? 0) + 1);
  }
  const por = new Map<string, Ponto[]>();
  const pôr = (p: Plano, n: number, dia: string) => {
    if (p.area) por.set(p.area, [...(por.get(p.area) ?? []), { plano: p.id, dia, n }]);
  };
  for (const [k, n] of porDia) {
    const [plano, dia] = k.split('|');
    pôr(valem.get(plano)!, Math.min(TETO_DIA, n), dia);
  }
  for (const p of valem.values()) {
    for (const e of etapasDe(p)) if (e.chegou) pôr(p, 5, e.chegou);
    /* o dia em que terminou: com "cheguei" em todas as etapas, o último deles (o projeto que virou objetivo já terminado não soma hoje) */
    const es = etapasDe(p);
    const ultima = es.length && es.every(e => e.chegou) ? es.map(e => e.chegou!).sort().pop() : undefined;
    if (p.status === 'concluido') pôr(p, 10, ultima ?? new Date(p.atualizado).toISOString().slice(0, 10));
  }
  return por;
}

/* de onde veio o que os objetivos somaram numa área desde a nota: um total por objetivo, do maior para o menor */
export function deOndeVeio(area: Area, planos: Plano[], feitos: Record<string, number>) {
  const n = notaDe(area);
  const soma = new Map<string, number>();
  for (const x of pontosPorArea(planos, feitos).get(area.id) ?? []) if (!n || x.dia > n.dia) soma.set(x.plano, (soma.get(x.plano) ?? 0) + x.n);
  return [...soma].map(([plano, pontos]) => ({ plano: planos.find(p => p.id === plano)!, pontos, somou: pontos / PONTOS_POR_UM })).sort((a, b) => b.pontos - a.pontos);
}

export function roda(areas: Area[], planos: Plano[], feitos: Record<string, number>, dia: string): NaRoda[] {
  const por = pontosPorArea(planos, feitos);
  const semana = somarDias(dia, -6);
  return areas.map(area => {
    const n = notaDe(area);
    const base = n?.nota ?? 0;
    /* conta a partir do dia seguinte à nota: o que a pessoa já tinha feito até ali está na nota que ela deu */
    const depois = (por.get(area.id) ?? []).filter(x => !n || x.dia > n.dia);
    const pts = depois.reduce((s, x) => s + x.n, 0);
    const ptsAntes = depois.filter(x => x.dia < semana).reduce((s, x) => s + x.n, 0);
    const valor = Math.min(MAX, base + pts / PONTOS_POR_UM);
    const antes = Math.min(MAX, base + ptsAntes / PONTOS_POR_UM);
    return { area, nota: n?.nota ?? null, base, somou: valor - base, valor, subiu: Math.floor(valor) > Math.floor(antes) };
  });
}

/* o número que a pessoa lê: inteiro ("7") */
export const numero = (x: NaRoda) => Math.floor(x.valor);
/* quantos passos (pontos) faltam para o próximo número */
export const faltam = (x: NaRoda) => (x.valor >= MAX ? 0 : Math.ceil((Math.floor(x.valor) + 1 - x.valor) * PONTOS_POR_UM));

/* há quantos dias foi a última nota de qualquer área (null = nunca deu nota) */
export function diasDaNota(areas: Area[], dia: string) {
  const ultimas = areas.map(a => notaDe(a)?.dia).filter((d): d is string => !!d);
  if (!ultimas.length) return null;
  return entre(ultimas.sort().pop()!, dia);
}
/* a nota volta a ser oferecida depois de 30 dias (uma vez por mês, sem cobrar) */
export const NOTA_DIAS = 30;
