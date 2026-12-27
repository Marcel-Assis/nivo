/* Projetos da frente 03: um objetivo com etapas em ordem (vira um plano simples dentro da área).
   A etapa pode ter prazo e o que conta como "cheguei"; o marco que nasce de um plano do Nivo guarda o plano e a etapa. */
import { novoId } from '../../dados/datas';
import { diaValido, type DoPlano, type ItemHoje } from '../tarefas/comum';

export type Etapa = { id: string; nome: string; cheguei: string | null; prazo: string | null; feita: string | null };
export type Projeto = DoPlano & { id: string; area: string | null; nome: string; etapas: Etapa[]; arquivado: boolean; atualizado: number };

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
