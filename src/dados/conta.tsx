/* A conta: login por e-mail e senha no Supabase. O login é obrigatório (Marcel, 27/12/2026): sem conta, só a tela de entrar abre
   (src/conta/Portao.tsx). Quem já entrou continua dentro sem internet. Só no modo de teste (EXPO_PUBLIC_LOGIN=nao) não há conta. */
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { juntarAceiteComConta } from '../conta/aceiteSaude';
import { prepararAparelho } from '../conta/dono';
import { sairDoGoogle } from '../conta/provedores';
import { raizDaWeb } from '../lib/endereco';
import { CHAVE_SESSAO, configurado, supabase, traduzirErro } from './supabase';

type Api = {
  sessao: Session | null;
  usuario: string | null;
  email: string | null;
  carregando: boolean;
  /* sobe quando outra conta entra neste aparelho e os dados da anterior saíram dele: as lojas leem de novo (src/conta/dono.ts) */
  geracao: number;
  entrar: (email: string, senha: string) => Promise<{ erro?: string }>;
  criar: (email: string, senha: string) => Promise<{ erro?: string; confirmar?: boolean }>;
  esqueci: (email: string) => Promise<{ erro?: string }>;
  sair: () => Promise<void>;
  /* aberto pelo link de "esqueci a senha": a pessoa já entrou e precisa definir a senha nova */
  recuperando: boolean;
  novaSenha: (senha: string) => Promise<{ erro?: string }>;
  /* abriu o link do e-mail (confirmar a conta) num navegador que não é o do cadastro: a conta já está confirmada, mas o link não
     entra sozinho; a tela de entrar diz isso, em vez de oferecer criar a conta de novo */
  veioDoLink: boolean;
};

const Ctx = createContext<Api | null>(null);
/* Para onde o link do e-mail (confirmar, nova senha) volta: na web, o próprio endereço; no app, nivo://voce
   (precisa estar na lista "Redirect URLs" do Supabase). */
const volta = () =>
  Platform.OS === 'web' ? (typeof window !== 'undefined' ? `${raizDaWeb()}/voce` : undefined) : Linking.createURL('voce');

/* quem tocou em Sair: a tela de entrar abre sem "voltar para" a tela de onde saiu (a próxima conta, que pode ser outra pessoa,
   entra no Hoje ou no começo, e não na aba Você da anterior). Lido uma vez pela porta (src/conta/Portao.tsx). */
let saiuAgora = false;
export const acabouDeSair = () => {
  const s = saiuAgora;
  saiuAgora = false;
  return s;
};

/* na web, o link do e-mail volta com ?code=…: lido antes de o Supabase limpar o endereço */
const CODIGO_NO_LINK = Platform.OS === 'web' && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('code');

/* No app, o link volta com ?code=… (PKCE): troca o código pela sessão. Na web o Supabase já faz isso (detectSessionInUrl). */
async function trocarCodigo(url: string | null) {
  if (!url || Platform.OS === 'web') return;
  const { queryParams } = Linking.parse(url);
  const codigo = typeof queryParams?.code === 'string' ? queryParams.code : null;
  if (codigo) await supabase.auth.exchangeCodeForSession(codigo);
}

/* Sem internet, o Supabase não consegue renovar o acesso vencido e devolve "sem sessão", mas a sessão continua guardada no aparelho
   (só sai dele ao sair da conta ou quando o servidor recusa de vez). Com ela guardada, a pessoa continua dentro; quando a internet
   volta, a renovação automática troca pela sessão nova. */
async function sessaoGuardada(): Promise<Session | null> {
  try {
    const s = JSON.parse((await AsyncStorage.getItem(CHAVE_SESSAO)) ?? 'null') as Session | null;
    return s?.refresh_token && s.user?.id ? s : null;
  } catch {
    return null;
  }
}

export function ContaProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(configurado);
  const [recuperando, setRecuperando] = useState(false);
  /* a conta só vale para o app depois de o aparelho estar pronto para ela (dono.ts): até lá, as lojas não sobem nem leem */
  const [pronta, setPronta] = useState<string | null>(null);
  const [geracao, setGeracao] = useState(0);

  useEffect(() => {
    if (!configurado) return;
    let decidiu = false;
    /* sem internet, renovar o acesso vencido tenta de novo por até 30 s: depois de 2,5 s, a sessão guardada já abre o app */
    const espera = setTimeout(async () => {
      const guardada = await sessaoGuardada();
      if (decidiu || !guardada) return;
      decidiu = true;
      setSessao(guardada);
      setCarregando(false);
    }, 2500);
    supabase.auth.getSession().then(async ({ data, error }) => {
      clearTimeout(espera);
      const s = data.session ?? (error ? await sessaoGuardada() : null);
      if (decidiu && !s && error) return; // já abriu com a guardada e ainda está sem internet
      decidiu = true;
      setSessao(s);
      setCarregando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      if (evento === 'INITIAL_SESSION') return; // a primeira vem pelo getSession, com a sessão guardada quando falta internet
      setSessao(s);
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true);
    });
    Linking.getInitialURL().then(trocarCodigo);
    const link = Linking.addEventListener('url', ({ url }) => void trocarCodigo(url));
    return () => {
      clearTimeout(espera);
      data.subscription.unsubscribe();
      link.remove();
    };
  }, []);

  const usuarioId = sessao?.user.id ?? null;
  useEffect(() => {
    if (!usuarioId) return setPronta(null);
    let vivo = true;
    void prepararAparelho(usuarioId).then(r => {
      if (!vivo) return;
      if (r === 'trocou') setGeracao(g => g + 1);
      /* depois que as lojas voltaram ao vazio (o render da geração nova), a conta passa a valer */
      setTimeout(() => vivo && setPronta(usuarioId), 0);
    });
    return () => {
      vivo = false;
    };
  }, [usuarioId]);

  /* com login, o aceite de dados de saúde do aparelho e o da conta se juntam (frente 09) */
  useEffect(() => {
    if (pronta) void juntarAceiteComConta(pronta);
  }, [pronta]);

  const dentro = !!usuarioId && pronta === usuarioId;

  const api = useMemo<Api>(
    () => ({
      sessao: dentro ? sessao : null,
      usuario: dentro ? usuarioId : null,
      email: dentro ? (sessao?.user.email ?? null) : null,
      carregando: carregando || (!!usuarioId && !dentro),
      geracao,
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
        /* sai só deste aparelho. Sem internet, o Supabase tenta renovar o acesso por até 30 s antes de sair: depois de 1,5 s,
           a sessão sai do aparelho por aqui mesmo e a pessoa vai para a tela de entrar */
        sairDoGoogle();
        await Promise.race([supabase.auth.signOut({ scope: 'local' }), new Promise(r => setTimeout(r, 1500))]);
        await AsyncStorage.removeItem(CHAVE_SESSAO).catch(() => {});
        saiuAgora = true;
        setSessao(null);
      },
      recuperando,
      veioDoLink: CODIGO_NO_LINK && !dentro && !carregando,
      novaSenha: async senha => {
        const r = await supabase.auth.updateUser({ password: senha });
        if (r.error) return { erro: traduzirErro(r.error.message) };
        setRecuperando(false);
        return {};
      },
    }),
    [sessao, carregando, recuperando, dentro, usuarioId, geracao],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useConta() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useConta fora do ContaProvider');
  return c;
}
