/* A nota de cada área para quem já usa o Nivo (Roda da Vida, 30/12/2026): "Como está cada área hoje?", de 0 a 10. Abre pela roda,
   em Áreas, quando a pessoa ainda não deu nota ou quando a última passou de 30 dias. Sem nota em nenhuma área, mostra também
   as áreas clássicas que faltam, como no começo. A nota é o que a pessoa sente; o nível da roda continua vindo dos planos. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { NotaAreas, linhasDaNota, salvarNotas } from '../../components/NotaAreas';
import { Botao, Tela, Titulo } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { diasDaNota, notaDe } from '../../dados/roda';

export default function NotaDaRoda() {
  const loja = useLoja();
  const primeira = diasDaNota(loja.areas, hoje()) === null;
  const linhas = linhasDaNota(loja.areas, primeira);
  /* começa com a nota de antes, para a pessoa só mexer no que mudou */
  const [notas, setNotas] = useState<Record<string, number>>(() =>
    Object.fromEntries(loja.areas.map(a => [a.id, notaDe(a)?.nota ?? null]).filter((x): x is [string, number] => x[1] !== null)),
  );
  return (
    <Tela voltar="/areas" estreito>
      <Titulo>Como está cada área hoje?</Titulo>
      <Text className="-mt-1 mb-4 text-[17px] leading-6 text-apagado">
        {primeira
          ? 'De 0 a 10, do jeito que você sente. Não precisa ser exato, e ninguém mais vê.'
          : 'De 0 a 10. Veio a nota da última vez: mexa só no que mudou.'}
      </Text>
      <NotaAreas linhas={linhas} notas={notas} mudar={(k, n) => setNotas(x => ({ ...x, [k]: n }))} />
      <View className="mt-8">
        <Botao
          desligado={!Object.keys(notas).length}
          onPress={() => {
            salvarNotas(linhas, notas, hoje(), loja);
            router.replace('/areas');
          }}
        >
          Salvar a nota
        </Botao>
      </View>
    </Tela>
  );
}
