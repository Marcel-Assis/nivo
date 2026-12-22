/* O plano em um cartão, na conversa (o que o Nivo propôs, antes de começar): o alto na cor do plano, com o nome e o ritmo,
   e o caminho embaixo (os hábitos e quantas tarefas). O resto abre na página do plano. */
import { Link } from 'expo-router';
import { CalendarDays, ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { diasPorExtenso } from '../dados/datas';
import { useLoja } from '../dados/loja';
import { medidaDe, valor } from '../dados/medidas';
import type { Plano } from '../dados/tipos';
import { COR } from '../tema/cores';
import { corDoPlano } from '../tema/useCores';
import { Botao } from './ui';

export function CartaoPlano({ plano, onAceitar, onMudar }: { plano: Plano; onAceitar?: () => void; onMudar?: () => void }) {
  const { planos } = useLoja();
  const proposta = plano.status === 'proposta';
  const cor = corDoPlano(planos, plano.id);
  const dias = [...new Set(plano.habitos.flatMap(h => h.dias))];
  return (
    <View>
      <View className={`rounded-3xl p-5 ${cor.bg}`}>
        <Text className="text-sm font-semibold text-sobre-lima">{proposta ? `Plano proposto · ${plano.semanas} semanas` : `${plano.semanas} semanas`}</Text>
        <Text className="mt-1 font-titulo text-[28px] font-bold leading-8 text-sobre-lima">{plano.nome}</Text>
        {dias.length ? (
          <View className="mt-2 flex-row items-center gap-1.5">
            <CalendarDays size={18} color="#15140F" strokeWidth={2} />
            <Text className="text-base text-sobre-lima">{diasPorExtenso(dias)}</Text>
          </View>
        ) : null}
      </View>
      <Text className="mb-2 ml-0.5 mt-4 text-sm font-semibold text-apagado">O caminho</Text>
      <View className="rounded-3xl border border-linha bg-cartao px-4 py-2">
        {plano.habitos.map((h, i) => {
          const m = medidaDe(h);
          return (
            <View key={h.id} className="min-h-[48px] flex-row items-center gap-3 py-1.5">
              <View className={`h-8 w-8 items-center justify-center rounded-lg ${i === 0 ? 'bg-lima' : 'bg-sup2'}`}>
                <Text className="text-sm font-bold text-sobre-lima">{i + 1}</Text>
              </View>
              <Text className="flex-1 text-base text-texto">{h.nome}</Text>
              <Text className="text-sm text-apagado">{m ? valor(m.alvo, m.unidade) : diasPorExtenso(h.dias)}</Text>
            </View>
          );
        })}
        {plano.tarefas.length ? (
          <View className="min-h-[48px] flex-row items-center gap-3 py-1.5">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-sup2">
              <Text className="text-sm font-bold text-apagado">+{plano.tarefas.length}</Text>
            </View>
            <Text className="flex-1 text-base text-apagado">{plano.tarefas.length === 1 ? 'tarefa com data' : 'tarefas com data'}</Text>
          </View>
        ) : null}
      </View>
      <Link href={`/plano/${plano.id}`} asChild>
        <Pressable accessibilityRole="link" className="mt-2 min-h-toque flex-row items-center gap-1 self-start">
          <Text className="text-base font-semibold text-texto">Ver o plano inteiro</Text>
          <ChevronRight size={18} color={COR.texto} />
        </Pressable>
      </Link>
      {proposta && onAceitar ? (
        <View className="mt-2 flex-row flex-wrap gap-3">
          <Botao onPress={onAceitar}>Começar este plano</Botao>
          {onMudar ? (
            <Botao onPress={onMudar} tipo="secundario">
              Mudar algo
            </Botao>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
