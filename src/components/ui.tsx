/* As peças do Nivo, no tema Caderno (padrão oficial, Gus 24/12/2026): quase só texto. Nada de cartão, contorno ou sombra; a hierarquia
   vem do tamanho da letra, do peso e do espaço; o secundário fica em cinza; o único destaque é o marca-texto lima (Marca).
   Use estas antes de criar outra. Toque com pelo menos 44 px, campo com letra de 17 px.
   useLargo() diz se a tela é larga (computador: menu lateral).
   Tema Seda (frente 06, src/tema/aparencia.tsx): as mesmas peças, com variante de vidro quando useSeda() é verdade (cartão de vidro,
   linha com a faixa da área à esquerda e o check de 24 px à direita, campo do Nivo em pílula, menu de vidro). O layout das telas não muda:
   no Caderno, Cartao é só um grupo sem caixa. Peça nova diz o que vira no Seda. */
import { Link, router, type Href } from 'expo-router';
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Mic, Minus, Plus } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COR } from '../tema/cores';
import { corVar, useEscuro, useSeda, type CorArea } from '../tema/useCores';
import { useAparencia } from '../tema/aparencia';

export const LARGO = 900;
export const useLargo = () => useWindowDimensions().width >= LARGO;

/* O símbolo do Nivo: a escada de 3 degraus com o quadradinho lima no alto (aonde você quer chegar), em lima sobre um quadrado de
   tinta (Marcel, 26/12/2026, opção A "Escada e pingo lima": troca o N ao contrário). É também a marca do Nivo: onde ele fala, aparece
   este quadrado. No escuro, um fio em volta para o quadrado não sumir no fundo.
   Seda: o quadrado na cor escolhida, a escada em tinta (escuro) ou branca (claro): os nomes simbolo e sobre-simbolo trocam sozinhos. */
export function Simbolo({ tamanho = 22 }: { tamanho?: number }) {
  const escuro = useEscuro();
  const seda = useSeda();
  return (
    <View
      className={`items-center justify-center ${escuro && !seda ? 'border border-linha' : ''}`}
      style={{ width: tamanho, height: tamanho, borderRadius: Math.max(5, tamanho * 0.27), backgroundColor: COR.simbolo }}
    >
      <Svg width={tamanho * 0.74} height={tamanho * 0.74} viewBox="0 0 100 100" accessibilityElementsHidden>
        <Path d="M14 86V66h22V48h22V36h28v50z" fill={COR['sobre-simbolo']} />
        <Path d="M64 12h16v16H64z" fill={COR['sobre-simbolo']} />
      </Svg>
    </View>
  );
}

/* o nome escrito: "nivo" em Bricolage, com o quadradinho lima no lugar do pingo do i (cobre o pingo da letra) */
export function Logo({ tamanho = 26 }: { tamanho?: number }) {
  const pingo = Math.round(tamanho * 0.27);
  const letra = { fontSize: tamanho, lineHeight: Math.round(tamanho * 1.2) };
  return (
    <View className="flex-row items-center gap-2.5" accessibilityRole="header" accessibilityLabel="Nivo">
      <Simbolo tamanho={tamanho + 6} />
      <View className="flex-row" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text className="font-titulo font-bold text-texto" style={letra}>
          n
        </Text>
        <View>
          <Text className="font-titulo font-bold text-texto" style={letra}>
            i
          </Text>
          <View className="absolute self-center bg-lima" style={{ width: pingo, height: pingo, borderRadius: pingo * 0.25, top: tamanho * 0.12 }} />
        </View>
        <Text className="font-titulo font-bold text-texto" style={letra}>
          vo
        </Text>
      </View>
    </View>
  );
}

