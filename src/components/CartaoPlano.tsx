/* O plano em um cartão: o que a IA propôs, antes de aceitar, e o resumo do plano na lista de Planos.
   Mostra só o essencial (nome, duração, quantos hábitos e tarefas, os 3 primeiros hábitos); o resto abre na página do plano. */
import { Link } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { diasPorExtenso } from '../dados/datas';
import type { Plano } from '../dados/tipos';
import { COR } from '../tema/cores';
import { Botao } from './ui';

export function CartaoPlano({ plano, onAceitar, onMudar }: { plano: Plano; onAceitar?: () => void; onMudar?: () => void }) {
  const proposta = plano.status === 'proposta';
  return (
    <View className={`rounded-2xl border p-5 ${proposta ? 'border-nivel-forte bg-nivel-suave' : 'border-borda bg-cartao'}`}>
      <Text className="text-xs font-semibold uppercase tracking-widest text-apagado">{proposta ? 'Plano proposto' : `${plano.semanas} semanas`}</Text>
      <Text className="mt-1 text-xl font-bold text-texto">{plano.nome}</Text>
      <Text className="mt-1 text-base text-apagado">
        {plano.semanas} semanas · {plano.habitos.length} {plano.habitos.length === 1 ? 'hábito' : 'hábitos'} · {plano.tarefas.length}{' '}
        {plano.tarefas.length === 1 ? 'tarefa' : 'tarefas'}
      </Text>
      <View className="mt-4 gap-2">
        {plano.habitos.slice(0, 3).map(h => (
          <View key={h.id} className="flex-row items-start gap-2">
            <View className="mt-2 h-1.5 w-1.5 rounded-full bg-nivel-forte" />
            <Text className="flex-1 text-base text-texto">
              {h.nome}
              <Text className="text-apagado">
                {' '}
                · {diasPorExtenso(h.dias)}
                {h.hora ? ` às ${h.hora}` : ''}
              </Text>
            </Text>
          </View>
        ))}
      </View>
      <Link href={`/plano/${plano.id}`} asChild>
        <Pressable accessibilityRole="link" className="mt-3 min-h-toque flex-row items-center gap-1 self-start">
          <Text className="text-base font-semibold text-nivel-forte">Ver o plano inteiro</Text>
          <ChevronRight size={18} color={COR['nivel-forte']} />
        </Pressable>
      </Link>
      {proposta && onAceitar ? (
        <View className="mt-3 flex-row flex-wrap gap-3">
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
