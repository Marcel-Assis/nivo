/* A conta: login por e-mail e senha no Supabase. Sem login, o Nivo continua funcionando com o progresso no aparelho. */
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { juntarAceiteComConta } from '../conta/aceiteSaude';
import { configurado, supabase, traduzirErro } from './supabase';

type Api = {
  sessao: Session | null;
  usuario: string | null;
  email: string | null;
  carregando: boolean;
  entrar: (email: string, senha: string) => Promise<{ erro?: string }>;
  criar: (email: string, senha: string) => Promise<{ erro?: string; confirmar?: boolean }>;
  esqueci: (email: string) => Promise<{ erro?: string }>;
  sair: () => Promise<void>;
  /* aberto pelo link de "esqueci a senha": a pessoa já entrou e precisa definir a senha nova */
  recuperando: boolean;
  novaSenha: (senha: string) => Promise<{ erro?: string }>;
};

const Ctx = createContext<Api | null>(null);
/* Para onde o link do e-mail (confirmar, nova senha) volta: na web, o próprio endereço; no app, nivo://voce
   (precisa estar na lista "Redirect URLs" do Supabase). */
const volta = () =>
  Platform.OS === 'web' ? (typeof window !== 'undefined' ? `${window.location.origin}/voce` : undefined) : Linking.createURL('voce');

/* No app, o link volta com ?code=… (PKCE): troca o código pela sessão. Na web o Supabase já faz isso (detectSessionInUrl). */
async function trocarCodigo(url: string | null) {
  if (!url || Platform.OS === 'web') return;
  const { queryParams } = Linking.parse(url);
  const codigo = typeof queryParams?.code === 'string' ? queryParams.code : null;
  if (codigo) await supabase.auth.exchangeCodeForSession(codigo);
}

export function ContaProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(configurado);
  const [recuperando, setRecuperando] = useState(false);

  useEffect(() => {
    if (!configurado) return;
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session);
      setCarregando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      setSessao(s);
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true);
    });
    Linking.getInitialURL().then(trocarCodigo);
    const link = Linking.addEventListener('url', ({ url }) => void trocarCodigo(url));
    return () => {
      data.subscription.unsubscribe();
      link.remove();
    };
  }, []);

  /* com login, o aceite de dados de saúde do aparelho e o da conta se juntam (frente 09) */
  const usuarioId = sessao?.user.id ?? null;
  useEffect(() => {
    if (usuarioId) void juntarAceiteComConta(usuarioId);
  }, [usuarioId]);

  const api = useMemo<Api>(
    () => ({
      sessao,
      usuario: sessao?.user.id ?? null,
      email: sessao?.user.email ?? null,
      carregando,
      entrar: async (email, senha) => {
        const r = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
        return r.error ? { erro: traduzirErro(r.error.message) } : {};
      },
      criar: async (email, senha) => {
        const r = await supabase.auth.signUp({ email: email.trim(), password: senha, options: { emailRedirectTo: volta() } });
        if (r.error) return { erro: traduzirErro(r.error.message) };
        /* com a confirmação de e-mail ligada, o Supabase não diz que o e-mail já existe: devolve um cadastro sem identidades */
        if (r.data.user && !r.data.user.identities?.length) return { erro: traduzirErro('already registered') };
        return r.data.session ? {} : { confirmar: true };
      },
      esqueci: async email => {
        const r = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: volta() });
        return r.error ? { erro: traduzirErro(r.error.message) } : {};
      },
      sair: async () => {
        await supabase.auth.signOut({ scope: 'local' }); // sai só deste aparelho
      },
      recuperando,
      novaSenha: async senha => {
        const r = await supabase.auth.updateUser({ password: senha });
        if (r.error) return { erro: traduzirErro(r.error.message) };
        setRecuperando(false);
        return {};
      },
    }),
    [sessao, carregando, recuperando],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useConta() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useConta fora do ContaProvider');
  return c;
}
