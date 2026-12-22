/* As peças do Nivo. Use estas antes de criar outra. Toque com pelo menos 44 px.
   Montado primeiro para desktop (Marcel, 20/12/2026): useLargo() diz se a tela é larga (menu lateral, colunas). */
import { Link, router, type Href } from 'expo-router';
import { ArrowLeft, Check, Sparkles } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COR } from '../tema/cores';

export const LARGO = 900;
export const useLargo = () => useWindowDimensions().width >= LARGO;

export function Logo() {
  return (
    <View className="flex-row items-center gap-2.5">
      <View className="h-8 w-8 flex-row items-end justify-center gap-[3px] rounded-lg border border-borda bg-cartao pb-[7px]">
        {[7, 12, 17].map(h => (
          <View key={h} className="w-[5px] rounded-sm bg-nivel" style={{ height: h }} />
        ))}
      </View>
      <Text className="text-2xl font-bold tracking-tight text-texto">Nivo</Text>
    </View>
  );
}

/* estreito: largura de leitura (a prova), mesmo no desktop */
export function Tela({ children, voltar, estreito }: { children: ReactNode; voltar?: Href; estreito?: boolean }) {
  const largo = useLargo();
  return (
    <SafeAreaView edges={largo ? [] : ['top']} className="flex-1 bg-fundo">
      <ScrollView
        className="flex-1"
        contentContainerClassName={`w-full ${estreito ? 'max-w-2xl' : 'max-w-6xl'} self-center pb-16 ${largo ? 'px-12 pt-10' : 'px-5 pt-4'}`}
      >
        {voltar ? <Voltar href={voltar} /> : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

function Voltar({ href }: { href: Href }) {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace(href))}
      className="-ml-2 mb-4 min-h-toque flex-row items-center gap-2 self-start rounded-full px-2 hover:bg-borda"
      accessibilityRole="link"
    >
      <ArrowLeft size={18} color={COR.apagado} />
      <Text className="text-base text-apagado">Voltar</Text>
    </Pressable>
  );
}

export function Titulo({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <View className="mb-6">
      <Text className="text-3xl font-bold text-texto">{children}</Text>
      {sub ? <Text className="mt-1 max-w-2xl text-base text-apagado">{sub}</Text> : null}
    </View>
  );
}

export function Secao({ children }: { children: ReactNode }) {
  return <Text className="mb-3 mt-8 text-xs font-semibold uppercase tracking-widest text-apagado">{children}</Text>;
}

/* colunas no desktop, uma embaixo da outra no celular; cada filho ocupa uma célula */
export function Grade({ children, colunas = 2 }: { children: ReactNode[]; colunas?: 2 | 3 }) {
  const largo = useLargo();
  if (!largo) return <View>{children}</View>;
  const w = colunas === 3 ? '32%' : '49%';
  return (
    <View className="flex-row flex-wrap justify-between">
      {children.map((c, i) => (
        <View key={i} style={{ width: w }}>
          {c}
        </View>
      ))}
    </View>
  );
}

export function Cartao({ children, href, destaque }: { children: ReactNode; href?: Href; destaque?: boolean }) {
  const cls = `mb-4 rounded-2xl border p-5 ${destaque ? 'border-nivel-forte bg-nivel-suave' : 'border-borda bg-cartao'}`;
  if (!href) return <View className={cls}>{children}</View>;
  return (
    <Link href={href} asChild>
      <Pressable className={`${cls} hover:border-apagado active:opacity-80`}>{children}</Pressable>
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
  const base = 'min-h-toque items-center justify-center rounded-full px-6 py-3';
  const cor = desligado
    ? 'bg-borda'
    : tipo === 'principal'
      ? 'bg-nivel hover:opacity-90 active:opacity-80'
      : 'border border-borda bg-cartao hover:border-apagado active:bg-fundo';
  const texto = desligado ? 'text-apagado' : tipo === 'principal' ? 'text-sobre-nivel' : 'text-texto';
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
  const c = cor === 'nivel' ? 'bg-nivel text-sobre-nivel' : cor === 'alerta' ? 'bg-alerta text-sobre-nivel' : 'border border-borda bg-fundo text-apagado';
  return <Text className={`self-start overflow-hidden rounded-full px-2.5 py-1 text-xs font-semibold ${c}`}>{children}</Text>;
}

/* opção de filtro que liga e desliga */
export function Ficha({ children, ativa, onPress }: { children: ReactNode; ativa?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!ativa }}
      className={`min-h-[44px] justify-center rounded-full border px-4 py-2 ${ativa ? 'border-nivel-forte bg-nivel-suave' : 'border-borda bg-cartao hover:border-apagado'}`}
    >
      <Text className={`text-sm ${ativa ? 'font-semibold text-texto' : 'text-apagado'}`}>{children}</Text>
    </Pressable>
  );
}

