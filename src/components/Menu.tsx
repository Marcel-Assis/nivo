/* O menu (Caderno, Gus 24/12/2026): três palavras, Áreas · Hoje · Você, com o Hoje no meio; a aberta em negrito com o marca-texto.
   No celular fica embaixo (src/app/(abas)/_layout.tsx); no computador, este menu lateral (na raiz) faz o papel dele. */
import { Link, router, usePathname } from 'expo-router';
import { LayoutGrid, Sun, UserRound } from 'lucide-react-native';
import { COR } from '../tema/cores';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInstalar } from '../lib/pwa';
import { Acao, Logo, Marca, vidroWeb } from './ui';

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

/* Seda (frente 06): o menu de vidro flutuante do Homya, com as 3 abas do Nivo. 62 px de altura, raio 30, ícone de 22 px com a palavra
   em 11 px; o Hoje no meio num círculo de 46 px que sobe 14 px, cheio na cor do botão quando aberto. Só no celular (no computador,
   o menu lateral). As telas já deixam 128 px livres embaixo (pb-32), então nada fica escondido atrás dele. */
const ICONES = { areas: LayoutGrid, index: Sun, voce: UserRound } as const;
export function MenuVidro({ ativo, baixo }: { ativo: string; baixo: number }) {
  return (
    <View pointerEvents="box-none" className="absolute left-0 right-0" style={{ bottom: Math.max(14, baixo) }}>
      <View
        className="mx-4 h-[62px] flex-row items-center justify-around rounded-[30px] border border-vidro-borda bg-menu"
        style={[{ borderTopColor: COR['vidro-topo'] }, vidroWeb(20)]}
        accessibilityRole="tablist"
      >
        {ITENS.map(({ rota, href, titulo }) => {
          const sel = ativo === rota;
          const Ic = ICONES[rota as keyof typeof ICONES];
          const meio = rota === 'index';
          return (
            <Pressable
              key={rota}
              onPress={() => !sel && router.navigate(href)}
              accessibilityRole="tab"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={titulo}
              className="min-h-[48px] w-16 items-center justify-center gap-[3px]"
            >
              {meio ? (
                <View
                  className={`-mt-3.5 h-[46px] w-[46px] items-center justify-center rounded-full border ${sel ? 'border-transparent bg-acao' : 'border-vidro-borda bg-superficie'}`}
                >
                  <Ic size={22} color={sel ? COR['sobre-acao'] : COR.apagado} strokeWidth={2} />
                </View>
              ) : (
                <Ic size={22} color={sel ? COR.texto : COR.apagado} strokeWidth={2} />
              )}
              <Text className={`text-[11px] ${sel ? 'font-semibold text-texto' : 'text-apagado'}`}>{titulo}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
