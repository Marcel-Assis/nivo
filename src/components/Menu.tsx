/* O menu (Caderno, Gus 24/12/2026): três palavras, Áreas · Hoje · Você, com o Hoje no meio; a aberta em negrito com o marca-texto.
   No celular fica embaixo (src/app/(abas)/_layout.tsx); no computador, este menu lateral (na raiz) faz o papel dele. */
import { Link, usePathname } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInstalar } from '../lib/pwa';
import { Acao, Logo, Marca } from './ui';

export const ITENS: { rota: string; href: '/' | '/areas' | '/voce'; titulo: string }[] = [
  { rota: 'areas', href: '/areas', titulo: 'Áreas' },
  { rota: 'index', href: '/', titulo: 'Hoje' },
  { rota: 'voce', href: '/voce', titulo: 'Você' },
];

/* o item aceso pelo endereço: a página de uma área ou de um plano acende Áreas, o entrar acende Você; a conversa não acende nenhum */
export const itemDe = (p: string) =>
  p.startsWith('/plano') || p.startsWith('/area') || p.startsWith('/habito')
    ? 'areas'
    : p.startsWith('/entrar') || p.startsWith('/voce')
      ? 'voce'
      : p.startsWith('/conversa')
        ? ''
        : 'index';

/* a palavra do menu: a aberta em negrito com o marca-texto, as outras em cinza */
export function PalavraMenu({ titulo, sel }: { titulo: string; sel: boolean }) {
  return <Text className={`text-[17px] ${sel ? 'font-bold text-texto' : 'text-apagado'}`}>{sel ? <Marca>{titulo}</Marca> : titulo}</Text>;
}

/* fica na raiz (src/app/_layout.tsx), ao lado de todas as telas, só no computador */
export function Menu() {
  const ativo = itemDe(usePathname());
  const { podePedir, pedir } = useInstalar();
  return (
    <SafeAreaView edges={['top', 'bottom', 'left']} className="w-60 bg-fundo">
      <View className="flex-1 px-8 py-8">
        <View className="mb-10">
          <Logo />
        </View>
        {ITENS.map(({ rota, href, titulo }) => (
          <Link key={rota} href={href} asChild>
            <Pressable className="min-h-toque justify-center active:opacity-70" accessibilityRole="link" accessibilityState={{ selected: ativo === rota }}>
              <PalavraMenu titulo={titulo} sel={ativo === rota} />
            </Pressable>
          </Link>
        ))}
        <View className="flex-1" />
        {podePedir ? <Acao onPress={pedir}>Instalar o Nivo</Acao> : null}
      </View>
    </SafeAreaView>
  );
}
