/* Programas de estágio e trainee em tecnologia, com o link oficial de cada um (src/dados/programas.ts). */
import * as WebBrowser from 'expo-web-browser';
import { ExternalLink } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Grade, Secao, Selo, Tela, Titulo } from '../components/ui';
import { CONFERIDO_EM, PROGRAMAS, type Programa } from '../dados/programas';
import { COR } from '../tema/cores';

function CartaoPrograma({ p }: { p: Programa }) {
  return (
    <Pressable
      onPress={() => WebBrowser.openBrowserAsync(p.url)}
      accessibilityRole="link"
      className="mb-4 rounded-2xl border border-borda bg-cartao p-5 hover:border-apagado active:opacity-80"
    >
      <View className="mb-2 flex-row items-center justify-between gap-2">
        <Selo cor={p.tipo === 'Portal de estágios' ? 'neutro' : 'nivel'}>{p.tipo}</Selo>
        <ExternalLink size={18} color={COR.apagado} />
      </View>
      <Text className="text-lg font-semibold text-texto">{p.empresa}</Text>
      <Text className="text-base text-apagado">{p.nome}</Text>
      <Text className="mt-2 text-base text-texto">{p.paraQuem}</Text>
      <Text className="mt-2 text-sm text-apagado">{p.quando}</Text>
    </Pressable>
  );
}

export default function Programas() {
  const empresas = PROGRAMAS.filter(p => p.tipo !== 'Portal de estágios');
  const portais = PROGRAMAS.filter(p => p.tipo === 'Portal de estágios');
  return (
    <Tela voltar="/vagas">
      <Titulo
        sub={`A maioria das vagas de entrada em tecnologia abre nos programas de estágio das empresas, uma vez por ano. Cada link leva à página oficial. Conferido em ${new Date(`${CONFERIDO_EM}T12:00:00`).toLocaleDateString('pt-BR')}; as datas mudam, então confira lá antes de se inscrever.`}
      >
        Programas de estágio
      </Titulo>
      <Grade colunas={3}>
        {empresas.map(p => (
          <CartaoPrograma key={p.id} p={p} />
        ))}
      </Grade>
      <Secao>Portais de estágio</Secao>
      <Grade colunas={3}>
        {portais.map(p => (
          <CartaoPrograma key={p.id} p={p} />
        ))}
      </Grade>
    </Tela>
  );
}