/* estreito: largura de leitura, mesmo no computador. direita: uma ação no alto, à direita (Editar). */
export function Tela({ children, voltar, estreito, direita }: { children: ReactNode; voltar?: Href; estreito?: boolean; direita?: ReactNode }) {
  const largo = useLargo();
  const seda = useSeda();
  return (
    <SafeAreaView edges={largo ? [] : ['top']} className="flex-1 bg-fundo">
      {seda ? <FundoSeda /> : null}
      <ScrollView
        className="flex-1"
        contentContainerClassName={`w-full ${estreito ? 'max-w-2xl' : 'max-w-6xl'} self-center pb-32 ${largo ? 'px-12 pt-10' : 'px-[26px] pt-2'}`}
        keyboardShouldPersistTaps="handled"
      >
        {voltar || direita ? (
          <View className="mb-2 h-12 flex-row items-center justify-between">
            {voltar ? <Voltar href={voltar} /> : <View />}
            {direita}
          </View>
        ) : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

function Voltar({ href }: { href: Href }) {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace(href))}
      className="-ml-2.5 min-h-toque min-w-toque items-center justify-center"
      accessibilityRole="link"
      accessibilityLabel="Voltar"
    >
      <ChevronLeft size={24} color={COR.texto} strokeWidth={2} />
    </Pressable>
  );
}

/* o título da aba: Bricolage 40 px. sobre: a linha cinza de cima ("Terça, 22 de dezembro", "● Área") */
export function Titulo({ children, sobre, ponto }: { children: ReactNode; sobre?: string; ponto?: CorArea }) {
  const seda = useSeda();
  /* nome longo (o de um objetivo, "Voltar a correr: 5 km em 8 semanas") em 32 px: em 40 px ele ocupava 3 ou 4 linhas no celular */
  const longo = typeof children === 'string' && children.length > 22;
  return (
    <View className="mb-3.5">
      {sobre ? (
        <View className="flex-row items-center gap-1.5">
          {ponto ? <Ponto cor={ponto} /> : null}
          <Text className="text-[15px] text-apagado">{sobre}</Text>
        </View>
      ) : null}
      <Text
        className={`mt-0.5 font-titulo font-bold tracking-tighter text-texto ${seda ? 'text-[32px] leading-[38px]' : longo ? 'text-[32px] leading-[36px]' : 'text-[40px] leading-[42px]'}`}
        accessibilityRole="header"
      >
        {children}
      </Text>
    </View>
  );
}

/* a frase grande que responde a pergunta da tela, no lugar do cartão principal: Bricolage 26 px.
   Seda: 22 px dentro do cartão principal (a tela põe a frase num Cartao), com a barra de 6 px quando há barra (0 a 1). */
export function Frase({ children, barra }: { children: ReactNode; barra?: number }) {
  const seda = useSeda();
  if (seda)
    return (
      <View className={barra !== undefined ? 'mb-1' : 'mb-4'}>
        <Text className="font-titulo text-[22px] font-semibold leading-[28px] tracking-tight text-texto">{children}</Text>
        {barra !== undefined ? (
          <View className="mt-3 h-1.5 overflow-hidden rounded-full bg-fraco" accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(barra * 100) }}>
            <View className="h-full rounded-full bg-texto" style={{ width: `${Math.max(0, Math.min(1, barra)) * 100}%` }} />
          </View>
        ) : null}
      </View>
    );
  return <Text className="mb-6 font-titulo text-[26px] font-semibold leading-[30px] tracking-tight text-texto">{children}</Text>;
}

/* O marca-texto lima, o único destaque: no claro, uma faixa atrás da palavra (60% a 96% da altura) com o texto em tinta;
   no escuro, a palavra em lima. Só no que avança ou foi escolhido. Vai dentro de um Text.
   Seda: a cor escolhida entra no lugar do lima (no claro, a faixa é a cor forte a 24%: o nome marca). */
export function Marca({ children }: { children: ReactNode }) {
  const escuro = useEscuro();
  if (escuro) return <Text style={{ color: COR.lima }}>{children}</Text>;
  const web = Platform.OS === 'web';
  return (
    <Text
      style={
        web
          ? ({ backgroundImage: `linear-gradient(transparent 60%, ${COR.marca} 60%, ${COR.marca} 96%, transparent 96%)`, paddingHorizontal: 2 } as object)
          : { backgroundColor: COR.marca }
      }
    >
      {children}
    </Text>
  );
}

