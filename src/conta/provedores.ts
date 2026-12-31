/* Entrar com o Google e com a Apple (frente 09). Os botões só aparecem quando o provedor está ligado no Supabase "nivo"
   (Authentication › Providers, com as credenciais do Gus): o app pergunta ao /auth/v1/settings, que é público.
   - Web: o Supabase leva ao Google/Apple e volta para a mesma página (detectSessionInUrl).
   - Android, e o Google no iPhone: abre a página de login numa janela do sistema (expo-web-browser) e volta por nivo://entrar.
   - Apple no iPhone: o pedido nativo (expo-apple-authentication) e signInWithIdToken (a regra 4.8 da Apple pede este jeito).
   Precisam estar nas Redirect URLs do Supabase: https://homya.app/nivo/**, o endereço antigo e nivo://**.
   Desde 28/12/2026 (Marcel: "vamos deixar somente o SSO") são o jeito de entrar e de criar a conta: o e-mail do Supabase manda
   cerca de 2 e-mails por hora. Com o mesmo e-mail confirmado, o Supabase junta o Google e a Apple à conta de e-mail que já existe. */
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { supabase } from '../dados/supabase';
import { raizDaWeb } from '../lib/endereco';

export type Provedor = 'google' | 'apple';

let cache: Provedor[] | null = null;
/* quais provedores estão ligados (sem internet ou com erro: nenhum, e a tela de entrar volta ao e-mail e senha) */
export async function provedoresLigados(): Promise<Provedor[]> {
  if (cache) return cache;
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const chave = process.env.EXPO_PUBLIC_SUPABASE_KEY;
  if (!url || !chave) return [];
  try {
    const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: chave } });
    const ext = ((await r.json()) as { external?: Record<string, boolean> }).external ?? {};
    cache = (['apple', 'google'] as Provedor[]).filter(p => ext[p]);
    return cache;
  } catch {
    return [];
  }
}

/* null enquanto pergunta ao Supabase (a tela de entrar espera, para não piscar o e-mail) */
export function useProvedores() {
  const [lista, setLista] = useState<Provedor[] | null>(cache);
  useEffect(() => {
    let vivo = true;
    provedoresLigados().then(l => vivo && setLista(l));
    return () => {
      vivo = false;
    };
  }, []);
  return lista;
}

/* devolve null quando entrou, 'cancelou' quando a pessoa fechou a janela, ou a mensagem do erro */
export async function entrarCom(p: Provedor): Promise<null | 'cancelou' | string> {
  try {
    if (p === 'apple' && Platform.OS === 'ios') {
      const cred = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      });
      if (!cred.identityToken) return 'A Apple não mandou o login. Tente de novo.';
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken });
      if (error) return error.message;
      /* a Apple só manda o nome na primeira vez: guarda no cadastro */
      const nome = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ');
      if (nome) await supabase.auth.updateUser({ data: { full_name: nome } });
      return null;
    }
    if (Platform.OS === 'web') {
      const { error } = await supabase.auth.signInWithOAuth({ provider: p, options: { redirectTo: `${raizDaWeb()}/voce` } });
      return error ? error.message : null;
    }
    const volta = Linking.createURL('entrar');
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: p, options: { redirectTo: volta, skipBrowserRedirect: true } });
    if (error || !data.url) return error?.message ?? 'Não deu para abrir o login.';
    const r = await WebBrowser.openAuthSessionAsync(data.url, volta);
    if (r.type !== 'success') return 'cancelou';
    const codigo = Linking.parse(r.url).queryParams?.code;
    if (typeof codigo !== 'string') return 'O login não voltou completo. Tente de novo.';
    const t = await supabase.auth.exchangeCodeForSession(codigo);
    return t.error ? t.error.message : null;
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return 'cancelou';
    return (e as Error).message ?? 'erro';
  }
}
