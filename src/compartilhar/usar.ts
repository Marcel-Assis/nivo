/* O que dá para compartilhar agora, a partir da loja: o recap da semana, os marcos de hoje, a etapa recém-chegada e o cartão pedido
   pela tela /compartilhar (tipo e ids nos parâmetros). */
import { useMemo } from 'react';
import { hoje } from '../dados/datas';
import { useLoja } from '../dados/loja';
import type { Conteudo } from './Cartao';
import { chegadaDe, fimDoRecap, marcoDoDia, medidaDoMes, recapDaSemana, recapNoHoje, type Marco } from './contas';

export function useRecap(dia = hoje(), hora = new Date().getHours()) {
  const { planos, areas, feitos, registros } = useLoja();
  const ate = fimDoRecap(dia, hora);
  return useMemo(() => recapDaSemana(planos, areas, feitos, registros, ate), [planos, areas, feitos, registros, ate]);
}

/* a linha "Sua semana está pronta" do Hoje: domingo à noite e segunda, quando a semana teve algum passo */
export function useRecapNoHoje(dia = hoje()) {
  const hora = new Date().getHours();
  const r = useRecap(dia, hora);
  return recapNoHoje(dia, hora) && r.feitos > 0 ? r : null;
}

/* os marcos de hoje, pela chave do hábito no Hoje (h:dia:plano:hábito) */
export function useMarcosDeHoje(dia = hoje()) {
  const { planos, areas, feitos, registros } = useLoja();
  return useMemo(() => {
    const m: Record<string, Marco> = {};
    for (const p of planos) {
      if (p.status !== 'ativo') continue;
      for (const h of p.habitos) {
        const x = marcoDoDia(p, h, areas, feitos, registros, dia);
        if (x) m[`h:${dia}:${p.id}:${h.id}`] = x;
      }
    }
    return m;
  }, [planos, areas, feitos, registros, dia]);
}

/* as etapas a que a pessoa chegou nos últimos 2 dias */
export function useChegadas(dia = hoje()) {
  const { planos } = useLoja();
  return useMemo(() => planos.filter(p => p.status === 'ativo' || p.status === 'concluido').flatMap(p => chegadaDe(p, dia) ?? []), [planos, dia]);
}

export type Pedido = { tipo?: string; plano?: string; habito?: string };
export function useConteudo(q: Pedido, dia = hoje()): Conteudo | null {
  const { planos, areas, feitos, registros } = useLoja();
  const recap = useRecap(dia);
  return useMemo(() => {
    const p = planos.find(x => x.id === q.plano);
    const h = p?.habitos.find(x => x.id === q.habito);
    if (q.tipo === 'semana') return recap.feitos ? { tipo: 'semana', r: recap } : null;
    if (!p) return null;
    if (q.tipo === 'etapa') {
      const c = chegadaDe(p, dia, false);
      const a = areas.find(x => x.id === p.area);
      return c ? { tipo: 'etapa', c, area: a ? { nome: a.nome, cor: a.cor } : undefined } : null;
    }
    if (!h) return null;
    if (q.tipo === 'marco') {
      const m = marcoDoDia(p, h, areas, feitos, registros, dia);
      return m ? { tipo: 'marco', m } : null;
    }
    if (q.tipo === 'medida') {
      const m = medidaDoMes(p, h, registros, dia);
      return m ? { tipo: 'medida', m } : null;
    }
    return null;
  }, [q.tipo, q.plano, q.habito, planos, areas, feitos, registros, recap, dia]);
}
