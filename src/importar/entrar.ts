/* Frente 07 · "Entrar com o Homya" do lado do app (combinado docs/integracao-homya.md v9, seção 4b): PKCE com o client_id do Nivo.
   Dois caminhos usam a mesma entrada: "levar" (Trazer do Homya, função homya-levar, o token é descartado lá) e "juntar" (Hoje junto,
   função homya-hoje, que guarda o refresh token cifrado no servidor). O aparelho nunca recebe token do Homya: só o código, que vai
   direto para a função com o code_verifier. Na web, a página vai para o Homya e volta em /homya/volta; no app instalado, abre o
   navegador do sistema e volta por nivo://homya/volta. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FunctionsHttpError } from '@supabase/supabase-js';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { supabase } from '../dados/supabase';
import { raizDaWeb } from '../lib/endereco';
import { sha256 } from './sha256';

export const HOMYA_AUTH = 'https://btxhdniugpyfmhtspiqj.supabase.co/auth/v1/oauth/authorize';
export const CLIENT_ID = '2c48ec98-8186-429f-8f47-18ee078e93c9';
export const HOMYA_SITE = 'https://homya.app';
export type Fluxo = 'levar' | 'juntar';
type Pedido = { fluxo: Fluxo; verifier: string; state: string; redirect: string; criado: number };
const CHAVE = 'nivo-homya-entrar-v1';

const web = Platform.OS === 'web' && typeof window !== 'undefined';
export const enderecoDeVolta = () => (web ? `${raizDaWeb()}/homya/volta` : 'nivo://homya/volta');

const b64url = (u: Uint8Array) => {
  let s = '';
  u.forEach(b => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
function aleatorio(n: number) {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (!c?.getRandomValues) throw new Error('sem_aleatorio');
  return b64url(c.getRandomValues(new Uint8Array(n)));
}

/** Abre o Entrar com o Homya. Na web a página sai daqui (volta em /homya/volta); no app, devolve os parâmetros da volta. */
export async function entrarComHomya(fluxo: Fluxo): Promise<Record<string, string> | null> {
  const verifier = aleatorio(48);
  const state = aleatorio(16);
  const redirect = enderecoDeVolta();
  const pedido: Pedido = { fluxo, verifier, state, redirect, criado: Date.now() };
  await AsyncStorage.setItem(CHAVE, JSON.stringify(pedido));
  const desafio = b64url(sha256(new TextEncoder().encode(verifier)));
  const url = `${HOMYA_AUTH}?${new URLSearchParams({
    response_type: 'code', client_id: CLIENT_ID, redirect_uri: redirect, code_challenge: desafio, code_challenge_method: 'S256', scope: 'email', state,
  })}`;
  if (web) {
    window.location.assign(url);
    return null;
  }
  const r = await WebBrowser.openAuthSessionAsync(url, redirect);
  if (r.type !== 'success') return null;
  return Object.fromEntries(new URL(r.url).searchParams.entries());
}

export type Resposta = { ok: true; fluxo: Fluxo; dados: Record<string, unknown> } | { ok: false; fluxo: Fluxo | null; erro: string };

/** A volta do Homya: confere o state e manda código + verificador para a função do fluxo. O pedido só vale uma vez. */
export async function terminarEntrada(p: Record<string, string | string[] | undefined>, onde?: string): Promise<Resposta> {
  const t = await AsyncStorage.getItem(CHAVE);
  await AsyncStorage.removeItem(CHAVE);
  const pedido = t ? (JSON.parse(t) as Pedido) : null;
  const um = (v: unknown) => (Array.isArray(v) ? v[0] : v) as string | undefined;
  if (!pedido || Date.now() - pedido.criado > 30 * 60_000) return { ok: false, fluxo: pedido?.fluxo ?? null, erro: 'sem_pedido' };
  if (um(p.error)) return { ok: false, fluxo: pedido.fluxo, erro: um(p.error) === 'access_denied' ? 'nao_permitiu' : 'homya_fora' };
  if (!um(p.code) || um(p.state) !== pedido.state) return { ok: false, fluxo: pedido.fluxo, erro: 'sem_pedido' };
  const corpo = { code: um(p.code), verifier: pedido.verifier, redirect: pedido.redirect };
  const r = await chamar(pedido.fluxo === 'levar' ? 'homya-levar' : 'homya-hoje', pedido.fluxo === 'levar' ? corpo : { acao: 'ligar', ...corpo, ...(onde ? { onde } : {}) });
  return r.ok ? { ok: true, fluxo: pedido.fluxo, dados: r.dados } : { ok: false, fluxo: pedido.fluxo, erro: r.erro };
}

/** Chama uma função do Nivo; erro vira um código curto (erros abaixo). Sem internet: 'sem_internet'. */
export async function chamar(funcao: 'homya-levar' | 'homya-hoje', corpo: unknown): Promise<{ ok: true; dados: Record<string, unknown> } | { ok: false; erro: string; dados?: Record<string, unknown> }> {
  try {
    const { data, error } = await supabase.functions.invoke(funcao, { body: corpo as Record<string, unknown> });
    if (!error) return { ok: true, dados: (data ?? {}) as Record<string, unknown> };
    if (error instanceof FunctionsHttpError) {
      const d = (await error.context.json().catch(() => ({}))) as Record<string, unknown>;
      return { ok: false, erro: typeof d.erro === 'string' ? d.erro : 'tente_de_novo', dados: d };
    }
    return { ok: false, erro: 'sem_internet' };
  } catch {
    return { ok: false, erro: 'sem_internet' };
  }
}

/* o que a pessoa lê para cada erro: o que houve e o que fazer */
export const ERROS: Record<string, string> = {
  outro_email: 'A sua conta do Homya tem outro e-mail. Entre no Homya com o mesmo e-mail desta conta do Nivo. Entrou no Nivo pela Apple escondendo o e-mail? Saia e entre pelo Google com o e-mail do Homya.',
  confirmar_email: 'Falta confirmar o e-mail da sua conta do Nivo. Abra o link que enviamos e tente de novo.',
  sem_conta: 'Entre na sua conta do Nivo antes.',
  nao_permitiu: 'Você não tocou em Permitir no Homya. Nada foi trazido.',
  entrar_de_novo: 'A entrada no Homya venceu. Tente de novo.',
  sem_pedido: 'Esta entrada no Homya não vale mais. Comece de novo por aqui.',
  homya_fechado: 'O Homya ainda não liberou o Nivo. Tente mais tarde.',
  sem_internet: 'Sem internet. Conecte e tente de novo.',
  sem_aleatorio: 'Este navegador não deixa entrar com o Homya. Atualize o navegador ou use outro.',
};
export const textoDoErro = (e: string) => ERROS[e] ?? 'O Homya não respondeu agora. Tente de novo em instantes.';

/** Abre o Homya por cima, pelo navegador (nunca numa moldura: o Safari não guarda o login dentro dela). */
export function abrirHomya() {
  if (web) window.open(HOMYA_SITE, '_blank', 'noopener');
  else WebBrowser.openBrowserAsync(HOMYA_SITE);
}
