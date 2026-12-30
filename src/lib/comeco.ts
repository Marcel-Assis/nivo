/* O começo do Nivo (onboarding, 27/12/2026): quem abre o app pela primeira vez, sem nenhum plano, responde o objetivo e o tempo
   do dia, o Nivo monta o plano (ou a pessoa monta à mão) e o Hoje já abre com o primeiro passo. Tudo fica no aparelho: as
   respostas, para continuar de onde parou (depois de criar a conta, por exemplo), e o estado, para não abrir de novo.
   Cada etapa entra no funil (src/lib/funil.ts), para o painel ver onde as pessoas desistem. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { evento } from './funil';
import { aoTrocarConta } from '../conta/dono';

/* novo: ainda não abriu · respondendo: está nas perguntas · montando: foi para o plano · comecou: começou o plano, falta o
   primeiro passo · feito: marcou o primeiro passo (ou já tinha planos) · pulou: saiu antes */
export type Estado = 'novo' | 'respondendo' | 'montando' | 'comecou' | 'feito' | 'pulou';
export type Comeco = { estado: Estado; objetivo: string; tempo: string; parte: string; trabalho?: string; area?: string };

export const TEMPOS = ['15 min', '30 min', '1 hora', 'Mais de 1 hora'];
export const PARTES = ['De manhã', 'À tarde', 'À noite', 'Varia'];

const CHAVE = 'nivo-comeco-v1';
let atual: Comeco = { estado: 'novo', objetivo: '', tempo: '', parte: '' };
let lido = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());

async function ler() {
  if (lido) return;
  try {
    const o = JSON.parse((await AsyncStorage.getItem(CHAVE)) ?? 'null') as Partial<Comeco> | null;
    if (o && typeof o.estado === 'string') atual = { ...atual, ...o };
  } catch {
    /* começa do zero */
  }
  lido = true;
  avisar();
}
/* outra conta entrou neste aparelho: o começo é da conta nova (src/conta/dono.ts) */
aoTrocarConta(() => {
  atual = { estado: 'novo', objetivo: '', tempo: '', parte: '' };
  lido = false;
  avisar();
});

export function mudarComeco(m: Partial<Comeco>) {
  atual = { ...atual, ...m };
  avisar();
  AsyncStorage.setItem(CHAVE, JSON.stringify(atual)).catch(() => {});
}

/* pronto = já leu do aparelho (antes disso, o Hoje não decide se abre o começo) */
export function useComeco() {
  useEffect(() => {
    ler();
  }, []);
  const c = useSyncExternalStore(
    useCallback(f => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    }, []),
    () => atual,
    () => atual,
  );
  return { ...c, pronto: lido };
}

/* a frase que vai para o Nivo montar o plano, com as respostas */
export function pedidoDoComeco(c: Pick<Comeco, 'objetivo' | 'tempo' | 'parte' | 'trabalho'> & { area?: string; nota?: number | null }) {
  const quando = c.parte === 'Varia' ? 'em horários que variam' : c.parte.toLowerCase();
  const tempo = c.tempo === 'Mais de 1 hora' ? 'mais de 1 hora' : c.tempo;
  const objetivo = c.objetivo.trim().replace(/[.!]+$/, '');
  /* a triagem e a nota da área entram na frase (Roda da Vida, 30/12/2026): o plano cabe na fase da pessoa */
  const rotina = c.trabalho ? ` ${c.trabalho}.` : '';
  const area = c.area ? ` É para a área ${c.area}${c.nota != null ? `, que hoje eu dou ${c.nota} de 10` : ''}.` : '';
  return `${objetivo}.${area}${rotina} Tenho ${tempo} por dia para isso, ${quando}. Monte um objetivo pequeno para eu começar hoje.`;
}

/* começou um plano pelo começo (do Nivo ou à mão): o Hoje mostra a dica do primeiro passo */
export function comecouPlano() {
  if (atual.estado !== 'montando') return false;
  evento('onboarding_comecou');
  mudarComeco({ estado: 'comecou' });
  return true;
}

/* marcou um passo no Hoje logo depois do começo */
export function marcouPrimeiro() {
  if (atual.estado !== 'comecou') return;
  evento('onboarding_passo');
  mudarComeco({ estado: 'feito' });
}
