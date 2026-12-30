/* As etapas de um plano (frente 05, Marcel 27/12/2026: plano em etapas completo). Cada etapa tem começo e fim (calculados pelas
   semanas quando o plano começa, e a pessoa muda em Editar), o "cheguei" e o dia em que a pessoa chegou. Hábitos e tarefas podem ser
   de uma etapa (Habito.etapa, Tarefa.etapa): o hábito de uma etapa vale do começo ao fim dela, ou até o dia em que a pessoa chegou
   (e chegar antes adianta as próximas). Sem etapa, vale o plano inteiro, como antes. Regras puras, sem tela. */
import { entre, somarDias } from './datas';
import type { Etapa, Plano } from './tipos';

export type EtapaComDatas = Etapa & { id: string; inicio: string; fim: string; chegou: string | null };

/* as etapas com id e datas: o que falta (planos de antes) é calculado em sequência a partir do começo do plano */
export function etapasDe(p: Pick<Plano, 'inicio' | 'etapas'>): EtapaComDatas[] {
  let dia = p.inicio;
  return (p.etapas ?? []).map((e, i) => {
    const inicio = e.inicio ?? dia;
    const fim = e.fim && e.fim >= inicio ? e.fim : somarDias(inicio, Math.max(1, e.semanas) * 7 - 1);
    dia = somarDias(fim, 1);
    return { ...e, id: e.id ?? `e${i + 1}`, inicio, fim, chegou: e.chegou ?? null };
  });
}

/* a etapa de agora: a primeira em que a pessoa ainda não chegou e que não acabou; passou de todas, a última sem "cheguei"
   (null = chegou em todas, ou o plano não tem etapas) */
export function etapaAtual(p: Pick<Plano, 'inicio' | 'etapas'>, dia: string) {
  const abertas = etapasDe(p).filter(e => !e.chegou);
  return abertas.find(e => e.fim >= dia) ?? abertas[abertas.length - 1] ?? null;
}

/* o último dia do plano: o fim da última etapa, ou as semanas contadas do começo */
export function fimDoPlano(p: Pick<Plano, 'inicio' | 'etapas' | 'semanas'>) {
  const es = etapasDe(p);
  return es.length ? es[es.length - 1].fim : somarDias(p.inicio, p.semanas * 7 - 1);
}

/* o hábito (ou a tarefa) desta etapa vale neste dia? Sem etapa, ou com uma etapa que não existe mais, vale sempre */
export function valeNoDia(p: Pick<Plano, 'inicio' | 'etapas'>, etapa: string | undefined, dia: string) {
  if (!etapa) return true;
  const e = etapasDe(p).find(x => x.id === etapa);
  if (!e) return true;
  return dia >= e.inicio && dia <= (e.chegou ?? e.fim);
}

/* datas e semanas das etapas no começo do plano (o plano começa hoje: a primeira etapa também) */
export function datasNoComeco(p: Plano, inicio: string): Plano {
  if (!p.etapas?.length) return p;
  const etapas = etapasDe({ inicio, etapas: p.etapas.map(({ inicio: _i, fim: _f, ...e }) => e) });
  return { ...p, etapas, semanas: semanasDe(inicio, etapas) };
}

/* cheguei: a etapa termina hoje e as próximas andam juntas, para a seguinte começar amanhã (chegou antes adianta, depois atrasa) */
export function chegar(p: Plano, id: string, dia: string): Plano {
  const es = etapasDe(p);
  const i = es.findIndex(e => e.id === id);
  if (i < 0) return p;
  const prox = es[i + 1];
  const anda = prox ? entre(prox.inicio, somarDias(dia, 1)) : 0;
  const andam = new Set(es.filter((e, j) => j > i && !e.chegou).map(e => e.id));
  const etapas = es.map((e, j) => (j === i ? { ...e, chegou: dia } : andam.has(e.id) ? { ...e, inicio: somarDias(e.inicio, anda), fim: somarDias(e.fim, anda) } : e));
  /* as tarefas das etapas que andaram andam junto */
  const tarefas = p.tarefas.map(t => (t.etapa && andam.has(t.etapa) ? { ...t, dia: Math.max(0, t.dia + anda) } : t));
  return { ...p, etapas, tarefas, semanas: semanasDe(p.inicio, etapas) };
}

/* desfaz o "cheguei" de uma etapa (as datas das próximas ficam como estão; a pessoa muda em Editar) */
export const desfazerChegada = (p: Plano, id: string): Plano => ({ ...p, etapas: etapasDe(p).map(e => (e.id === id ? { ...e, chegou: null } : e)) });

/* empurra as etapas que ainda não acabaram (o "Continuar de onde parei" do "Você ficou N dias fora") */
export function empurrarEtapas(p: Plano, dias: number): Plano {
  if (!p.etapas?.length || dias <= 0) return p;
  const etapas = etapasDe(p).map(e => (e.chegou ? e : { ...e, inicio: somarDias(e.inicio, dias), fim: somarDias(e.fim, dias) }));
  return { ...p, etapas };
}

/* as semanas do plano, do começo ao fim da última etapa (para o resto do app, que conta por semanas) */
export const semanasDe = (inicio: string, etapas: { fim: string }[]) =>
  etapas.length ? Math.max(1, Math.ceil((entre(inicio, etapas[etapas.length - 1].fim) + 1) / 7)) : 1;

/* o que se pede ao Nivo para montar a próxima etapa (vai na conversa da área, refazendo o plano que já existe) */
export function pedidoProximaEtapa(p: Plano, e: EtapaComDatas, n: number) {
  return `Cheguei na etapa ${n - 1} do objetivo "${p.nome}". Monte os hábitos e as tarefas da etapa ${n}, "${e.nome}" (até ${e.fim.split('-').reverse().slice(0, 2).join('/')}), para eu chegar em: ${e.cheguei}. Mantenha as etapas como estão.`;
}
