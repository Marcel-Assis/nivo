/* Compartilhar (Marcel, 28/12/2026; prints aprovados): a prévia do cartão para os stories, o visual (Papel, Tinta, Lima), o que
   aparece nele e para onde mandar. Abre pelo recap da semana, pela linha do marco no Hoje, pela etapa e pela página do hábito.
   Parâmetros: tipo (semana, marco, etapa, medida), plano e habito. */
import { useLocalSearchParams } from 'expo-router';
import { Share } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Acao, Aviso, Chave, Ficha, Tela, Titulo } from '../components/ui';
import { CartaoStory, VISUAIS, type Opcoes, type Visual } from '../compartilhar/Cartao';
import { DESTINOS, enviar, salvar, type Destino } from '../compartilhar/enviar';
import { useConteudo } from '../compartilhar/usar';
import { COR } from '../tema/cores';

export default function Compartilhar() {
  const q = useLocalSearchParams<{ tipo?: string; plano?: string; habito?: string }>();
  const conteudo = useConteudo(q);
  const [visual, setVisual] = useState<Visual>(q.tipo === 'marco' ? 'lima' : 'papel');
  const [opcoes, setOpcoes] = useState<Opcoes>({ numeros: true, areas: true });
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  const imagem = useRef<ComponentRef<typeof View>>(null);
  const nome = `nivo-${q.tipo ?? 'cartao'}`;

  if (!conteudo)
    return (
      <Tela estreito voltar="/">
        <Titulo>Compartilhar</Titulo>
        <Text className="text-[17px] leading-6 text-apagado">Ainda não há nada para mostrar aqui. Marque alguns passos e volte depois.</Text>
      </Tela>
    );

  const temNumeros = conteudo.tipo === 'semana' || conteudo.tipo === 'medida';
  const temAreas = conteudo.tipo === 'semana' || conteudo.tipo === 'marco';
  const mandar = async (d: Destino | 'salvar') => {
    if (indo) return;
    setIndo(true);
    setErro(null);
    setErro(d === 'salvar' ? await salvar(imagem, nome) : await enviar(imagem, d, nome));
    setIndo(false);
  };

  return (
    <Tela estreito voltar="/">
      <Titulo>Compartilhar</Titulo>
      {/* a prévia, na metade do tamanho; a imagem sai do cartão inteiro, fora da tela */}
      <View className="items-center pb-5" accessibilityLabel="Prévia da imagem">
        <View className="overflow-hidden rounded-3xl border border-linha">
          <CartaoStory conteudo={conteudo} visual={visual} opcoes={opcoes} s={0.5} />
        </View>
      </View>
      <View className="flex-row gap-5" accessibilityRole="radiogroup">
        {VISUAIS.map(([v, rotulo]) => (
          <Ficha key={v} ativa={visual === v} onPress={() => setVisual(v)}>
            {rotulo}
          </Ficha>
        ))}
      </View>
      {temNumeros ? (
        <Chave ligada={opcoes.numeros} onPress={() => setOpcoes(o => ({ ...o, numeros: !o.numeros }))}>
          Mostrar os números
        </Chave>
      ) : null}
      {temAreas ? (
        <Chave ligada={opcoes.areas} onPress={() => setOpcoes(o => ({ ...o, areas: !o.areas }))}>
          Mostrar as áreas
        </Chave>
      ) : null}
      <Text className="mb-5 mt-1 text-[15px] leading-5 text-apagado">Peso, ciclo, remédios e dinheiro nunca entram na imagem.</Text>

      <View className="-mx-1.5 flex-row justify-between" style={{ maxWidth: 372 }}>
        {DESTINOS.map(d => (
          <Pressable key={d.id} onPress={() => mandar(d.id)} accessibilityRole="button" accessibilityLabel={`Mandar para ${d.nome}`} className="w-16 items-center gap-2 active:opacity-70">
            <View className="h-[52px] w-[52px] items-center justify-center rounded-full bg-acao">
              <IconeDestino id={d.id} />
            </View>
            <Text className="text-xs text-apagado" numberOfLines={1}>
              {d.nome}
            </Text>
          </Pressable>
        ))}
      </View>
      <View className="mt-3">
        <Acao onPress={() => mandar('salvar')}>Salvar imagem</Acao>
      </View>
      {erro ? <Aviso>{erro}</Aviso> : null}

      {/* o cartão em tamanho inteiro, fora da tela, de onde sai a imagem de 1080 × 1920 */}
      <View pointerEvents="none" style={{ position: 'absolute', left: -10000, top: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View ref={imagem} collapsable={false}>
          <CartaoStory conteudo={conteudo} visual={visual} opcoes={opcoes} />
        </View>
      </View>
    </Tela>
  );
}

/* os símbolos de cada destino, em traço (o Lucide não tem marcas) */
function IconeDestino({ id }: { id: Destino }) {
  const cor = COR['sobre-acao'];
  if (id === 'mais') return <Share size={24} color={cor} strokeWidth={2} />;
  const traco = { stroke: cor, strokeWidth: 2, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden>
      {id === 'instagram' ? (
        <>
          <Rect x={2} y={2} width={20} height={20} rx={5} {...traco} />
          <Circle cx={12} cy={12} r={4.2} {...traco} />
          <Circle cx={17.5} cy={6.5} r={0.6} {...traco} />
        </>
      ) : id === 'facebook' ? (
        <Path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" {...traco} />
      ) : id === 'whatsapp' ? (
        <Path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z" {...traco} />
      ) : (
        <Path d="M9 10h.01M15 10h.01M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z" {...traco} />
      )}
    </Svg>
  );
}
