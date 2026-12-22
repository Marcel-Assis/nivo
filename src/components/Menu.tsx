import { COR } from '../tema/cores';
/* O menu lateral do desktop (o Nivo é montado primeiro para desktop, Marcel 20/12/2026). No celular fica o menu de baixo padrão. */
import { Link, usePathname } from 'expo-router';
import { Route, Sun, User, type LucideIcon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInstalar } from '../lib/pwa';
import { Logo } from './ui';

/* 3 abas (proposta de visual v1, 22/12/2026): Hoje · Planos · Você. A constância, que era a Evolução, mora em Você. */
export const ITENS: { rota: string; href: '/' | '/planos' | '/voce'; titulo: string; Icone: LucideIcon }[] = [
  { rota: 'index', href: '/', titulo: 'Hoje', Icone: Sun },
  { rota: 'planos', href: '/planos', titulo: 'Planos', Icone: Route },
  { rota: 'voce', href: '/voce', titulo: 'Você', Icone: User },
];

/* o item aceso pelo endereço: a página de um plano acende Planos, o entrar acende Você; a Conversa não acende nenhum */
export const itemDe = (p: string) =>
  p.startsWith('/plano') ? 'planos' : p.startsWith('/entrar') || p.startsWith('/voce') ? 'voce' : p.startsWith('/conversa') ? '' : 'index';

/* fica na raiz (src/app/_layout.tsx), ao lado de todas as telas, só no desktop */
export function Menu() {
  const ativo = itemDe(usePathname());
  const { podePedir, pedir } = useInstalar();
  return (
    <SafeAreaView edges={['top', 'bottom', 'left']} className="w-64 border-r border-linha bg-fundo">
      <View className="flex-1 px-4 py-6">
        <View className="mb-8 px-3">
          <Logo />
        </View>
        {ITENS.map(({ rota, href, titulo, Icone }) => {
          const sel = ativo === rota;
          return (
            <Link key={rota} href={href} asChild>
              <Pressable
                className={`mb-1 min-h-toque flex-row items-center gap-3 rounded-full px-4 py-2.5 ${sel ? 'bg-lima' : 'hover:bg-sup2 active:bg-sup2'}`}
                accessibilityRole="link"
                accessibilityState={{ selected: sel }}
              >
                <Icone size={20} strokeWidth={2} color={sel ? '#15140F' : COR.apagado} />
                <Text className={`text-base font-semibold ${sel ? 'text-sobre-lima' : 'text-apagado'}`}>{titulo}</Text>
              </Pressable>
            </Link>
          );
        })}

        <View className="flex-1" />

        {podePedir ? (
          <Pressable onPress={pedir} className="min-h-toque items-center justify-center rounded-full border border-borda bg-cartao px-4 py-2 active:opacity-80">
            <Text className="text-sm font-semibold text-texto">Instalar o Nivo</Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
