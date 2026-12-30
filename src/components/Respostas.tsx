/* Uma frase de "Como você está" com as 5 respostas (Nada, Pouco, Médio, Bastante, Muito) em círculos lado a lado, como no começo.
   Tocar na escolhida de novo tira a resposta (pular é sempre possível). Usada no começo (/comecar) e nas perguntas da área. */
import { Pressable, Text, View } from 'react-native';
import { RESPOSTAS } from '../dados/comoEsta';

export function Respostas({ frase, sobre, valor, onEscolher }: { frase: string; sobre?: string; valor: number | undefined; onEscolher: (i: number | undefined) => void }) {
  return (
    <View className="mt-6">
      {sobre ? <Text className="text-[15px] text-apagado">{sobre}</Text> : null}
      <Text className="mt-0.5 text-[19px] font-semibold leading-6 text-texto">{frase}</Text>
      <View className="mt-2 flex-row justify-between" accessibilityRole="radiogroup" accessibilityLabel={frase}>
        {RESPOSTAS.map((r, i) => {
          const ativa = valor === i;
          return (
            <Pressable
              key={r}
              accessibilityRole="radio"
              accessibilityLabel={r}
              accessibilityState={{ selected: ativa }}
              onPress={() => onEscolher(ativa ? undefined : i)}
              className="min-h-toque flex-1 items-center gap-1 active:opacity-70"
            >
              <View className={`h-7 w-7 rounded-full border-[1.5px] ${ativa ? 'border-texto bg-texto' : 'border-anel'}`} />
              <Text numberOfLines={1} className={`text-[12px] ${ativa ? 'font-bold text-texto' : 'text-apagado'}`}>
                {r}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
