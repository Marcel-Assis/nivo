/* A porta do Nivo (Marcel, 27/12/2026): sem conta, nenhuma tela abre, nem por link direto. Sem login, só a tela de entrar
   (que também cria a conta e recupera a senha); as voltas de login (link do e-mail, Apple e Google) caem nela ou já entram.
   As páginas legais ficam fora do app (homya.app/nivo). Quem já entrou continua dentro sem internet (src/dados/conta.tsx).
   O modo de teste (EXPO_PUBLIC_LOGIN=nao, só no build) não tem porta: é o que as ferramentas de prints e testes usam. */
import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { acabouDeSair, useConta } from '../dados/conta';
import { configurado } from '../dados/supabase';

const PUBLICAS = ['/entrar'];
export const publica = (p: string) => PUBLICAS.some(x => p === x || p.startsWith(`${x}/`));

/* para onde voltar depois de entrar: só um caminho deste app (nunca outro site), e nunca o próprio entrar */
export function destinoSeguro(d: unknown): string {
  return typeof d === 'string' && d.startsWith('/') && !d.startsWith('//') && !d.includes('\\') && !publica(d.split('?')[0]) ? d : '/';
}

/* trancado = esconder a tela de baixo e levar para entrar */
export function useTrancado() {
  const { usuario, carregando, recuperando } = useConta();
  const p = usePathname();
  if (!configurado) return false;
  if (carregando) return true;
  if (!usuario) return !publica(p);
  return recuperando && !publica(p);
}

export function Portao() {
  const { usuario, carregando, recuperando } = useConta();
  const p = usePathname();
  const trancado = useTrancado();
  useEffect(() => {
    if (!configurado || carregando) return;
    if (!usuario && !publica(p)) {
      /* o Hoje e o começo não precisam voltar: depois de entrar, o Hoje decide se abre o começo */
      const depois = acabouDeSair() || p === '/' || p === '/comecar' ? undefined : p;
      router.replace(depois ? { pathname: '/entrar', params: { depois } } : '/entrar');
    } else if (usuario && recuperando && !publica(p)) router.replace('/entrar');
  }, [usuario, carregando, recuperando, p]);
  /* cobre a tela de baixo enquanto a conta carrega ou enquanto leva para entrar: nada do que é da pessoa aparece */
  return trancado ? <View className="absolute inset-0 bg-fundo" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" /> : null;
}
