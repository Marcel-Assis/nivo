/* Hoje: a tela inicial (Marcel, 22/12/2026). Responde "o que eu faço agora?": o que os planos pedem hoje, marcado na própria linha,
   e a rotina do dia. O que ficou para trás não amontoa no dia: fica recolhido em "Ficou para trás", com "Hoje" em cada linha
   e "Reorganizar" (a IA propõe outra distribuição). Tarefa solta, fora de um plano, entra pelo campo do fim da lista. */
import { router } from 'expo-router';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Botao, Cartao, CampoIA, Marcar, Secao, Tela } from '../../components/ui';
import { curto, hoje } from '../../dados/datas';
import { useLoja, visivel, type ItemDoDia } from '../../dados/loja';
import { COR } from '../../tema/cores';

export default function Hoje() {
  const { doDia, atrasadas, alternar, paraODia, avulsa, planos } = useLoja();
  const dia = hoje();
  const itens = doDia(dia);
  const atras = atrasadas(dia);
  const feitos = itens.filter(i => i.feito).length;
  const ativos = planos.filter(p => p.status === 'ativo' && visivel(p));
  const rotina = ativos.flatMap(p => p.rotina.map(b => ({ ...b, plano: p.nome }))).sort((a, b) => a.hora.localeCompare(b.hora));
  const [abrirAtras, setAbrirAtras] = useState(false);
  const [nova, setNova] = useState('');
  const vazio = ativos.length === 0 && itens.length === 0 && atras.length === 0;

  return (
    <Tela estreito>
      <Text className="mb-4 text-3xl font-bold text-texto">
        Hoje <Text className="text-apagado">{curto(dia)}</Text>
      </Text>
      <CampoIA texto={vazio ? 'O que você quer mudar? Conte ao Nivo' : 'Peça algo ao Nivo'} />

      {vazio ? (
        <Cartao>
          <Text className="text-xl font-bold text-texto">Seu dia começa por um plano</Text>
          <Text className="mb-5 mt-1 text-base text-apagado">
            Conte o que quer mudar, como "quero voltar a correr". O Nivo monta o plano, você aceita, e ele aparece aqui, dia a dia.
          </Text>
          <Botao href="/conversa">Pedir um plano</Botao>
        </Cartao>
      ) : (
        <>
          {itens.length ? (
            <Cartao destaque>
              <Text className="text-base text-apagado">Feito hoje</Text>
              <Text className="mt-1 text-3xl font-bold text-texto">
                {feitos} de {itens.length}
              </Text>
              <View className="mt-4 h-2 overflow-hidden rounded-full bg-borda">
                <View className="h-full rounded-full bg-nivel" style={{ width: `${(feitos / itens.length) * 100}%` }} />
              </View>
            </Cartao>
          ) : null}

          <View className="overflow-hidden rounded-2xl border border-borda bg-cartao">
            {itens.map((i, n) => (
              <Linha key={i.chave} item={i} primeira={n === 0} comPlano={ativos.length > 1} onMarcar={() => alternar(i.chave)} />
            ))}
            {itens.length === 0 ? (
              <Text className="px-4 py-4 text-base text-apagado">Nada marcado para hoje nos seus planos. Dia livre.</Text>
            ) : null}
            <View className="min-h-toque flex-row items-center gap-3 border-t border-borda px-4">
              <Plus size={20} color={COR.apagado} />
              <TextInput
                value={nova}
                onChangeText={setNova}
                onSubmitEditing={() => {
                  avulsa(nova);
                  setNova('');
                }}
                placeholder="Adicionar tarefa para hoje"
                placeholderTextColor={COR.apagado}
                returnKeyType="done"
                accessibilityLabel="Adicionar tarefa para hoje"
                className="flex-1 py-3 text-[17px] text-texto"
              />
            </View>
          </View>

          {atras.length ? (
            <>
              <Pressable
                onPress={() => setAbrirAtras(a => !a)}
                accessibilityRole="button"
                accessibilityState={{ expanded: abrirAtras }}
                className="mt-8 min-h-toque flex-row items-center gap-2"
              >
                {abrirAtras ? <ChevronDown size={18} color={COR.apagado} /> : <ChevronRight size={18} color={COR.apagado} />}
                <Text className="flex-1 text-sm font-semibold uppercase tracking-wider text-apagado">Ficou para trás ({atras.length})</Text>
              </Pressable>
              {abrirAtras ? (
                <>
                  <View className="overflow-hidden rounded-2xl border border-borda bg-cartao">
                    {atras.map((i, n) => (
                      <View key={i.chave} className={`min-h-toque flex-row items-center gap-1 py-1.5 pl-2 pr-3 ${n ? 'border-t border-borda' : ''}`}>
                        <Marcar feito={false} onPress={() => alternar(i.chave)} rotulo={`Marcar ${i.tarefa.nome} como feito`} />
                        <View className="flex-1 py-1">
                          <Text className="text-base text-texto">{i.tarefa.nome}</Text>
                          <Text className="text-sm text-apagado" numberOfLines={1}>
                            Era para {curto(i.data)}
                            {visivel(i.plano) ? ` · ${i.plano.nome}` : ''}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => paraODia(i.plano.id, i.tarefa.id, dia)}
                          accessibilityRole="button"
                          accessibilityLabel={`Trazer ${i.tarefa.nome} para hoje`}
                          className="min-h-toque justify-center rounded-full px-3"
                        >
                          <Text className="text-base font-semibold text-nivel-forte">Hoje</Text>
                        </Pressable>
                      </View>
                    ))}
                  </View>
                  <Text className="mt-2 text-sm text-apagado">Nada disso entra sozinho no seu dia. Traga o que couber, ou peça ao Nivo para redistribuir.</Text>
                  <View className="mt-3 self-start">
                    <Botao
                      tipo="secundario"
                      onPress={() => router.push({ pathname: '/conversa', params: { texto: `Ficaram ${atras.length} tarefas para trás. Reorganize sem me sobrecarregar.` } })}
                    >
                      Reorganizar com o Nivo
                    </Botao>
                  </View>
                </>
              ) : null}
            </>
          ) : null}

          {rotina.length ? (
            <>
              <Secao>Rotina do dia</Secao>
              <View className="overflow-hidden rounded-2xl border border-borda bg-cartao">
                {rotina.map((b, n) => (
                  <View key={`${b.hora}${b.nome}`} className={`min-h-toque flex-row items-center gap-4 px-4 py-3 ${n ? 'border-t border-borda' : ''}`}>
                    <Text className="w-14 text-base font-semibold text-texto">{b.hora}</Text>
                    <Text className="flex-1 text-base text-texto">{b.nome}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </Tela>
  );
}

/* com mais de um plano valendo, o nome do plano entra no detalhe para a pessoa saber de onde veio */
function Linha({ item, primeira, comPlano, onMarcar }: { item: ItemDoDia; primeira: boolean; comPlano: boolean; onMarcar: () => void }) {
  const nome = item.tipo === 'habito' ? item.habito.nome : item.tarefa.nome;
  const detalhe = item.tipo === 'habito' ? [item.habito.hora, item.habito.alvo].filter(Boolean).join(' · ') : visivel(item.plano) ? 'Tarefa' : 'Tarefa avulsa';
  return (
    <View className={`min-h-toque flex-row items-center gap-1 py-1.5 pl-2 pr-4 ${primeira ? '' : 'border-t border-borda'}`}>
      <Marcar feito={item.feito} onPress={onMarcar} rotulo={`Marcar ${nome} como feito`} />
      <View className="flex-1 py-1">
        <Text className={`text-base ${item.feito ? 'text-apagado line-through' : 'text-texto'}`}>{nome}</Text>
        <Text className="text-sm text-apagado" numberOfLines={1}>
          {detalhe || 'Hábito'}
          {comPlano && visivel(item.plano) ? ` · ${item.plano.nome}` : ''}
        </Text>
      </View>
    </View>
  );
}