/* o ponto de 8 px com a cor da área */
export function Ponto({ cor }: { cor?: CorArea }) {
  return <View className="h-2 w-2 rounded-full" style={{ backgroundColor: corVar(cor) }} />;
}

/* rótulo de grupo (14 px cinza), com o ponto da área quando é um grupo de área ("● Estudo") */
export function Secao({ children, ponto }: { children: ReactNode; ponto?: CorArea }) {
  const seda = useSeda();
  /* Seda: o nome do grupo em 15 px no peso 600, sem o ponto (a cor vai na faixa de cada linha) */
  if (seda)
    return (
      <View className="mb-1 mt-1 min-h-[24px] flex-row items-center">
        <Text className="text-[15px] font-semibold text-texto" accessibilityRole="header">
          {children}
        </Text>
      </View>
    );
  return (
    <View className="mb-1 mt-5 flex-row items-center gap-1.5">
      {ponto ? <Ponto cor={ponto} /> : null}
      <Text className="text-sm text-apagado">{children}</Text>
    </View>
  );
}

/* Ação: texto em negrito numa pílula de contorno fino (1,5 px de tinta, sem fundo), 44 px: com seta ("Mudar com o Nivo →") quando leva a
   outra tela (href, ou ir quando o onPress navega), com + quando cria, só o texto quando faz algo ali mesmo (Pausar).
   O contorno é o sinal de botão (Marcel, 28/12/2026: o texto em negrito, e depois sublinhado, ainda parecia título).
   destaque = com o marca-texto; perigo = apagar, com o texto e o contorno em vermelho. */
export const CONTORNO = 'rounded-full border-[1.5px] border-texto px-4';
export function Acao({ children, onPress, href, mais, destaque, perigo, ir }: { children: string; onPress?: () => void; href?: Href; mais?: boolean; destaque?: boolean; perigo?: boolean; ir?: boolean }) {
  const corpo = (
    <Pressable
      onPress={onPress}
      accessibilityRole={href ? 'link' : 'button'}
      style={perigo ? { borderColor: COR.perigo } : undefined}
      className={`my-1 min-h-toque flex-row items-center gap-2 self-start active:opacity-70 ${CONTORNO}`}
    >
      {mais ? <Plus size={20} color={COR.texto} strokeWidth={2} /> : null}
      <Text className={`text-lg font-bold ${perigo ? 'text-perigo' : 'text-texto'}`}>{destaque ? <Marca>{children}</Marca> : children}</Text>
      {mais || !(href || ir) ? null : <ArrowRight size={20} color={COR.texto} strokeWidth={2} />}
    </Pressable>
  );
  return href ? (
    <Link href={href} asChild>
      {corpo}
    </Link>
  ) : (
    corpo
  );
}

/* Botão cheio: só no passo final de um fluxo (Continuar, Começar este plano). Pílula de 54 px de tinta.
   tipo secundario = a outra saída, com o contorno fino ("Mudar algo"). */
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
  const principal = tipo === 'principal';
  const corpo = (
    <Pressable
      className={`min-h-[54px] items-center justify-center rounded-full px-7 py-3 ${principal ? (desligado ? 'bg-fraco' : 'bg-acao active:opacity-80') : `active:opacity-70 ${CONTORNO}`}`}
      onPress={desligado ? undefined : onPress}
      disabled={desligado}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!desligado }}
    >
      <Text className={`text-center text-[17px] font-semibold ${principal ? (desligado ? 'text-apagado' : 'text-sobre-acao') : 'text-texto'}`}>{children}</Text>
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

/* Escolha numa lista de opções: linha de 20 px; a escolhida em negrito, com o marca-texto e o check */
export function Escolha({ children, ativa, onPress, ponto }: { children: string; ativa?: boolean; onPress: () => void; ponto?: CorArea }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: !!ativa }}
      className="min-h-[52px] flex-row items-center justify-between active:opacity-70"
    >
      <View className="flex-row items-center gap-2.5">
        {ponto ? <View className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: corVar(ponto) }} /> : null}
        <Text className={`text-xl ${ativa ? 'font-bold text-texto' : 'text-texto'}`}>{ativa ? <Marca>{children}</Marca> : children}</Text>
      </View>
      {ativa ? <Check size={20} color={COR.texto} strokeWidth={2.4} /> : null}
    </Pressable>
  );
}

