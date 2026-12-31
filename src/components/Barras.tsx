/* Barras: o gráfico do Nivo (31/12/2026; um só para o treino e os outros hábitos). Caderno: sem cartão, sem eixo e quase sem cor.
   As barras ficam no cinza do anel (3:1 sobre o papel); a que se destaca (recorde, hoje) fica em tinta com o quadradinho lima no alto,
   como o símbolo do Nivo. O valor aparece só sobre a destacada e a última; os rótulos, curtos, embaixo. alvo e media: uma linha
   tracejada fina (a meta em tinta, a média no cinza). Zero fica um traço baixo. Tocar numa barra mostra o valor dela (e a dica embaixo). O leitor de tela lê o rótulo do gráfico e a dica de cada barra. */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

export type ItemBarra = { rotulo: string; v: number; destaque?: boolean; dica?: string };

export function Barras({ itens, rotulo, altura = 140, alvo, media, fmt = v => String(v) }: {
  itens: ItemBarra[]; rotulo: string; altura?: number; alvo?: number; media?: number; fmt?: (v: number) => string;
}) {
  const [tocada, setTocada] = useState<number | null>(null);
  const max = Math.max(1, ...itens.map(x => x.v), alvo ?? 0, media ?? 0);
  const ultimo = itens.length - 1;
  const linha = (v: number, tipo: 'alvo' | 'media') => (
    <View
      pointerEvents="none"
      className={`absolute left-0 right-0 border-t border-dashed ${tipo === 'alvo' ? 'border-texto' : 'border-apagado'}`}
      style={{ bottom: 24 + (v / max) * altura }}
    />
  );
  return (
    <View accessibilityRole="image" accessibilityLabel={`${rotulo}. ${itens.map(x => x.dica ?? `${x.rotulo}: ${fmt(x.v)}`).join('; ')}`} className="mt-2">
      <View className="relative">
        <View className="flex-row items-end gap-1.5" style={{ height: altura + 46 }}>
          {itens.map((x, i) => {
            const h = Math.max(3, (x.v / max) * altura);
            const valor = tocada === null ? x.destaque || i === ultimo : tocada === i;
            return (
              <Pressable key={i} onPress={() => setTocada(tocada === i ? null : i)} accessibilityElementsHidden className="flex-1 items-center justify-end">
                {valor ? (
                  <Text numberOfLines={1} className={`mb-1 text-[13px] ${x.destaque ? 'font-semibold text-texto' : 'text-apagado'}`}>
                    {fmt(x.v)}
                  </Text>
                ) : null}
                {x.destaque ? <View className="mb-[3px] h-2 w-2 bg-lima" /> : null}
                <View className={`w-full max-w-[28px] rounded-t-[3px] ${x.destaque ? 'bg-texto' : 'bg-anel'}`} style={{ height: h }} />
                <Text numberOfLines={1} className="mt-1.5 h-[18px] text-xs text-apagado">
                  {x.rotulo}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {alvo ? linha(alvo, 'alvo') : null}
        {media ? linha(media, 'media') : null}
      </View>
      {tocada !== null && itens[tocada]?.dica ? <Text className="mt-1 text-[15px] text-apagado">{itens[tocada].dica}</Text> : null}
    </View>
  );
}
