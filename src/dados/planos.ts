/* Todos os planos num lugar só (Marcel, 27/12/2026; /planos): andando, pausados e terminados, cada um com a área e o estado.
   E a frase da confirmação de apagar um plano: o que some (o plano, os hábitos, as tarefas e o que foi marcado neles) e o que
   fica (listas, anotações e compromissos que ele criou, a conversa dele e o que o Nivo sabe de você). */
import { entre } from './datas';
import type { Plano } from './tipos';

export const GRUPOS = [
  { status: 'ativo', titulo: 'Andando' },
  { status: 'pausado', titulo: 'Pausados' },
  { status: 'concluido', titulo: 'Terminados' },
] as const;

/* os planos de cada grupo; o mais novo primeiro. O escondido dos avulsos e as propostas (que moram na conversa) ficam fora */
export function porGrupo(planos: Plano[], escondido: string) {
  const vale = planos.filter(p => p.id !== escondido && p.status !== 'proposta');
  return GRUPOS.map(g => ({ ...g, planos: vale.filter(p => p.status === g.status).sort((a, b) => b.inicio.localeCompare(a.inicio) || a.nome.localeCompare(b.nome)) })).filter(g => g.planos.length);
}

/* o estado na linha: "semana 2 de 8" no que anda; nos outros, a área */
export function estadoNaLista(p: Plano, dia: string, area?: string) {
  if (p.status === 'ativo') return `semana ${Math.max(1, Math.min(p.semanas, Math.floor(entre(p.inicio, dia) / 7) + 1))} de ${p.semanas}`;
  return area ?? 'sem área';
}

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

/* marcados = quantos feitos e registros o plano tem */
export function textoApagarPlano(p: Plano, marcados: number) {
  const some = ['o objetivo', p.habitos.length ? n(p.habitos.length, 'hábito', 'hábitos') : null, p.tarefas.length ? n(p.tarefas.length, 'tarefa', 'tarefas') : null, marcados ? `${marcados === 1 ? 'a marcação' : `as ${marcados} marcações`} que você fez nele` : null].filter(Boolean) as string[];
  const lista = some.length > 1 ? `${some.slice(0, -1).join(', ')} e ${some.at(-1)}` : some[0];
  const criou = p.listas?.length || p.anotacoes?.length || p.compromissos?.length ? 'as listas, anotações e compromissos que ele criou, ' : '';
  return `Somem ${lista}${marcados ? ', que saem da sua constância' : ''}. Ficam ${criou}a conversa dele e o que o Nivo sabe de você. Para guardar o que você fez, toque em Terminar.`;
}