/* Campo de texto: letra de 17 px e 44 px de toque, com rótulo em cima. */
export function Campo({ rotulo, multilinha, ...props }: TextInputProps & { rotulo: string; multilinha?: boolean }) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-base text-apagado">{rotulo}</Text>
      <TextInput
        placeholderTextColor={COR.apagado}
        multiline={multilinha}
        accessibilityLabel={rotulo}
        className={`min-h-toque rounded-2xl border border-borda bg-cartao px-4 py-3 text-texto ${multilinha ? 'min-h-[110px]' : ''}`}
        style={[{ fontSize: 17 }, multilinha ? { textAlignVertical: 'top' } : null]}
        {...props}
      />
    </View>
  );
}

/* Aviso curto: erro (perigo) ou confirmação (nivel). */
export function Aviso({ children, tipo = 'erro' }: { children: ReactNode; tipo?: 'erro' | 'ok' }) {
  return (
    <View className={`mb-4 rounded-2xl border px-4 py-3 ${tipo === 'erro' ? 'border-perigo bg-cartao' : 'border-nivel-forte bg-nivel-suave'}`}>
      <Text className={`text-base ${tipo === 'erro' ? 'text-perigo' : 'text-texto'}`}>{children}</Text>
    </View>
  );
}

/* Aviso de baixo com Desfazer (no lugar de pedir confirmação). Some sozinho em 5 s. */
export function Desfazer({ texto, onDesfazer, onFim }: { texto: string; onDesfazer: () => void; onFim: () => void }) {
  useEffect(() => {
    const t = setTimeout(onFim, 5000);
    return () => clearTimeout(t);
  }, [onFim]);
  return (
    <View className="absolute bottom-6 left-5 right-5 flex-row items-center justify-between self-center rounded-2xl bg-texto px-5 py-3" style={{ maxWidth: 560 }}>
      <Text className="flex-1 text-base text-fundo">{texto}</Text>
      <Pressable onPress={onDesfazer} accessibilityRole="button" className="min-h-toque justify-center pl-4">
        <Text className="text-base font-semibold text-fundo underline">Desfazer</Text>
      </Pressable>
    </View>
  );
}

/* Círculo de marcar feito, com 44 px de toque. */
export function Marcar({ feito, onPress, rotulo }: { feito: boolean; onPress: () => void; rotulo: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: feito }} accessibilityLabel={rotulo} className="h-11 w-11 items-center justify-center">
      <View className={`h-7 w-7 items-center justify-center rounded-full border-2 ${feito ? 'border-nivel-forte bg-nivel' : 'border-apagado'}`}>
        {feito ? <Check size={16} color={COR['sobre-nivel']} strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}

/* O campo da IA no alto de todas as abas: um toque abre a Conversa pronta para escrever. */
export function CampoIA({ texto = 'Peça ou conte algo ao Nivo' }: { texto?: string }) {
  return (
    <Link href="/conversa" asChild>
      <Pressable accessibilityRole="button" accessibilityLabel="Abrir a conversa com o Nivo" className="mb-6 min-h-toque flex-row items-center gap-3 rounded-full border border-borda bg-cartao px-4 py-3 active:opacity-80">
        <Sparkles size={18} color={COR['nivel-forte']} />
        <Text className="flex-1 text-base text-apagado">{texto}</Text>
      </Pressable>
    </Link>
  );
}
