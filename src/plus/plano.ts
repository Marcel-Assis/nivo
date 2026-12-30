/* O plano da pessoa (frente 08): grátis ou Plus, os limites e o quanto já usou no mês. Quem decide é o servidor (meu_plano(),
   migração 20261226235128_f08_plus.sql); o app só mostra as travas antes, para a pessoa saber o que perde sem levar um erro.
   Sem login vale o grátis. A última resposta fica no aparelho, para a trava aparecer também sem internet. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useConta } from '../dados/conta';
import { configurado, supabase } from '../dados/supabase';

export type Contador = { usadas: number; limite: number | null };
export type Plano = {
  plus: boolean;
  origem: 'loja' | 'admin' | 'teste' | null;
  ate: string | null;
  fundador: boolean;
  /* comprou o vitalício (sem fim; os limites do mês valem igual) */
  vitalicio: boolean;
  /* null = sem limite (Plus, contas de teste ou trava desligada no servidor) */
  areasMax: number | null;
  conversas: Contador;
  planos: Contador;
  refazer: Contador;
  noPlus: { conversasPrimeiroMes: number; conversasMes: number; planosMes: number; refazerMes: number };
  fundadorRestam: number;
  /* vagas que ainda restam do vitalício (200 no lançamento) */
  vitalicioRestam: number;
  /* o Nivo no grátis (Marcel, 27/12/2026): o plano do onboarding com 5 ajustes, depois 1 plano por mês com 3 ajustes cada.
     Os ajustes ficam num saldo: cada plano soma os seus. null no Plus e nas contas de teste. */
  gratis: { onboarding: boolean; planosRestam: number; ajustesRestam: number } | null;
  noGratis: { onboardingAjustes: number; planosMes: number; ajustesPorPlano: number; conversasMes: number };
  admin: boolean;
};

/* os números aprovados pelo Gus (24/12/2026); o servidor manda os de verdade */
export const GRATIS: Plano = {
  plus: false,
  origem: null,
  ate: null,
  fundador: false,
  vitalicio: false,
  areasMax: 8, // Roda da Vida (Marcel, 30/12/2026): as 8 áreas também no grátis
  conversas: { usadas: 0, limite: 30 },
  planos: { usadas: 0, limite: 1 },
  refazer: { usadas: 0, limite: null },
  noPlus: { conversasPrimeiroMes: 100, conversasMes: 50, planosMes: 3, refazerMes: 10 },
  fundadorRestam: 0,
  vitalicioRestam: 200,
  gratis: { onboarding: true, planosRestam: 2, ajustesRestam: 0 },
  noGratis: { onboardingAjustes: 5, planosMes: 1, ajustesPorPlano: 3, conversasMes: 30 },
  admin: false,
};

const CHAVE = 'nivo-plano-v1';
let atual: Plano = GRATIS;
let dono: string | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());

const num = (x: unknown, padrao: number | null) => (typeof x === 'number' && Number.isFinite(x) ? x : padrao);
const contador = (x: unknown, padrao: Contador): Contador => {
  const c = (x ?? {}) as { usadas?: unknown; limite?: unknown };
  return { usadas: num(c.usadas, 0) ?? 0, limite: c.limite === null ? null : num(c.limite, padrao.limite) };
};

/* lê a resposta do banco sem confiar no formato */
export function lerPlano(d: Record<string, unknown> | null): Plano {
  if (!d) return GRATIS;
  const np = (d.no_plus ?? {}) as Record<string, unknown>;
  const ng = (d.no_gratis ?? {}) as Record<string, unknown>;
  const g = d.gratis as Record<string, unknown> | null | undefined;
  return {
    plus: d.plus === true,
    origem: d.origem === 'loja' || d.origem === 'admin' || d.origem === 'teste' ? d.origem : null,
    ate: typeof d.ate === 'string' ? d.ate : null,
    fundador: d.fundador === true,
    vitalicio: d.vitalicio === true,
    areasMax: d.areas_max === null ? null : num(d.areas_max, GRATIS.areasMax),
    conversas: contador(d.conversas, GRATIS.conversas),
    planos: contador(d.planos, GRATIS.planos),
    refazer: contador(d.refazer, GRATIS.refazer),
    noPlus: {
      conversasPrimeiroMes: num(np.conversas_primeiro_mes, 100) ?? 100,
      conversasMes: num(np.conversas_mes, 50) ?? 50,
      planosMes: num(np.planos_mes, 3) ?? 3,
      refazerMes: num(np.refazer_mes, 10) ?? 10,
    },
    fundadorRestam: num(d.fundador_restam, 0) ?? 0,
    vitalicioRestam: num(d.vitalicio_restam, 200) ?? 200,
    gratis:
      g === null
        ? null
        : g && typeof g === 'object'
          ? { onboarding: g.onboarding === true, planosRestam: num(g.planos_restam, 0) ?? 0, ajustesRestam: num(g.ajustes_restam, 0) ?? 0 }
          : GRATIS.gratis,
    noGratis: {
      onboardingAjustes: num(ng.onboarding_ajustes, 5) ?? 5,
      planosMes: num(ng.planos_mes, 1) ?? 1,
      ajustesPorPlano: num(ng.ajustes_por_plano, 3) ?? 3,
      conversasMes: num(ng.conversas_mes, 30) ?? 30,
    },
    admin: d.admin === true,
  };
}

/* pede de novo ao servidor (depois de comprar, restaurar, abrir a tela do Plus ou uma resposta do Nivo) */
export async function atualizarPlano() {
  if (!configurado) return;
  const { data, error } = await supabase.rpc('meu_plano');
  if (error || !data) return;
  atual = lerPlano(data as Record<string, unknown>);
  avisar();
  AsyncStorage.setItem(CHAVE, JSON.stringify({ dono, plano: atual })).catch(() => {});
}

/* a resposta do Nivo traz o que ainda cabe no grátis (planos e ajustes): atualiza sem pedir de novo */
export function anotarGratis(restamPlanos: number | null, ajustes: number | undefined, onboarding: boolean | undefined) {
  if (!atual.gratis) return;
  atual = {
    ...atual,
    gratis: {
      onboarding: onboarding ?? atual.gratis.onboarding,
      planosRestam: restamPlanos ?? atual.gratis.planosRestam,
      ajustesRestam: ajustes ?? atual.gratis.ajustesRestam,
    },
  };
  avisar();
}

/* a resposta do Nivo traz as conversas usadas: atualiza sem pedir de novo */
export function anotarConversas(c: Contador) {
  atual = { ...atual, conversas: c };
  avisar();
}

export function usePlano() {
  const { usuario } = useConta();
  useEffect(() => {
    if (dono === usuario) return;
    dono = usuario;
    atual = GRATIS;
    avisar();
    if (!usuario) return;
    AsyncStorage.getItem(CHAVE)
      .then(t => {
        const o = t ? (JSON.parse(t) as { dono?: string; plano?: Plano }) : null;
        if (o?.dono === usuario && o.plano) {
          atual = { ...GRATIS, ...o.plano };
          avisar();
        }
      })
      .catch(() => {})
      .finally(() => atualizarPlano());
  }, [usuario]);
  const plano = useSyncExternalStore(
    useCallback(f => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    }, []),
    () => atual,
    () => atual,
  );
  return plano;
}

/* quantas faltam num contador (null = sem limite) */
export const restam = (c: Contador) => (c.limite === null ? null : Math.max(0, c.limite - c.usadas));

/* pode criar mais uma área? */
export const cabeArea = (p: Plano, quantas: number) => p.areasMax === null || quantas < p.areasMax;
