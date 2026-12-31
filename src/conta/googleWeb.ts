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