/* opção curta que liga e desliga, lado a lado (unidade de um hábito): texto; a escolhida em negrito com o marca-texto */
export function Ficha({ children, ativa, onPress }: { children: string; ativa?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!ativa }} className="min-h-toque justify-center px-1 active:opacity-70">
      <Text className={`text-lg ${ativa ? 'font-bold text-texto' : 'text-texto'}`}>{ativa ? <Marca>{children}</Marca> : children}</Text>
    </Pressable>
  );
}

/* Campo de texto: letra de 17 px e 44 px de toque, com rótulo em cima. Sem caixa: o fundo suave do círculo vazio. */
export function Campo({ rotulo, multilinha, erro, ...props }: TextInputProps & { rotulo: string; multilinha?: boolean; erro?: string }) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-[15px] text-apagado">{rotulo}</Text>
      <TextInput
        placeholderTextColor={COR.apagado}
        multiline={multilinha}
        accessibilityLabel={rotulo}
        className={`min-h-[52px] rounded-2xl bg-fraco px-4 py-3 text-texto ${multilinha ? 'min-h-[110px]' : ''}`}
        style={[{ fontSize: 17 }, multilinha ? { textAlignVertical: 'top' } : null]}
        {...props}
      />
      {erro ? <Text className="mt-1.5 text-[15px] text-perigo">{erro}</Text> : null}
    </View>
  );
}

/* Aviso curto, em texto: erro (perigo) ou confirmação. */
export function Aviso({ children, tipo = 'erro' }: { children: ReactNode; tipo?: 'erro' | 'ok' }) {
  return <Text className={`mb-4 text-base ${tipo === 'erro' ? 'text-perigo' : 'text-texto'}`}>{children}</Text>;
}

/* Confirmar antes de apagar o que leva muita coisa junto (uma conversa, um plano; Marcel, 27/12/2026): no lugar, sem janela,
   a pergunta, o que some e o que fica, "Apagar…" em vermelho e "Cancelar". Depois de apagar, ainda vem o Desfazer.
   No Seda, fica no mesmo cartão da linha. */
export function Confirmar({ titulo, texto, sim, onSim, onNao }: { titulo: string; texto: string; sim: string; onSim: () => void; onNao: () => void }) {
  return (
    <View className="mb-2 mt-1" accessibilityLiveRegion="polite">
      <Text className="text-[17px] font-semibold text-texto">{titulo}</Text>
      <Text className="mt-1 text-[15px] leading-[22px] text-apagado">{texto}</Text>
      <View className="mt-1 flex-row flex-wrap gap-x-6">
        <Acao perigo onPress={onSim}>
          {sim}
        </Acao>
        <Acao onPress={onNao}>Cancelar</Acao>
      </View>
    </View>
  );
}

/* Aviso de baixo com Desfazer (no lugar de perguntar "tem certeza?"). Some sozinho em 5 s. */
export function Desfazer({ texto, onDesfazer, onFim }: { texto: string; onDesfazer: () => void; onFim: () => void }) {
  useEffect(() => {
    const t = setTimeout(onFim, 5000);
    return () => clearTimeout(t);
  }, [onFim]);
  return (
    <View className="absolute bottom-24 left-5 right-5 flex-row items-center justify-between self-center rounded-full bg-acao py-2 pl-6 pr-3" style={{ maxWidth: 560 }}>
      <Text className="flex-1 text-base text-sobre-acao">{texto}</Text>
      <Pressable onPress={onDesfazer} accessibilityRole="button" className="min-h-toque justify-center px-3">
        <Text className="text-base font-bold text-sobre-acao">Desfazer</Text>
      </Pressable>
    </View>
  );
}

