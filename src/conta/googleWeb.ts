/* Entrar com o Google no site (homya.app/nivo) sem passar pela página do Supabase (Marcel, 31/12/2026, como o Homya faz desde 12/12):
   o botão oficial do Google abre a janela dele a partir do próprio homya.app e devolve o token direto para cá; o Supabase confere o
   token (signInWithIdToken). Precisa de https://homya.app em "Origens JavaScript autorizadas" do cliente da web "Nivo" no Google Cloud
   (projeto nivo-519111). Em outro endereço (o antigo .workers.dev), o caminho de antes. */
import { supabase } from '../dados/supabase';
import { GOOGLE_ID_WEB } from './googleIds';

export const googleDiretoNaWeb = () =>
  typeof window !== 'undefined' && ['homya.app', 'www.homya.app', 'localhost'].includes(window.location.hostname);

const scripts: Record<string, Promise<void>> = {};
export function carregarScript(src: string): Promise<void> {
  if (typeof document === 'undefined') return Promise.reject(new Error('sem documento'));
  scripts[src] ??= new Promise<void>((ok, falha) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      delete scripts[src];
      falha(new Error('não carregou'));
    };
    document.head.appendChild(s);
  });
  return scripts[src];
}

/* o nonce: o cru vai para o Supabase e o resumo (SHA-256) para o Google, que o põe dentro do token */
export async function novoNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const cru = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cru));
  const resumo = Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join('');
  return { cru, resumo };
}

export async function entrarComTokenDoGoogle(token: string, nonce: string): Promise<string | null> {
  const r = await supabase.auth.signInWithIdToken({ provider: 'google', token, nonce });
  return r.error ? r.error.message : null;
}

export { GOOGLE_ID_WEB };

/* Apple no site: a janelinha da Apple aberta pelo homya.app (usePopup), com a nossa pílula de sempre, como o Homya.
   Precisa, no Services ID app.nivo.web da Apple, de homya.app em Domains e de https://homya.app em Return URLs.
   O navegador só deixa abrir a janelinha logo depois do toque: o script, o nonce e o init ficam prontos antes (prepararAppleNaWeb,
   chamado ao abrir a tela), e o toque chama o signIn sem esperar nada. Sem isso pronto, ou janelinha bloqueada: o caminho antigo. */
export const APPLE_ID_WEB = 'app.nivo.web';
type AppleJS = {
  auth: {
    init: (o: Record<string, unknown>) => void;
    signIn: () => Promise<{ authorization?: { id_token?: string }; user?: { name?: { firstName?: string; lastName?: string } } }>;
  };
};
const SCRIPT_APPLE = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/pt_BR/appleid.auth.js';
let appleNaMao: { AppleID: AppleJS; cru: string } | null = null;
let preparando: Promise<void> | null = null;

export function prepararAppleNaWeb(): Promise<void> {
  if (!googleDiretoNaWeb()) return Promise.resolve();
  if (appleNaMao) return Promise.resolve();
  preparando ??= (async () => {
    await carregarScript(SCRIPT_APPLE);
    const AppleID = (window as unknown as { AppleID?: AppleJS }).AppleID;
    if (!AppleID) throw new Error('sem AppleID');
    const n = await novoNonce();
    AppleID.auth.init({ clientId: APPLE_ID_WEB, scope: 'name email', redirectURI: window.location.origin, usePopup: true, nonce: n.resumo });
    appleNaMao = { AppleID, cru: n.cru };
  })().finally(() => {
    preparando = null;
  });
  return preparando;
}

/* null quando entrou, 'cancelou', 'navegador' (seguir pelo caminho antigo) ou a mensagem do erro */
export async function entrarComAppleNaWeb(): Promise<null | 'cancelou' | 'navegador' | string> {
  const pronto = appleNaMao;
  if (!pronto) {
    prepararAppleNaWeb().catch(() => {});
    return 'navegador';
  }
  appleNaMao = null; // cada nonce vale uma vez
  try {
    const r = await pronto.AppleID.auth.signIn(); // sem nenhum await antes: a janelinha abre no mesmo toque
    const token = r.authorization?.id_token;
    if (!token) return 'A Apple não confirmou a entrada.';
    const s = await supabase.auth.signInWithIdToken({ provider: 'apple', token, nonce: pronto.cru });
    if (s.error) return s.error.message;
    const nome = [r.user?.name?.firstName, r.user?.name?.lastName].filter(Boolean).join(' ');
    if (nome) supabase.auth.updateUser({ data: { full_name: nome } }).catch(() => {});
    return null;
  } catch (e) {
    const c = String((e as { error?: string })?.error ?? '');
    if (c === 'popup_closed_by_user' || c === 'user_cancelled_authorize') return 'cancelou';
    if (c === 'popup_blocked_by_browser') return 'navegador';
    return c || 'erro';
  } finally {
    prepararAppleNaWeb().catch(() => {});
  }
}
