/* Projetos da frente 03: um objetivo com etapas em ordem (vira um plano simples dentro da área).
   A etapa pode ter prazo e o que conta como "cheguei"; o marco que nasce de um plano do Nivo guarda o plano e a etapa. */
import { entre, novoId, somarDias } from '../../dados/datas';
import type { Etapa as EtapaDoPlano, Plano, Status } from '../../dados/tipos';
import { diaValido, type DoPlano, type ItemHoje } from '../tarefas/comum';

export type Etapa = { id: string; nome: string; cheguei: string | null; prazo: string | null; feita: string | null };
/* virou: o id do objetivo em que o projeto se transformou (Projetos juntaram com os objetivos, 30/12/2026); o projeto fica guardado */
export type Projeto = DoPlano & { id: string; area: string | null; nome: string; etapas: Etapa[]; arquivado: boolean; atualizado: number; virou?: string };

export const novo = (nome: string, etapas: string[] = [], o: Partial<Projeto> = {}): Projeto => ({
  id: novoId(), area: null, nome: nome.trim(), plano: null, etapa: null, arquivado: false, atualizado: Date.now(),
  etapas: etapas.map(n => n.trim()).filter(Boolean).map(nome => ({ id: novoId(), nome, cheguei: null, prazo: null, feita: null })),
  ...o,
});

const mudou = (p: Projeto, m: Partial<Projeto>): Projeto => ({ ...p, ...m, atualizado: Date.now() });

/* a etapa de agora: a primeira que não foi feita (null = tudo pronto) */
export const atual = (p: Projeto) => p.etapas.find(e => !e.feita) ?? null;
export const pronto = (p: Projeto) => p.etapas.length > 0 && p.etapas.every(e => !!e.feita);
export const progresso = (p: Projeto) => ({ feitas: p.etapas.filter(e => e.feita).length, total: p.etapas.length });
export const textoProgresso = (p: Projeto) => {
  const { feitas, total } = progresso(p);
  if (!total) return 'Sem etapas ainda';
  return feitas === total ? 'Pronto' : `Etapa ${feitas + 1} de ${total}`;
};

export const marcarEtapa = (p: Projeto, id: string, dia: string) =>
  mudou(p, { etapas: p.etapas.map(e => (e.id === id ? { ...e, feita: e.feita ? null : dia } : e)) });
export const comEtapa = (p: Projeto, nome: string, depoisDe?: string) => {
  if (!nome.trim()) return p;
  const e: Etapa = { id: novoId(), nome: nome.trim(), cheguei: null, prazo: null, feita: null };
  const i = depoisDe ? p.etapas.findIndex(x => x.id === depoisDe) : -1;
  const etapas = [...p.etapas];
  etapas.splice(i < 0 ? etapas.length : i + 1, 0, e);
  return mudou(p, { etapas });
};
export const semEtapa = (p: Projeto, id: string) => mudou(p, { etapas: p.etapas.filter(e => e.id !== id) });
export const mudarEtapa = (p: Projeto, id: string, m: Partial<Omit<Etapa, 'id'>>) =>
  mudou(p, { etapas: p.etapas.map(e => (e.id === id ? { ...e, ...m, prazo: m.prazo === undefined ? e.prazo : diaValido(m.prazo) ? m.prazo : null } : e)) });
/* mover uma etapa para cima (-1) ou para baixo (1) */
export function moverEtapa(p: Projeto, id: string, para: -1 | 1): Projeto {
  const i = p.etapas.findIndex(e => e.id === id), j = i + para;
  if (i < 0 || j < 0 || j >= p.etapas.length) return p;
  const etapas = [...p.etapas];
  [etapas[i], etapas[j]] = [etapas[j], etapas[i]];
  return mudou(p, { etapas });
}

/* no Hoje só entra a etapa de agora quando o prazo dela é hoje ou já passou (sem amontoar: uma linha por projeto) */
export function noHoje(lista: Projeto[], hoje: string): ItemHoje[] {
  const itens: ItemHoje[] = [];
  for (const p of lista) {
    const e = atual(p);
    if (p.arquivado || !e || !e.prazo || e.prazo > hoje) continue;
    itens.push({ id: 'projeto:' + p.id + ':' + e.id, origem: 'projeto', area: p.area, titulo: e.nome, detalhe: `${p.nome} · ${textoProgresso(p)}`, hora: null, feito: false, marcavel: true });
  }
  return itens;
}

/* Projetos juntam com os objetivos (Marcel, 30/12/2026: "se precisar tirar algo do app me sugira, por exemplo os planos, etapas"):
   um projeto já era um objetivo com etapas e sem hábitos. Cada projeto vira um objetivo com o MESMO id (dois aparelhos que
   convertem ao mesmo tempo gravam o mesmo objetivo, sem duplicar) e as mesmas etapas: o prazo vira o fim da etapa, o "feita" vira
   o "cheguei" (com o dia em que foi feita, para a roda contar no dia certo). A etapa sem prazo ganha 2 semanas. O projeto fica
   guardado com virou = o id do objetivo, e nada se apaga. Arquivado e pronto = terminado; arquivado sem terminar = pausado. */
export const SEMANAS_SEM_PRAZO = 2;
export const precisaVirar = (p: Projeto) => !p.virou;

export function paraObjetivo(p: Projeto, dia: string): Plano {
  const datas = p.etapas.flatMap(e => [e.feita, e.prazo]).filter((d): d is string => !!d && diaValido(d));
  const inicio = [dia, ...datas].sort()[0];
  let cursor = inicio;
  const etapas: EtapaDoPlano[] = p.etapas.map(e => {
    const ini = cursor;
    let fim = (e.feita && diaValido(e.feita) ? e.feita : null) ?? (e.prazo && diaValido(e.prazo) ? e.prazo : null) ?? somarDias(ini, SEMANAS_SEM_PRAZO * 7 - 1);
    if (fim < ini) fim = ini;
    cursor = somarDias(fim, 1);
    return { id: e.id, nome: e.nome, cheguei: e.cheguei ?? '', semanas: Math.max(1, Math.ceil((entre(ini, fim) + 1) / 7)), inicio: ini, fim, chegou: e.feita ?? null };
  });
  const status: Status = pronto(p) ? 'concluido' : p.arquivado ? 'pausado' : 'ativo';
  const fimTudo = etapas.length ? etapas[etapas.length - 1].fim! : somarDias(inicio, 4 * 7 - 1);
  return {
    id: p.id, nome: p.nome || 'Projeto', objetivo: '', semanas: Math.max(1, Math.ceil((entre(inicio, fimTudo) + 1) / 7)), inicio, status,
    habitos: [], tarefas: [], rotina: [], dicas: [], etapas, ...(p.area ? { area: p.area } : {}), atualizado: Date.now(),
  };
}