/* Um recado curto embaixo, no mesmo lugar do Desfazer, que some sozinho em 4 s (Roda da Vida: "Saúde subiu para 8") */
export function Recado({ texto, onFim }: { texto: string; onFim: () => void }) {
  useEffect(() => {
    const t = setTimeout(onFim, 4000);
    return () => clearTimeout(t);
  }, [onFim]);
  return (
    <View accessibilityLiveRegion="polite" className="absolute bottom-24 left-5 right-5 self-center rounded-full bg-acao px-6 py-3" style={{ maxWidth: 560 }}>
      <Text className="text-base text-sobre-acao">{texto}</Text>
    </View>
  );
}

/* O círculo de marcar, de 44 px, à direita: cheio e suave, com um anel fino de 3:1 (Marcel, 26/12/2026), para se ver que se toca.
   Feito = cheio de tinta com o check. */
export function Marcar({ feito, onPress, rotulo }: { feito: boolean; onPress: () => void; rotulo: string }) {
  const seda = useSeda();
  /* Seda: check de 24 px (anel de 1,5 px no cinza do secundário, 3:1) dentro do toque de 44 px; feito = cheio na cor do texto */
  if (seda)
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: feito }}
        aria-checked={feito}
        accessibilityLabel={rotulo}
        className="-mr-2.5 h-11 w-11 items-center justify-center active:opacity-70"
      >
        <View className={`h-6 w-6 items-center justify-center rounded-full ${feito ? 'bg-acao' : 'border-[1.5px] border-anel'}`}>
          {feito ? <Check size={15} color={COR['sobre-acao']} strokeWidth={2.6} /> : null}
        </View>
      </Pressable>
    );
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: feito }}
      aria-checked={feito}
      accessibilityLabel={rotulo}
      className={`h-11 w-11 items-center justify-center rounded-full ${feito ? 'bg-acao' : 'border-[1.5px] border-anel bg-fraco active:opacity-70'}`}
    >
      {feito ? <Check size={20} color={COR['sobre-acao']} strokeWidth={2.4} /> : null}
    </Pressable>
  );
}

/* Item de lista: o título (18 px) e, embaixo, uma linha cinza (15 px) com o ponto da área e o detalhe. O marcar fica à direita.
   Feito: título riscado em cinza. direita: outra peça antes do marcar (o "+250 ml" do hábito que se mede, o "Hoje"). */
