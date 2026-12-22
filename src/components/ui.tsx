/* As peças do Nivo. Use estas antes de criar outra. Toque com pelo menos 44 px.
   Montado primeiro para desktop (Marcel, 20/12/2026): useLargo() diz se a tela é larga (menu lateral, colunas). */
import { Link, router, type Href } from 'expo-router';
import { Check, ChevronLeft, Mic } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { useEffect, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COR } from '../tema/cores';

export const LARGO = 900;
export const useLargo = () => useWindowDimensions().width >= LARGO;

/* O símbolo do Nivo: o N ao contrário (Marcel escolheu a opção C em 22/12/2026), em tinta num quadrado lima de cantos arredondados.
   É também o assistente: onde o Nivo fala, aparece este quadrado. */
export function Simbolo({ tamanho = 26 }: { tamanho?: number }) {
  return (
    <View className="items-center justify-center bg-lima" style={{ width: tamanho, height: tamanho, borderRadius: tamanho * 0.3 }}>
      <Svg width={tamanho * 0.62} height={tamanho * 0.62} viewBox="0 0 100 100" accessibilityElementsHidden>
        <Path d="M88 86V16H71L29 60V16H12v70h17l42-44v44z" fill="#15140F" />
      </Svg>
    </View>
  );
}

export function Logo() {
  return (
    <View className="flex-row items-center gap-2.5">
      <Simbolo tamanho={30} />
      <Text className="font-titulo text-2xl font-bold text-texto">nivo</Text>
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
        contentContainerClassName={`w-full ${estreito ? 'max-w-2xl' : 'max-w-6xl'} self-center pb-32 ${largo ? 'px-12 pt-10' : 'px-5 pt-3'}`}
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
      className="-ml-2 mb-3 min-h-toque min-w-toque flex-row items-center self-start rounded-full px-1 hover:bg-sup2"
      accessibilityRole="link"
      accessibilityLabel="Voltar"
    >
      <ChevronLeft size={24} color={COR.texto} strokeWidth={2} />
    </Pressable>
  );
}

export function Titulo({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <View className="mb-6">
      <Text className="font-titulo text-4xl font-bold text-texto">{children}</Text>
      {sub ? <Text className="mt-1 max-w-2xl text-base text-apagado">{sub}</Text> : null}
    </View>
  );
}

export function Secao({ children }: { children: ReactNode }) {
  return <Text className="mb-2 ml-0.5 mt-6 text-sm font-semibold text-apagado">{children}</Text>;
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
  const cls = `mb-3 rounded-3xl border p-4 ${destaque ? 'border-lima bg-lima' : 'border-linha bg-cartao'}`;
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
  const base = 'min-h-[54px] items-center justify-center rounded-full px-6 py-3';
  const cor = desligado
    ? 'bg-borda'
    : tipo === 'principal'
      ? 'bg-acao hover:opacity-90 active:opacity-80'
      : 'border border-borda bg-cartao hover:border-apagado active:bg-sup2';
  const texto = desligado ? 'text-apagado' : tipo === 'principal' ? 'text-sobre-acao' : 'text-texto';
  const corpo = (
    <Pressable className={`${base} ${cor}`} onPress={desligado ? undefined : onPress} disabled={desligado} accessibilityRole="button">
      <Text className={`text-[17px] font-semibold ${texto}`}>{children}</Text>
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

export function Selo({ children, cor = 'neutro' }: { children: ReactNode; cor?: 'neutro' | 'lima' | 'aviso' }) {
  const c = cor === 'lima' ? 'bg-lima text-sobre-lima' : cor === 'aviso' ? 'bg-p3 text-sobre-lima' : 'border border-borda bg-cartao text-apagado';
  return <Text className={`self-start overflow-hidden rounded-full px-2.5 py-1 text-xs font-semibold ${c}`}>{children}</Text>;
}

/* opção de filtro que liga e desliga */
export function Ficha({ children, ativa, onPress }: { children: ReactNode; ativa?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!ativa }}
      className={`min-h-[44px] justify-center rounded-full border px-4 py-2 ${ativa ? 'border-acao bg-acao' : 'border-linha bg-cartao hover:border-apagado'}`}
    >
      <Text className={`text-base ${ativa ? 'font-semibold text-sobre-acao' : 'font-medium text-texto'}`}>{children}</Text>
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

/* Aviso curto: erro (perigo) ou confirmação (ok). */
export function Aviso({ children, tipo = 'erro' }: { children: ReactNode; tipo?: 'erro' | 'ok' }) {
  return (
    <View className={`mb-4 rounded-2xl border px-4 py-3 ${tipo === 'erro' ? 'border-perigo bg-cartao' : 'border-borda bg-cartao'}`}>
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
    <View className="absolute bottom-6 left-5 right-5 flex-row items-center justify-between self-center rounded-2xl bg-acao px-5 py-3" style={{ maxWidth: 560 }}>
      <Text className="flex-1 text-base text-sobre-acao">{texto}</Text>
      <Pressable onPress={onDesfazer} accessibilityRole="button" className="min-h-toque justify-center pl-4">
        <Text className="text-base font-semibold text-sobre-acao underline">Desfazer</Text>
      </Pressable>
    </View>
  );
}

/* Círculo de marcar feito, de 44 px, à direita da linha (como no Homya): feito = cheio de tinta com o visto. */
export function Marcar({ feito, onPress, rotulo }: { feito: boolean; onPress: () => void; rotulo: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: feito }}
      accessibilityLabel={rotulo}
      className={`h-11 w-11 items-center justify-center rounded-full ${feito ? 'bg-acao' : 'border-2 border-borda hover:border-apagado'}`}
    >
      {feito ? <Check size={20} color={COR['sobre-acao']} strokeWidth={2.4} /> : null}
    </Pressable>
  );
}

