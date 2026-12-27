/* A casca das telas em passos (como o começo, /comecar): o alto com voltar (ou fechar), "N de M" no meio e uma saída discreta
   à direita; o título grande em Bricolage 40 px e a frase em cinza; o botão cheio no fim de cada passo. Usada no plano feito à mão
   (/plano/editar, Marcel 27/12/2026: "como um onboarding de telas, enxuto mas completo se quiser"). */
import { ChevronLeft, X } from 'lucide-react-native';
import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COR } from '../tema/cores';
import { useLargo } from './ui';

export function TelaDePassos({
  children,
  onVoltar,
  fechar,
  contador,
  direita,
  embaixo,
}: {
  children: ReactNode;
  onVoltar: () => void;
  /* fechar = o primeiro passo: o X no lugar da seta (sai da tela) */
  fechar?: boolean;
  contador?: string;
  direita?: { texto: string; onPress: () => void };
  /* o que fica por cima, embaixo da tela (o aviso com Desfazer) */
  embaixo?: ReactNode;
}) {
  const largo = useLargo();
  const I = fechar ? X : ChevronLeft;
  return (
    <SafeAreaView edges={largo ? [] : ['top', 'bottom']} className="flex-1 bg-fundo">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName={`w-full max-w-2xl self-center pb-16 ${largo ? 'px-12 pt-10' : 'px-[26px] pt-2'}`}>
          <View className="mb-4 h-12 flex-row items-center justify-between">
            <Pressable onPress={onVoltar} accessibilityRole="button" accessibilityLabel={fechar ? 'Fechar' : 'Voltar'} className="-ml-2.5 min-h-toque min-w-toque items-center justify-center">
              <I size={24} color={COR.texto} strokeWidth={2} />
            </Pressable>
            <Text className="text-[15px] text-apagado">{contador ?? ''}</Text>
            {direita ? (
              <Pressable onPress={direita.onPress} accessibilityRole="button" className="-mr-2 min-h-toque min-w-toque items-center justify-center px-2">
                <Text className="text-[17px] text-apagado">{direita.texto}</Text>
              </Pressable>
            ) : (
              <View className="min-w-toque" />
            )}
          </View>
          {children}
        </ScrollView>
        {embaixo}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* o título do passo (uma pergunta) e, se houver, a frase que explica, em cinza */
export function TituloPasso({ children, frase }: { children: string; frase?: string }) {
  return (
    <View className="mb-4">
      <Text accessibilityRole="header" className="font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">
        {children}
      </Text>
      {frase ? <Text className="mt-3 text-[17px] leading-6 text-apagado">{frase}</Text> : null}
    </View>
  );
}
