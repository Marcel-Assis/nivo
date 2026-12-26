/* Os blocos da frente 03 numa área (entram no fim de BLOCOS, em src/blocos/registro.ts): Tarefas, Listas e Anotações.
   Cada linha diz o nome e o estado em cinza ("amanhã", "4 itens", "ontem"), como na prancha m5 do Caderno. */
import type { Href } from 'expo-router';
import { entre, hoje } from '../../dados/datas';
import type { Bloco, ContextoBloco } from '../registro';
import * as L from '../listas/regras';
import * as N from '../notas/regras';
import * as T from './regras';
import type { Dados03 } from './loja03';

export type { Dados03 };

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/* quando a anotação mudou: "hoje", "ontem", "12 dez" */
function mudouEm(ms: number, dia: string) {
  const d = new Date(ms);
  const n = entre(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, dia);
  return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : `${d.getDate()} ${MESES[d.getMonth()]}`;
}
const daArea = <X extends { area: string | null }>(l: X[] | undefined, c: ContextoBloco) => (l ?? []).filter(x => x.area === c.area.id);
const novo = (pathname: '/tarefa/[id]' | '/lista/[id]' | '/nota/[id]') => (c: ContextoBloco): Href => ({ pathname, params: { id: 'nova', area: c.area.id } });

export const blocos03: Bloco[] = [
  {
    id: 'tarefas',
    nome: 'Tarefas',
    criar: 'Nova tarefa',
    linhas: c => {
      const dia = hoje();
      return daArea(c.f03?.tarefas, c)
        .map(t => T.emDia(t, dia))
        .filter(t => !t.feita)
        .sort((a, b) => (a.dia ?? '9999').localeCompare(b.dia ?? '9999') || a.nome.localeCompare(b.nome, 'pt-BR'))
        .map(t => ({ id: t.id, nome: t.nome, estado: T.quando(t, dia) ?? 'sem data', href: { pathname: '/tarefa/[id]', params: { id: t.id } } as Href, destaque: t.dia === dia }));
    },
    novo: novo('/tarefa/[id]'),
  },
  {
    id: 'listas',
    nome: 'Listas',
    criar: 'Nova lista',
    linhas: c => {
      const dia = hoje();
      return daArea(c.f03?.listas, c)
        .filter(l => !l.arquivada)
        .map(l => ({ id: l.id, nome: l.nome, estado: L.resumo(l, dia), href: { pathname: '/lista/[id]', params: { id: l.id } } as Href }));
    },
    novo: novo('/lista/[id]'),
  },
  {
    id: 'notas',
    nome: 'Anotações',
    criar: 'Nova anotação',
    linhas: c => {
      const dia = hoje();
      return N.ordenar(daArea(c.f03?.notas, c)).map(n => ({
        id: n.id, nome: N.nome(n), estado: n.fixada ? 'fixada' : mudouEm(n.atualizado, dia), href: { pathname: '/nota/[id]', params: { id: n.id } } as Href,
      }));
    },
    novo: novo('/nota/[id]'),
  },
];
