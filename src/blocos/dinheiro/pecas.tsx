/* Peças das telas do dinheiro (frente 04), feitas só com as peças comuns de src/components/ui.tsx (Caderno: quase só texto).
   Nada aqui duplica peça comum: são combinações (valor em reais no campo, linha com valor à direita, o mês com setas). */
import { router, type Href } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Campo, Desfazer, Marca, Tela } from '../../components/ui';
import { COR } from '../../tema/cores';
import { useLoja04 } from './loja04';
import { lerValor, nomeDoMesComAno, noCampo, somarMeses } from './regras';

/* espera os dados do aparelho antes de montar a tela (os campos começam com o que está guardado) */
export function Pronta({ children, voltar = '/dinheiro' }: { children: () => ReactNode; voltar?: Href }) {
  const f04 = useLoja04();
  if (!f04.pronto) return <Tela voltar={voltar} estreito>{null}</Tela>;
  return <>{children()}</>;
}

/* campo de reais: a pessoa escreve "1.234,56" ou "80"; vazio = null. erro embaixo do campo. */
export function CampoValor({
  rotulo, valor, onValor, placeholder = '0,00', erro, vazioPode, autoFocus,
}: { rotulo: string; valor: number | null; onValor: (c: number | null) => void; placeholder?: string; erro?: string; vazioPode?: boolean; autoFocus?: boolean }) {
  const [t, setT] = useState(noCampo(valor));
  const invalido = t.trim() !== '' && lerValor(t) == null;
  return (
    <Campo
      rotulo={rotulo}
      value={t}
      onChangeText={x => {
        setT(x);
        const v = lerValor(x);
        /* vazio limpa o valor (o formulário barra o campo obrigatório); texto inválido não muda nada */
        if (v != null || !x.trim()) onValor(v);
      }}
      placeholder={placeholder}
      keyboardType="decimal-pad"
      autoFocus={autoFocus}
      erro={invalido ? 'Escreva só o valor, como 120 ou 89,90.' : erro}
    />
  );
}

/* linha de tela: o nome à esquerda, o valor em cinza à direita e a seta, quando abre algo. destaque = valor com o marca-texto;
   perigo = valor em vermelho (passou do limite). */
export function Linha({ texto, valor, href, onPress, destaque, perigo }: { texto: string; valor?: string; href?: Href; onPress?: () => void; destaque?: boolean; perigo?: boolean }) {
  const abre = href || onPress;
  const corpo = (
    <>
      <Text className="grow shrink-0 basis-auto max-w-[70%] text-[17px] text-texto" numberOfLines={1}>
        {texto}
      </Text>
      {valor ? <Text numberOfLines={1} className={`shrink text-right text-[17px] ${perigo ? 'text-perigo' : 'text-apagado'}`}>{destaque ? <Marca>{valor}</Marca> : valor}</Text> : null}
      {abre ? <ChevronRight size={18} color={COR.apagado} /> : null}
    </>
  );
  return abre ? (
    <Pressable accessibilityRole="button" onPress={onPress ?? (() => router.push(href!))} className="min-h-[48px] flex-row items-center gap-3 py-1.5 active:opacity-70">
      {corpo}
    </Pressable>
  ) : (
    <View className="min-h-[48px] flex-row items-center gap-3 py-1.5">{corpo}</View>
  );
}

/* o mês na linha de cima, com setas para o anterior e o seguinte */
export function Mes({ mes, hojeMes, onMes }: { mes: string; hojeMes: string; onMes: (m: string) => void }) {
  return (
    <View className="-ml-2.5 flex-row items-center">
      <Pressable onPress={() => onMes(somarMeses(mes, -1))} accessibilityRole="button" accessibilityLabel="Mês anterior" className="min-h-toque min-w-toque items-center justify-center">
        <ChevronLeft size={20} color={COR.apagado} />
      </Pressable>
      <Text className="text-[15px] text-apagado">{nomeDoMesComAno(mes, hojeMes).replace(/^./, c => c.toUpperCase())}</Text>
      <Pressable onPress={() => onMes(somarMeses(mes, 1))} accessibilityRole="button" accessibilityLabel="Mês seguinte" className="min-h-toque min-w-toque items-center justify-center">
        <ChevronRight size={20} color={COR.apagado} />
      </Pressable>
    </View>
  );
}

/* barra fina de quanto foi (3 px, sem caixa): cheia em tinta, passou em vermelho */
export function Barra({ parte, total }: { parte: number; total: number }) {
  const p = total > 0 ? Math.min(1, parte / total) : 0;
  return (
    <View className="mb-2 h-[3px] w-full rounded-full bg-fraco" accessibilityElementsHidden>
      <View className={`h-[3px] rounded-full ${parte > total ? 'bg-perigo' : 'bg-texto'}`} style={{ width: `${p * 100}%` }} />
    </View>
  );
}

/* texto pequeno de ajuda, em cinza (explica a conta em linguagem simples) */
export function Nota({ children }: { children: ReactNode }) {
  return <Text className="mb-3 mt-1 text-[15px] leading-[21px] text-apagado">{children}</Text>;
}

/* o Desfazer das telas: guarda o aviso e o que fazer para voltar */
export function useDesfazer() {
  const [d, setD] = useState<{ texto: string; voltar: () => void } | null>(null);
  const aviso = d ? <Desfazer texto={d.texto} onDesfazer={() => (d.voltar(), setD(null))} onFim={() => setD(null)} /> : null;
  return { avisar: (texto: string, voltar: () => void) => setD({ texto, voltar }), aviso };
}
