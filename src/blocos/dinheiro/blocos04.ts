/* O dinheiro numa área e no Hoje (frente 04). O bloco Dinheiro aparece na área escolhida para ele (plano.area: a primeira de onde a
   pessoa abriu o dinheiro); nas outras, a área oferece "+ Organizar o dinheiro". No Hoje, as contas que vencem no dia (com valor certo,
   marcar = pagar) e uma linha só para as atrasadas, sem amontoar. */
import type { Href } from 'expo-router';
import { hoje } from '../../dados/datas';
import type { Bloco, ContextoBloco } from '../registro';
import type { ItemHoje } from '../tarefas/comum';
import * as D from './regras';

export type { Dados04 } from './regras';

export const blocos04: Bloco[] = [
  {
    id: 'dinheiro',
    nome: 'Dinheiro',
    criar: 'Organizar o dinheiro',
    linhas: (c: ContextoBloco) => {
      const d = c.f04;
      if (!d || d.plano.area !== c.area.id) return [];
      const dia = hoje();
      const mes = D.mesDe(dia);
      const r = D.resumoDoMes(d, mes, dia);
      const proxima = D.contasDoMes(d, mes).find(x => x.pago == null && !x.deixada && x.vence >= dia);
      const vivas = D.abertas(d.dividas);
      const linhas = [
        { id: 'falta', nome: 'Falta pagar', estado: r.falta.contas.length ? D.reais(r.falta.total) : 'em dia', destaque: !r.falta.contas.length, href: '/dinheiro' as Href },
        ...(r.renda ? [{ id: 'sobra', nome: 'Sobra do mês', estado: r.sobra >= 0 ? D.reais(r.sobra) : `faltam ${D.reais(-r.sobra)}`, href: '/dinheiro' as Href }] : []),
        ...(proxima ? [{ id: 'proxima', nome: proxima.conta.nome, estado: D.estadoDaConta(proxima, dia), href: { pathname: '/dinheiro/conta/[id]', params: { id: proxima.conta.id, mes } } as Href }] : []),
        ...(vivas.length ? [{ id: 'dividas', nome: 'Dívidas', estado: `faltam ${D.reais(vivas.reduce((s, x) => s + D.saldoDa(x), 0))}`, href: '/dinheiro/dividas' as Href }] : []),
        ...d.objetivos.slice(0, 2).map(o => ({ id: o.id, nome: o.nome, estado: `${Math.min(100, Math.round((D.guardadoEm(o) / Math.max(1, o.alvo)) * 100))}%`, href: `/dinheiro/objetivo/${o.id}` as Href })),
      ];
      return linhas;
    },
    /* o + anota um gasto (o que mais se faz); fora da área do dinheiro, abre o dinheiro e põe o bloco nesta área */
    novo: (c: ContextoBloco): Href =>
      c.f04?.plano.area === c.area.id ? { pathname: '/dinheiro/gasto/[id]', params: { id: 'nova' } } : { pathname: '/dinheiro', params: { area: c.area.id } },
  },
];

/* as linhas do dinheiro no Hoje, no formato das linhas da frente 03 (origem 'conta') */
export const hojeDa04 = (d: D.Dados04, dia: string): ItemHoje[] =>
  D.noHoje(d, dia).map(i => ({ id: i.id, origem: 'conta' as ItemHoje['origem'], area: i.area, titulo: i.titulo, detalhe: i.detalhe, hora: null, feito: i.feito, marcavel: i.marcavel }));
export const ehConta = (i: ItemHoje) => (i.origem as string) === 'conta';
/* marcar no Hoje: paga com o valor certo (ou desfaz o pagamento) */
export function marcarConta(d: D.Dados04, gravar: (c: D.Conta) => void, i: ItemHoje, dia: string) {
  const [, id, mes] = i.id.split(':');
  const c = d.contas.find(x => x.id === id);
  if (!c) return;
  const x = D.contaNoMes(c, mes, d.gastos);
  if (x.pago != null) gravar(D.desfazerPagamento(c, mes));
  else if (x.valor != null) gravar(D.pagar(c, mes, x.valor, dia));
}
/* abrir no Hoje: a conta (no mês dela) ou, para as atrasadas, o dinheiro */
export function abrirConta(i: ItemHoje): Href {
  const [, id, mes] = i.id.split(':');
  return id === 'atrasadas' ? '/dinheiro' : { pathname: '/dinheiro/conta/[id]', params: { id, mes } };
}
