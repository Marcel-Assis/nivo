/* Frente 07 · Hoje junto, sem tela: o que o Nivo manda para o bloco "Do Nivo" do Homya e como o que a pessoa marcou lá volta para cá.
   Formatos do combinado docs/integracao-homya.md v9, seção 10 (portas /nivo/do-nivo, /nivo/feitos-no-homya e /nivo/hoje). */
import type { ItemDoDia } from '../dados/loja';
import type { Area } from '../dados/tipos';
import type { ItemHoje } from '../blocos/tarefas/comum';
import { hojeDa03, type Dados03 } from '../blocos/tarefas/loja03';

export type Onde = 'homya' | 'nivo' | 'dois';
export type ItemDaCasa =
  | { id: string; tipo: 'tarefa'; titulo: string; hora: string | null; atrasada: boolean }
  | { id: string; tipo: 'conta'; titulo: string; mes: string; atrasada: boolean; pode_pagar: boolean };
export type ItemDoNivo = { id: string; titulo: string; area?: string; minutos?: number; tipo: 'passo' | 'habito'; feito: boolean };
export const MAX = 40;

const minutosDe = (i: ItemDoDia) => {
  if (i.tipo !== 'habito') return undefined;
  if (i.medida?.unidade === 'min') return i.medida.alvo;
  if (i.medida?.unidade === 'h') return Math.round(i.medida.alvo * 60);
  const m = i.habito.alvo?.match(/(\d+)\s*(min|h)\b/);
  return m ? Number(m[1]) * (m[2] === 'h' ? 60 : 1) : undefined;
};

/** A lista de hoje do Nivo: os passos e hábitos dos planos e as tarefas da 03 (o que se marca), com o nome da área. Até 40. */
export function listaDoNivo(doDia: ItemDoDia[], de03: ItemHoje[], areas: Area[]): ItemDoNivo[] {
  const nome = (id: string | null | undefined) => areas.find(a => a.id === id)?.nome;
  const dos: ItemDoNivo[] = doDia.map(i => {
    const x: ItemDoNivo = { id: i.chave, titulo: (i.tipo === 'habito' ? i.habito.nome : i.tarefa.nome).slice(0, 120), tipo: i.tipo === 'habito' ? 'habito' : 'passo', feito: i.feito };
    const a = nome(i.plano.area);
    const m = minutosDe(i);
    return { ...x, ...(a ? { area: a } : {}), ...(m ? { minutos: m } : {}) };
  });
  const tarefas: ItemDoNivo[] = de03
    .filter(i => i.marcavel && (i.origem === 'tarefa' || i.origem === 'projeto'))
    .map(i => {
      const a = nome(i.area);
      return { id: i.id.slice(0, 80), titulo: i.titulo.slice(0, 120), tipo: 'passo' as const, feito: i.feito, ...(a ? { area: a } : {}) };
    });
  return [...dos, ...tarefas].filter(i => i.titulo.trim()).slice(0, MAX);
}

type Lojas = {
  doDia: (dia?: string) => ItemDoDia[];
  marcar: (i: ItemDoDia) => void;
};
type Lojas03 = Dados03 & { marcarHoje: (i: ItemHoje, dia: string) => void };

/** O que a pessoa marcou ou desmarcou no Homya: só muda aqui o que está diferente (marcar duas vezes desfaria). */
export function aplicarMudancas(mudancas: { id: string; feito: boolean }[], dia: string, loja: Lojas, f03: Lojas03) {
  if (!mudancas.length) return;
  const doDia = loja.doDia(dia);
  const de03 = hojeDa03(f03, dia);
  for (const m of mudancas) {
    const i = doDia.find(x => x.chave === m.id);
    if (i) {
      if (i.feito !== m.feito) loja.marcar(i);
      continue;
    }
    const j = de03.find(x => x.id === m.id);
    if (j && j.feito !== m.feito) f03.marcarHoje(j, dia);
  }
}