/* Linha de passo: cartão branco de cantos 20, a faixa da cor do plano à esquerda, título e "Plano · tempo" embaixo, o marcar à direita.
   Feito: o círculo cheio e o título riscado. direita troca o marcar por outra peça (o "+250 ml" do hábito que se mede). */
export function Passo({
  titulo,
  detalhe,
  cor,
  feito,
  onMarcar,
  onAbrir,
  direita,
}: {
  titulo: string;
  detalhe?: string;
  cor: string;
  feito?: boolean;
  onMarcar?: () => void;
  onAbrir?: () => void;
  direita?: ReactNode;
}) {
  const texto = (
    <>
      <Text className={`text-base font-semibold ${feito ? 'text-apagado line-through' : 'text-texto'}`}>{titulo}</Text>
      {detalhe ? (
        <Text className="mt-0.5 text-sm text-apagado" numberOfLines={1}>
          {detalhe}
        </Text>
      ) : null}
    </>
  );
  return (
    <View className="mb-2 min-h-[68px] flex-row items-center gap-3 rounded-[20px] border border-linha bg-cartao py-3 pl-3.5 pr-3">
      <View className="w-1.5 self-stretch rounded-full" style={{ backgroundColor: cor }} />
      {onAbrir ? (
        <Pressable onPress={onAbrir} accessibilityRole="link" accessibilityLabel={`Abrir ${titulo}`} className="flex-1">
          {texto}
        </Pressable>
      ) : (
        <View className="flex-1">{texto}</View>
      )}
      {direita}
      {onMarcar ? <Marcar feito={!!feito} onPress={onMarcar} rotulo={`Marcar ${titulo} como feito`} /> : null}
    </View>
  );
}

/* A escada: barras que sobem. feitos em tinta, a atual em lima com contorno, as próximas apagadas. */
export function Escada({ total, feitos, atual, altura = 44, sobreCor }: { total: number; feitos: number; atual?: boolean; altura?: number; sobreCor?: boolean }) {
  return (
    <View className="flex-row items-end gap-1.5" style={{ height: altura }} accessibilityElementsHidden>
      {Array.from({ length: total }, (_, i) => {
        const h = `${Math.round(((i + 1) / total) * 100)}%` as const;
        const cls = i < feitos ? (sobreCor ? 'bg-sobre-lima' : 'bg-texto') : i === feitos && atual ? 'border-2 border-texto bg-lima' : sobreCor ? '' : 'bg-sup2';
        return <View key={i} className={`flex-1 rounded-md ${cls}`} style={{ height: h, ...(cls ? null : { backgroundColor: '#15140F2E' }) }} />;
      })}
    </View>
  );
}

/* O campo do assistente, no alto de toda aba: pílula de 48 px, o símbolo à esquerda, a sugestão da tela no meio, o microfone à direita.
   Um toque abre a Conversa já com a sugestão; o microfone também abre a Conversa (falar entra depois). */
export function CampoIA({ texto = 'Peça algo ao Nivo' }: { texto?: string }) {
  return (
    <Link href={{ pathname: '/conversa', params: { sugestao: texto.replace(/…$/, '') } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir a conversa com o Nivo"
        className="mb-4 h-12 flex-row items-center gap-2.5 rounded-full border border-linha bg-cartao pl-3 pr-1.5 hover:border-apagado active:opacity-80"
        style={{ boxShadow: '0 1px 2px #15140F0F, 0 6px 20px #15140F0A' }}
      >
        <Simbolo />
        <Text className="flex-1 text-base text-apagado" numberOfLines={1}>
          {texto}
        </Text>
        <View className="h-9 w-9 items-center justify-center">
          <Mic size={20} color={COR.texto} strokeWidth={2} />
        </View>
      </Pressable>
    </Link>
  );
}