export function Item({
  titulo,
  detalhe,
  ponto,
  feito,
  onMarcar,
  onAbrir,
  direita,
}: {
  titulo: string;
  detalhe?: string;
  ponto?: CorArea;
  feito?: boolean;
  onMarcar?: () => void;
  onAbrir?: () => void;
  direita?: ReactNode;
}) {
  const seda = useSeda();
  const doCartao = useContext(CorDoCartao);
  if (seda)
    return (
      <LinhaSeda
        titulo={titulo}
        detalhe={detalhe}
        cor={ponto ?? doCartao}
        feito={feito}
        onAbrir={onAbrir}
        direita={
          <>
            {direita}
            {onMarcar ? <Marcar feito={!!feito} onPress={onMarcar} rotulo={`Marcar ${titulo} como feito`} /> : null}
          </>
        }
      />
    );
  const texto = (
    <>
      <Text className={`text-lg font-semibold ${feito ? 'text-apagado line-through' : 'text-texto'}`}>{titulo}</Text>
      {detalhe ? (
        <View className="mt-0.5 flex-row items-center gap-1.5">
          {ponto ? <Ponto cor={ponto} /> : null}
          <Text className="flex-1 text-[15px] text-apagado" numberOfLines={1}>
            {detalhe}
          </Text>
        </View>
      ) : null}
    </>
  );
  return (
    <View className="min-h-[68px] flex-row items-center gap-3 py-3">
      {onAbrir ? (
        <Pressable onPress={onAbrir} accessibilityRole="link" accessibilityLabel={`Abrir ${titulo}`} className="flex-1 active:opacity-70">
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

/* Uma pequena ação de texto ao lado do item ("+250 ml", "Hoje"): 44 px de toque, negrito */
export function Pequena({ children, onPress, rotulo }: { children: string; onPress: () => void; rotulo: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={rotulo} className="min-h-toque min-w-toque items-center justify-center px-1 active:opacity-70">
      <Text className="text-base font-bold text-texto">{children}</Text>
    </Pressable>
  );
}

/* Ligar e desligar (como nos Ajustes do iPhone, no Caderno: sem caixa): o nome à esquerda e a chave à direita, em tinta quando ligada.
   A linha toda é o toque (44 px). Curadoria, 27/12/2026: no lugar de duas linhas "Avisar" e "Não avisar". */
export function Chave({ children, ligada, onPress }: { children: string; ligada: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="switch" accessibilityState={{ checked: ligada }} className="min-h-[52px] flex-row items-center justify-between gap-3 active:opacity-70">
      <Text className="flex-1 text-[17px] text-texto">{children}</Text>
      <View className={`h-[31px] w-[51px] justify-center rounded-full px-[2px] ${ligada ? 'items-end bg-acao' : 'items-start border-[1.5px] border-anel bg-fraco'}`}>
        <View className={`h-[27px] w-[27px] rounded-full ${ligada ? 'bg-sobre-acao' : 'bg-apagado'}`} />
      </View>
    </Pressable>
  );
}

/* O − e o + de mudar um número (semanas, dias): círculo de 44 px com o anel de 3:1, o mesmo do "−" do hábito */
export function Redondo({ sinal, onPress, rotulo }: { sinal: 'mais' | 'menos'; onPress: () => void; rotulo: string }) {
  const I = sinal === 'mais' ? Plus : Minus;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={rotulo} className="h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-anel active:opacity-70">
      <I size={20} color={COR.texto} strokeWidth={2} />
    </Pressable>
  );
}

/* Cabeçalho de bloco de uma área: título em Bricolage 22 px e o + à direita (cria ali) */
export function BlocoCab({ titulo, novo }: { titulo: string; novo?: Href }) {
  const seda = useSeda();
  return (
    <View className="h-11 flex-row items-center justify-between">
      <Text className={seda ? 'text-[15px] font-semibold text-texto' : 'font-titulo text-[22px] font-bold tracking-tight text-texto'} accessibilityRole="header">
        {titulo}
      </Text>
      {novo ? (
        <Link href={novo} asChild>
          <Pressable accessibilityRole="button" accessibilityLabel={`Novo em ${titulo}`} className="-mr-2.5 min-h-toque min-w-toque items-center justify-center active:opacity-70">
            <Plus size={22} color={COR.texto} strokeWidth={2} />
          </Pressable>
        </Link>
      ) : null}
    </View>
  );
}

/* Linha de bloco: o nome à esquerda e o estado em cinza à direita (17 px). destaque = estado com o marca-texto ("em dia").
   onPress: abre algo na mesma tela (uma tela dos passos do plano), com o mesmo › do href. ponto: a cor da área antes do nome
   (a lista de todos os planos, a de conversas); no Seda, vira a faixa. */
export function LinhaBloco({ nome, estado, href, destaque, onPress, ponto }: { nome: string; estado?: string; href?: Href; destaque?: boolean; onPress?: () => void; ponto?: CorArea }) {
  const seda = useSeda();
  const cor = useContext(CorDoCartao);
  if (seda)
    return (
      <LinhaSeda
        titulo={nome}
        cor={ponto ?? cor}
        onAbrir={onPress ?? (href ? () => router.push(href) : undefined)}
        direita={estado ? <Text className="ml-2 text-[14px] text-apagado">{destaque ? <Marca>{estado}</Marca> : estado}</Text> : null}
      />
    );
  const corpo = (
    <View className="min-h-toque flex-row items-center justify-between gap-3 py-1.5">
      {ponto ? <Ponto cor={ponto} /> : null}
      {/* o nome quebra em até 2 linhas e o estado fica inteiro (até metade da linha): antes o nome não encolhia e o estado virava
         "a…", e o › diminuía (layout, 31/12/2026) */}
      <Text className="flex-1 text-[17px] leading-[22px] text-texto" numberOfLines={2}>
        {nome}
      </Text>
      {estado ? <Text className="max-w-[50%] shrink-0 text-right text-[17px] text-apagado" numberOfLines={1}>{destaque ? <Marca>{estado}</Marca> : estado}</Text> : null}
      {href || onPress ? <View className="shrink-0"><ChevronRight size={18} color={COR.apagado} strokeWidth={2} /></View> : null}
    </View>
  );
  if (onPress)
    return (
      <Pressable onPress={onPress} accessibilityRole="button" className="active:opacity-70">
        {corpo}
      </Pressable>
    );
  return href ? (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" className="active:opacity-70">
        {corpo}
      </Pressable>
    </Link>
  ) : (
    corpo
  );
}

/* Abrir: um grupo recolhido numa linha (como os detalhes da Ajuda do iPhone): o nome, um resumo em cinza à direita e a seta que gira.
   Um toque mostra o que está dentro, ali mesmo; outro recolhe. Para o que nem todo mundo quer ver (o que tem num plano, a área, os
   detalhes do que o Nivo vai criar). Seda: a mesma linha, o texto em 15 px como a LinhaSeda. */
export function Abrir({ nome, resumo, children, aberto: inicio = false }: { nome: string; resumo?: string; children: ReactNode; aberto?: boolean }) {
  const [aberto, setAberto] = useState(inicio);
  return (
    <View>
      <Pressable
        onPress={() => setAberto(a => !a)}
        accessibilityRole="button"
        accessibilityState={{ expanded: aberto }}
        accessibilityLabel={resumo ? `${nome}, ${resumo}` : nome}
        className="min-h-toque flex-row items-center gap-3 py-1.5 active:opacity-70"
      >
        <Text className="shrink-0 text-[17px] text-texto">{nome}</Text>
        <Text className="flex-1 text-right text-[17px] text-apagado" numberOfLines={1}>
          {resumo ?? ''}
        </Text>
        <View style={{ transform: [{ rotate: aberto ? '180deg' : '0deg' }] }}>
          <ChevronDown size={18} color={COR.apagado} strokeWidth={2} />
        </View>
      </Pressable>
      {aberto ? <View className="pb-2">{children}</View> : null}
    </View>
  );
}

/* O assistente na primeira linha de toda tela (Caderno): uma linha de 48 px, sem caixa: o quadradinho lima à esquerda, a sugestão da
   tela em cinza ("Pergunte ao Nivo…") e o microfone à direita. Um toque abre a conversa com o Nivo já com a sugestão.
   area: a conversa já sabe de qual área a pessoa veio (o plano novo nasce nela). */
export function CampoIA({ texto = 'Pergunte ao Nivo', area }: { texto?: string; area?: string }) {
  const seda = useSeda();
  return (
    <Link href={{ pathname: '/conversa', params: { sugestao: texto.replace(/…$/, ''), ...(area ? { area } : null) } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir a conversa com o Nivo"
        /* Seda: pílula de vidro de 44 px */
        className={`mb-4 flex-row items-center gap-2.5 active:opacity-70 ${seda ? 'mt-1 h-11 rounded-full border border-vidro-borda bg-vidro pl-3 pr-3.5' : 'h-12'}`}
        style={seda ? vidroWeb(20) : undefined}
      >
        <Simbolo />
        <Text className={`flex-1 text-apagado ${seda ? 'text-[15px]' : 'text-[17px]'}`} numberOfLines={1}>
          {texto}
        </Text>
        <View className={`h-11 w-11 items-center justify-center ${seda ? '-mr-3' : '-mr-2.5'}`}>
          <Mic size={20} color={COR.apagado} strokeWidth={2} />
        </View>
      </Pressable>
    </Link>
  );
}

/* ---------- Seda (frente 06): as variantes de vidro. No Caderno, Cartao é só um grupo sem caixa. ---------- */

/* o desfoque do vidro só existe na web (no celular, o vidro fica com a cor meio transparente, como no Homya no Android) */
export const vidroWeb = (px: number) =>
  Platform.OS === 'web' ? ({ backdropFilter: `blur(${px}px)`, WebkitBackdropFilter: `blur(${px}px)` } as object) : undefined;

/* a cor da área do cartão, para a faixa das linhas dentro dele (Item e LinhaBloco leem daqui) */
const CorDoCartao = createContext<CorArea | undefined>(undefined);

/* Cartão: um grupo de linhas (as de uma área no Hoje, um bloco da área, o cartão principal com a frase).
   Caderno: sem caixa, só o grupo (o layout fica como era). Seda: cartão de vidro (raio 19, recheio 14×16, borda com a de cima mais
   clara, 12 px entre cartões). cor: a cor da área, que vira a faixa de cada linha de dentro. */
export function Cartao({ children, cor, className = '' }: { children: ReactNode; cor?: CorArea; className?: string }) {
  const seda = useSeda();
  return (
    <CorDoCartao.Provider value={cor}>
      {seda ? (
        <View
          className={`mb-3 rounded-[19px] border border-vidro-borda bg-vidro px-4 py-3.5 ${className}`}
          style={[{ borderTopColor: COR['vidro-topo'] }, vidroWeb(22)]}
        >
          {children}
        </View>
      ) : (
        <View className={className}>{children}</View>
      )}
    </CorDoCartao.Provider>
  );
}

/* A linha do Seda (LinhaAgenda do Homya): faixa de 3 px na cor da área à esquerda, título 16 px peso 500, detalhe 13 px cinza e, à
   direita, o que vier (o check de 24 px, um estado, um "+250 ml"). Feito: título riscado em cinza. Só é usada pelas peças acima. */
function LinhaSeda({ titulo, detalhe, cor, feito, onAbrir, direita }: { titulo: string; detalhe?: string; cor?: CorArea; feito?: boolean; onAbrir?: () => void; direita?: ReactNode }) {
  const texto = (
    <View className="flex-1 justify-center">
      <Text className={`text-[16px] font-medium ${feito ? 'text-apagado line-through' : 'text-texto'}`}>{titulo}</Text>
      {detalhe ? (
        <Text className="mt-0.5 text-[13px] text-apagado" numberOfLines={1}>
          {detalhe}
        </Text>
      ) : null}
    </View>
  );
  return (
    <View className="min-h-[56px] flex-row items-stretch gap-3 py-2">
      <View className="w-[3px] rounded-full" style={{ backgroundColor: corVar(cor) }} />
      {onAbrir ? (
        <Pressable onPress={onAbrir} accessibilityRole="link" accessibilityLabel={`Abrir ${titulo}`} className="flex-1 flex-row active:opacity-70">
          {texto}
        </Pressable>
      ) : (
        texto
      )}
      <View className="flex-row items-center">{direita}</View>
    </View>
  );
}

/* o papel de parede Vidro do Seda, na cor e no fundo escolhidos, parado atrás da tela e alinhado ao alto */
const FUNDOS_SEDA = {
  escuro: {
    verde: require('../../assets/fundos/vidro-verde.jpg'),
    azul: require('../../assets/fundos/vidro-azul.jpg'),
    ambar: require('../../assets/fundos/vidro-ambar.jpg'),
    ametista: require('../../assets/fundos/vidro-ametista.jpg'),
  },
  claro: {
    verde: require('../../assets/fundos/vidro-claro-verde.jpg'),
    azul: require('../../assets/fundos/vidro-claro-azul.jpg'),
    ambar: require('../../assets/fundos/vidro-claro-ambar.jpg'),
    ametista: require('../../assets/fundos/vidro-claro-ametista.jpg'),
  },
} as const;
export function FundoSeda() {
  const { escuro, cor, linho } = useAparencia();
  /* o Linho não tem foto: só o papel */
  if (linho) return <View pointerEvents="none" className="absolute inset-0 bg-fundo" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
  /* a foto é 1:2 (887 × 1774): cobre a tela toda; no celular, a tela inteira; no computador, a largura, presa no alto */
  const { width, height } = useWindowDimensions();
  const alta = Math.max(height, width * 2);
  const larga = Math.max(width, alta / 2);
  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden bg-fundo" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image
        source={FUNDOS_SEDA[escuro ? 'escuro' : 'claro'][cor]}
        resizeMode="cover"
        style={{ position: 'absolute', top: 0, left: (width - larga) / 2, width: larga, height: alta }}
      />
    </View>
  );
}
