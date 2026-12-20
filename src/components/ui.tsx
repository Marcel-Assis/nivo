/* As peças do Nivo. Use estas antes de criar outra. Toque com pelo menos 44 px. */
import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function Tela({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-fundo">
      <ScrollView className="flex-1" contentContainerClassName="w-full max-w-2xl self-center px-5 pb-16 pt-4">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Titulo({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <View className="mb-5 mt-2">
      <Text className="text-3xl font-bold text-texto">{children}</Text>
      {sub ? <Text className="mt-1 text-base text-apagado">{sub}</Text> : null}
    </View>
  );
}

export function Secao({ children }: { children: ReactNode }) {
  return <Text className="mb-3 mt-6 text-xs font-semibold uppercase tracking-widest text-apagado">{children}</Text>;
}

export function Cartao({ children, href, destaque }: { children: ReactNode; href?: Href; destaque?: boolean }) {
  const cls = `mb-3 rounded-2xl border p-4 ${destaque ? 'border-nivel bg-nivel-escuro' : 'border-borda bg-cartao'}`;
  if (!href) return <View className={cls}>{children}</View>;
  return (
    <Link href={href} asChild>
      <Pressable className={`${cls} active:opacity-80`}>{children}</Pressable>
    </Link>
  );
}

export function Botao({
  children,
  onPress,
  href,
  tipo = 'principal',
  desligado,
}: {
  children: ReactNode;
  onPress?: () => void;
  href?: Href;
  tipo?: 'principal' | 'secundario';
  desligado?: boolean;
}) {
  const base = 'min-h-toque items-center justify-center rounded-full px-5 py-3';
  const cor = desligado ? 'bg-borda' : tipo === 'principal' ? 'bg-nivel active:opacity-80' : 'border border-borda active:bg-cartao';
  const texto = desligado ? 'text-apagado' : tipo === 'principal' ? 'text-fundo' : 'text-texto';
  const corpo = (
    <Pressable className={`${base} ${cor}`} onPress={desligado ? undefined : onPress} disabled={desligado} accessibilityRole="button">
      <Text className={`text-base font-semibold ${texto}`}>{children}</Text>
    </Pressable>
  );
  return href && !desligado ? (
    <Link href={href} asChild>
      {corpo}
    </Link>
  ) : (
    corpo
  );
}

export function Selo({ children, cor = 'neutro' }: { children: ReactNode; cor?: 'neutro' | 'nivel' | 'alerta' }) {
  const c = cor === 'nivel' ? 'bg-nivel text-fundo' : cor === 'alerta' ? 'bg-alerta text-fundo' : 'bg-borda text-texto';
  return <Text className={`self-start overflow-hidden rounded-full px-2.5 py-1 text-xs font-semibold ${c}`}>{children}</Text>;
}

export const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
