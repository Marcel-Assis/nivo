/* Sua semana (Marcel, 28/12/2026; prints aprovados): o recap em 4 telas que se passam com um toque, como nos stories. O resultado,
   a constância, o que mais andou em cada área e a próxima semana; a última tem Compartilhar (o cartão em /compartilhar).
   Toque à direita passa, à esquerda volta; o X fecha. Sem culpa: só "N a mais que na semana passada", nunca "a menos". */
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Acao, Botao, Marca, Ponto } from '../components/ui';
import { nomeDoDia } from '../compartilhar/Cartao';
import { periodo } from '../compartilhar/contas';
import { useRecap } from '../compartilhar/usar';
import { pedidoRevisao, semanaDo } from '../assistente/revisao';
import { semanaDoPlano } from '../dados/constancia';
import { hoje } from '../dados/datas';
import { useLoja, visivel } from '../dados/loja';
import { COR } from '../tema/cores';

const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

export default function Semana() {
  const r = useRecap();
  const { planos, feitos, registros } = useLoja();
  const [i, setI] = useState(0);
  const { width: largura } = useWindowDimensions();
  const dia = hoje();
  const plano = planos.find(p => p.status === 'ativo' && visivel(p) && !p.juntar);
  const fechar = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const pct = r.previstos ? Math.round((r.feitos / r.previstos) * 100) : 0;
  const max = Math.max(1, ...r.dias.map(d => d.feitos));
  const rotulo = 'text-[13px] font-bold uppercase tracking-widest text-apagado';
  const grande = 'font-titulo font-bold tracking-tighter text-texto';

  const telas: ReactNode[] = [
    <>
      <Text className={rotulo}>{periodo(r.de, r.ate)}</Text>
      <Text className={`mt-4 text-[48px] leading-[50px] ${grande}`}>
        Sua semana{'\n'}no <Marca>Nivo</Marca>
      </Text>
      <Text className="mt-6 text-[19px] leading-7 text-apagado">
        {r.feitos ? (
          <>
            Você fez <Text className="font-bold text-texto">{r.feitos === 1 ? '1 passo' : `${r.feitos} passos`}</Text>
            {r.previstos ? ` dos ${r.previstos} que combinou com você mesmo.` : '.'}
          </>
        ) : (
          'Uma semana sem passos não zera nada. O que conta é voltar.'
        )}
      </Text>
      {r.previstos ? (
        <Text className={`mt-14 text-[160px] leading-[150px] ${grande}`} accessibilityLabel={`${pct} por cento`}>
          {pct}
          <Text className="text-[64px]">%</Text>
        </Text>
      ) : null}
      {r.feitos > r.antes && r.antes > 0 ? <Text className="mt-2 text-[17px] text-apagado">{r.feitos - r.antes} a mais que na semana passada</Text> : null}
    </>,
    <>
      <Text className={rotulo}>Constância</Text>
      <Text className={`mt-4 text-[44px] leading-[46px] ${grande}`}>
        <Marca>{`${r.comFeito} de 7`}</Marca> dias{'\n'}em movimento
      </Text>
      <View className="mt-12 h-[130px] flex-row items-end gap-2" accessibilityElementsHidden>
        {r.dias.map((d, j) => (
          <View key={d.dia} className="flex-1 items-center gap-1.5">
            <View
              className={`w-full rounded-lg ${d.dia === r.melhor ? 'bg-lima' : d.feitos ? 'bg-texto' : 'bg-fraco'}`}
              style={{ height: Math.max(8, (d.feitos / max) * 110) }}
            />
            <Text className="text-[11px] font-bold text-apagado">{LETRAS[j]}</Text>
          </View>
        ))}
      </View>
      {r.melhor ? (
        <>
          <Text className="mt-10 font-titulo text-[24px] font-bold tracking-tight text-texto">
            {nomeDoDia(r.melhor)[0].toUpperCase() + nomeDoDia(r.melhor).slice(1)} foi o seu dia
          </Text>
          <Text className="mt-1.5 text-[17px] leading-6 text-apagado">
            {(() => {
              const n = r.dias.find(d => d.dia === r.melhor)!.feitos;
              return n === 1 ? '1 passo.' : `${n} passos.`;
            })()}
          </Text>
        </>
      ) : null}
      {r.comFeito < 7 ? <Text className="mt-5 text-[17px] leading-6 text-apagado">Um dia sem nada não zera nada. O plano segue igual.</Text> : null}
    </>,
    ...(r.destaques.length
      ? [
          <>
            <Text className={rotulo}>Destaques</Text>
            <Text className={`mt-4 text-[40px] leading-[42px] ${grande}`}>
              O que mais <Marca>andou</Marca>
            </Text>
            <View className="mt-8">
              {r.destaques.map(d => (
                <View key={d.habito} className="mb-6">
                  <View className="flex-row items-center gap-1.5">
                    {d.area ? <Ponto cor={d.area.cor} /> : null}
                    <Text className="text-[15px] text-apagado">{d.area?.nome ?? d.habito}</Text>
                  </View>
                  <Text className={`text-[56px] leading-[60px] ${grande}`}>{d.total}</Text>
                  <Text className="text-[16px] text-apagado">{d.habito}</Text>
                </View>
              ))}
            </View>
          </>,
        ]
      : []),
    <>
      <Text className={rotulo}>Próxima semana</Text>
      {plano ? (
        <>
          <Text className={`mt-4 text-[40px] leading-[44px] ${grande}`}>
            Semana {Math.min(plano.semanas, semanaDoPlano(plano, dia) + (r.ate < dia ? 0 : 1))}
            {'\n'}de {plano.semanas} do plano{'\n'}
            <Marca>{plano.nome}</Marca>
          </Text>
          <Text className="mb-5 mt-6 text-[19px] leading-7 text-apagado">Quer mudar algo para caber melhor na sua semana? O Nivo ajusta com você.</Text>
          <Acao ir onPress={() => router.push({ pathname: '/conversa', params: { texto: pedidoRevisao(plano, semanaDo(plano, feitos, registros)) } })}>
            Ajustar com o Nivo
          </Acao>
        </>
      ) : (
        <Text className={`mt-4 text-[40px] leading-[44px] ${grande}`}>
          Um degrau{'\n'}de cada <Marca>vez</Marca>
        </Text>
      )}
    </>,
  ];
  const ultima = i === telas.length - 1;
  const ir = (n: number) => setI(Math.max(0, Math.min(telas.length - 1, n)));

  return (
    <SafeAreaView className="flex-1 bg-fundo">
      <View className="w-full max-w-2xl flex-1 self-center">
        <View className="flex-row gap-1 px-3 pt-2" accessibilityLabel={`Tela ${i + 1} de ${telas.length}`}>
          {telas.map((_, j) => (
            <View key={j} className={`h-[3px] flex-1 rounded-full ${j <= i ? 'bg-texto' : 'bg-fraco'}`} />
          ))}
        </View>
        <View className="h-12 flex-row items-center justify-end px-2">
          <Pressable onPress={fechar} accessibilityRole="button" accessibilityLabel="Fechar" className="min-h-toque min-w-toque items-center justify-center active:opacity-70">
            <X size={24} color={COR.texto} strokeWidth={2} />
          </Pressable>
        </View>
        {/* toque no terço da esquerda volta, no resto passa (o que se toca dentro, como o Ajustar com o Nivo, fica com o toque) */}
        <Pressable className="flex-1 px-7 pt-6" onPress={e => ir(e.nativeEvent.pageX - (largura - Math.min(largura, 672)) / 2 < Math.min(largura, 672) / 3 ? i - 1 : i + 1)} accessible={false}>
          {telas[i]}
        </Pressable>
        <View className="h-24 flex-row items-center justify-between px-7">
          {ultima ? (
            <>
              <Pressable onPress={() => ir(0)} accessibilityRole="button" className="min-h-toque justify-center active:opacity-70">
                <Text className="text-[17px] font-bold text-texto">Ver de novo</Text>
              </Pressable>
              {r.feitos ? <Botao href={{ pathname: '/compartilhar', params: { tipo: 'semana' } }}>Compartilhar</Botao> : null}
            </>
          ) : (
            <>
              <View />
              <Pressable onPress={() => ir(i + 1)} accessibilityRole="button" className="min-h-toque justify-center active:opacity-70">
                <Text className="text-[15px] text-apagado">Toque para continuar</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
