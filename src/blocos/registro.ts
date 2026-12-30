/* O registro de blocos (frente 01). Uma área por dentro é um resumo em blocos (Planos, Hábitos…); cada bloco entra aqui com uma
   linha e diz o que mostra na área. O Hoje lê os itens do dia pela loja (doDia), agrupados por área.
   As frentes 02 a 04 só ACRESCENTAM blocos no fim da lista BLOCOS (arquivo comum: só linhas novas, nunca reescrita).
   Bloco sem nada naquela área não aparece (Caderno: bloco que a pessoa não usa não aparece), menos o Planos, que é o começo de tudo. */
import type { Href } from 'expo-router';
import { diasPorExtenso } from '../dados/datas';
import { visivel } from '../dados/loja';
import { medidaDe, valor } from '../dados/medidas';
import type { Area, Plano } from '../dados/tipos';
import { semanaDoPlano } from '../dados/constancia';
import { hoje } from '../dados/datas';
import { blocos03, type Dados03 } from './tarefas/blocos03';
import { blocos04, type Dados04 } from './dinheiro/blocos04';
import { DINHEIRO_COMPLETO } from './dinheiro/ligado';
import { quantoDe } from '../dados/juntar';

export type LinhaBloco = { id: string; nome: string; estado?: string; href?: Href; destaque?: boolean };
/* o que um bloco recebe para montar as linhas da área (os dados da loja que importam) */
export type ContextoBloco = { area: Area; planos: Plano[];
  /* frente 03: tarefas, anotações e listas (src/blocos/tarefas/loja03.tsx) */
  f03?: Dados03;
  /* frente 04: o dinheiro (src/blocos/dinheiro/loja04.tsx) */
  f04?: Dados04;
};
export type Bloco = {
  id: string;
  nome: string;
  /* as linhas do bloco nesta área */
  linhas: (c: ContextoBloco) => LinhaBloco[];
  /* o + do bloco: para onde vai (criar ali) */
  novo?: (c: ContextoBloco) => Href;
  /* mostra o bloco mesmo vazio (o Planos, para a pessoa saber por onde começar) */
  sempre?: boolean;
  /* sem nada na área o bloco não aparece; com criar, a área mostra "+ criar" no fim para começar ("Nova tarefa") */
  criar?: string;
};

const planosDa = (c: ContextoBloco) => c.planos.filter(p => visivel(p) && p.area === c.area.id && p.status !== 'proposta');

const ESTADO: Record<string, string> = { pausado: 'pausado', concluido: 'terminado' };

export const BLOCOS: Bloco[] = [
  {
    id: 'planos',
    nome: 'Objetivos',
    sempre: true,
    linhas: c =>
      planosDa(c).map(p => ({
        id: p.id,
        nome: p.nome,
        estado: ESTADO[p.status] ?? (p.juntar ? quantoDe(p.juntar) : `semana ${semanaDoPlano(p, hoje())} de ${p.semanas}`),
        href: `/plano/${p.id}`,
      })),
    /* o + monta o plano à mão (o grátis); o Nivo fica na linha do alto da área e no fim da tela de montar */
    novo: c => ({ pathname: '/plano/editar', params: { area: c.area.id } }),
  },
  {
    id: 'habitos',
    nome: 'Hábitos',
    linhas: c =>
      planosDa(c)
        .filter(p => p.status === 'ativo')
        .flatMap(p =>
          p.habitos.map(h => {
            const m = medidaDe(h);
            return {
              id: `${p.id}:${h.id}`,
              nome: h.nome,
              estado: m ? `${valor(m.alvo, m.unidade)} por dia` : diasPorExtenso(h.dias),
              href: { pathname: '/habito/[plano]/[id]', params: { plano: p.id, id: h.id } } as Href,
            };
          }),
        ),
    /* o + põe o hábito num plano (curadoria, 27/12/2026: todo bloco cria do mesmo jeito): com um plano ativo, abre o Editar dele;
       com mais de um ou nenhum, abre um plano novo na área */
    novo: c => {
      const ativos = planosDa(c).filter(p => p.status === 'ativo' && !p.juntar);
      return ativos.length === 1 ? { pathname: '/plano/editar', params: { id: ativos[0].id, passo: 'habitos' } } : { pathname: '/plano/editar', params: { area: c.area.id } };
    },
  },
  // frentes 02 a 04: acrescente os blocos abaixo desta linha (Rotina, Tarefas, Listas, Anotações, Dinheiro…)
  ...blocos03, // frente 03: Tarefas, Listas e Anotações
  ...(DINHEIRO_COMPLETO ? blocos04 : []), // frente 04: Dinheiro (fora das telas na 1.0, ver dinheiro/ligado.ts)
];

export const blocosDa = (c: ContextoBloco) =>
  BLOCOS.map(b => ({ bloco: b, linhas: b.linhas(c) })).filter(x => x.bloco.sempre || x.linhas.length);
