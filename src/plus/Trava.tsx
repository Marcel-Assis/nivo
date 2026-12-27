/* As travas do grátis (frente 08). Toda trava diz o que a pessoa já tem e o que o Plus libera, com os dados dela e sem culpa,
   e oferece um caminho que segue sem o Plus. Texto do Caderno: sem cartão, o secundário em cinza, a ação em negrito com seta. */
import { Text, View } from 'react-native';
import { Acao } from '../components/ui';
import { useLoja } from '../dados/loja';
import { usePlano } from './plano';

const juntar = (l: string[]) => (l.length <= 1 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);

/* no lugar do "+ Nova área" quando as áreas do grátis já foram usadas */
export function TravaAreas() {
  const { areas } = useLoja();
  const plano = usePlano();
  const max = plano.areasMax ?? areas.length;
  return (
    <View className="mb-2">
      <Text className="text-[17px] leading-6 text-texto">
        No grátis são {max} áreas, e as suas já estão aqui: {juntar(areas.slice(0, max).map(a => a.nome))}.
      </Text>
      <Text className="mt-1 text-[17px] leading-6 text-apagado">Um plano novo pode entrar numa delas. No Plus, você cria quantas áreas quiser.</Text>
      <View className="mt-2">
        <Acao href="/plus">Conhecer o Plus</Acao>
      </View>
    </View>
  );
}
