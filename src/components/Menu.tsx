import { configurado } from '../dados/supabase';
import { COR } from '../tema/cores';
/* O menu lateral do desktop (o Nivo é montado primeiro para desktop, Marcel 20/12/2026). No celular fica o menu de baixo padrão. */
import { Link, usePathname } from 'expo-router';
import { Briefcase, Building2, GraduationCap, House, Route, User, type LucideIcon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInstalar } from '../lib/pwa';
import { Logo } from './ui';

export const ITENS: { rota: string; href: '/' | '/vagas' | '/trilhas' | '/aprender' | '/perfil'; titulo: string; Icone: LucideIcon }[] = [
  { rota: 'index', href: '/', titulo: 'Início', Icone: House },
  { rota: 'vagas', href: '/vagas', titulo: 'Vagas', Icone: Briefcase },
  { rota: 'trilhas', href: '/trilhas', titulo: 'Trilhas', Icone: Route },
  { rota: 'aprender', href: '/aprender', titulo: 'Aprender', Icone: GraduationCap },
  { rota: 'perfil', href: '/perfil', titulo: 'Perfil', Icone: User },
];

/* o item aceso pelo endereço: a vaga e os programas de estágio acendem Vagas, a trilha acende Trilhas e a prova acende Aprender; a área da empresa e o entrar não acendem nenhum */
const itemDe = (p: string) =>
  p.startsWith('/empresa')
    ? 'empresa'
    : p.startsWith('/entrar')
      ? 'perfil'
      : p.startsWith('/vaga') || p.startsWith('/programas')
        ? 'vagas'
        : p.startsWith('/trilha')
          ? 'trilhas'
          : p.startsWith('/prova') || p.startsWith('/aprender')
            ? 'aprender'
            : p.startsWith('/perfil')
              ? 'perfil'
              : 'index';

/* fica na raiz (src/app/_layout.tsx), ao lado de todas as telas, só no desktop */
export function Menu() {
  const ativo = itemDe(usePathname());
  const { podePedir, pedir } = useInstalar();
  return (
    <SafeAreaView edges={['top', 'bottom', 'left']} className="w-64 border-r border-borda bg-cartao">
      <View className="flex-1 px-4 py-6">
        <View className="mb-8 px-3">
          <Logo />
        </View>
        {ITENS.map(({ rota, href, titulo, Icone }) => {
          const sel = ativo === rota;
          return (
            <Link key={rota} href={href} asChild>
              <Pressable
                className={`mb-1 min-h-toque flex-row items-center gap-3 rounded-xl px-3 py-2.5 ${sel ? 'bg-nivel-suave' : 'hover:bg-fundo active:bg-fundo'}`}
                accessibilityRole="link"
                accessibilityState={{ selected: sel }}
              >
                <Icone size={20} color={sel ? COR['nivel-forte'] : COR.apagado} />
                <Text className={`text-base ${sel ? 'font-semibold text-texto' : 'text-apagado'}`}>{titulo}</Text>
              </Pressable>
            </Link>
          );
        })}

        <View className="flex-1" />

        {configurado ? (
          <Link href="/empresa" asChild>
            <Pressable
              className={`mb-3 min-h-toque rounded-xl border p-3 ${ativo === 'empresa' ? 'border-nivel-forte bg-nivel-suave' : 'border-borda hover:border-apagado'}`}
              accessibilityRole="link"
              accessibilityState={{ selected: ativo === 'empresa' }}
            >
              <View className="flex-row items-center gap-2">
                <Building2 size={18} color={COR.apagado} />
                <Text className="text-sm font-semibold text-texto">Para empresas</Text>
              </View>
              <Text className="mt-1 text-sm text-apagado">Publique vagas e receba candidatos já testados.</Text>
            </Pressable>
          </Link>
        ) : (
          <View className="mb-3 rounded-xl border border-borda p-3">
            <View className="flex-row items-center gap-2">
              <Building2 size={18} color={COR.apagado} />
              <Text className="text-sm font-semibold text-texto">Para empresas</Text>
            </View>
            <Text className="mt-1 text-sm text-apagado">Candidatos já testados, com o motivo de cada recomendação. Em breve.</Text>
          </View>
        )}
        {podePedir ? (
          <Pressable onPress={pedir} className="min-h-toque items-center justify-center rounded-full border border-nivel-forte px-4 py-2 active:opacity-80">
            <Text className="text-sm font-semibold text-nivel-forte">Instalar o Nivo</Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
