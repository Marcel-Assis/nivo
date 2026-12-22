/* Hoje: a tela inicial (Marcel, 22/12/2026), no visual Cromo. Responde "o que eu faço agora?": no alto, o Agora (a próxima coisa
   do dia, com Feito e "Hoje não dá"); depois o resto do dia em linhas finas, e o feito vai para o fim.
   O que ficou para trás não amontoa no dia: fica recolhido em "Ficou para trás", com "Hoje" em cada linha e "Reorganizar com o Nivo".
   Tarefa solta, fora de um plano, entra pelo campo do fim da lista. O campo do Nivo fica embaixo, no layout das abas. */
import { router } from 'expo-router';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Botao, Marcar, Secao, Tela } from '../../components/ui';
import { curto, hoje } from '../../dados/datas';
import { useLoja, visivel, type ItemDoDia } from '../../dados/loja';
import { maisPasso, progresso } from '../../dados/medidas';
import { COR } from '../../tema/cores';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeDe = (i: ItemDoDia) => (i.tipo === 'habito' ? i.habito.nome : i.tarefa.nome);
const horaDe = (i: ItemDoDia) => (i.tipo === 'habito' ? i.habito.hora : null);

export default function Hoje() {
  const { doDia, atrasadas, alternar, marcar, somar, paraODia, avulsa, planos } = useLoja();
  const dia = hoje();
  const itens = doDia(dia);
  const atras = atrasadas(dia);
  const feitos = itens.filter(i => i.feito).length;
  const ativos = planos.filter(p => p.status === 'ativo' && visivel(p));
  const rotina = ativos.flatMap(p => p.rotina.map(b => ({ ...b, plano: p.nome }))).sort((a, b) => a.hora.localeCompare(b.hora));
  const [abrirAtras, setAbrirAtras] = useState(false);
  const [nova, setNova] = useState('');
  const vazio = ativos.length === 0 && itens.length === 0 && atras.length === 0;
  const d = new Date();
  const data = `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
  /* o Agora: a primeira coisa por fazer (a lista já vem por horário, com o feito no fim) */
  const agora = itens.find(i => !i.feito);
  const resto = itens.filter(i => i !== agora);

  return (
    <Tela estreito>
      <Text className="text-sm text-apagado">{data}</Text>
      <Text className="mb-6 mt-1 text-5xl font-light tracking-tighter text-texto">Hoje</Text>

      {vazio ? (
        <View className="mt-4">
          <Text className="text-3xl font-light tracking-tight text-texto">O que você quer mudar?</Text>
          <Text className="mb-6 mt-3 text-base leading-6 text-apagado">
            Conte numa frase, como "quero voltar a correr". O Nivo monta o plano, você aceita, e ele aparece aqui, dia a dia.
          </Text>
          <View className="self-start">
            <Botao href="/conversa">Pedir um plano</Botao>
          </View>
        </View>
      ) : (
        <>
          {itens.length ? (
            <View className="mb-8 flex-row gap-1" accessibilityLabel={`${feitos} de ${itens.length} feitos hoje`}>
              {itens.length <= 8 ? (
                itens.map((i, n) => <View key={i.chave} className={`h-[3px] flex-1 ${n < feitos ? 'bg-nivel' : 'bg-borda'}`} />)
              ) : (
                <View className="h-[3px] flex-1 bg-borda">
                  <View className="h-[3px] bg-nivel" style={{ width: `${(feitos / itens.length) * 100}%` }} />
                </View>
              )}
            </View>
          ) : null}

          {agora ? (
            <View className="mb-8">
              <Text className="text-sm font-semibold text-nivel-forte">Agora{horaDe(agora) ? ` · ${horaDe(agora)}` : ''}</Text>
              <Text className="mt-2 text-3xl font-normal tracking-tight text-texto">{nomeDe(agora)}</Text>
              <Text className="mt-2 text-sm text-apagado">{detalheDe(agora)}</Text>
              {agora.tipo === 'habito' && agora.medida ? <Barra valor={agora.valor} alvo={agora.medida.alvo} /> : null}
              <View className="mt-5 flex-row flex-wrap gap-3">
                {agora.tipo === 'habito' && agora.medida ? (
                  <Botao onPress={() => agora.medida && somar(agora.chave, agora.medida.passo, agora.medida)}>{maisPasso(agora.medida)}</Botao>
                ) : (
                  <Botao onPress={() => marcar(agora)}>Feito</Botao>
                )}
                <Botao
                  tipo="secundario"
                  onPress={() => router.push({ pathname: '/conversa', params: { texto: `Hoje não dá para fazer "${nomeDe(agora)}". Me ajude a ajustar sem acumular.` } })}
                >
                  Hoje não dá
                </Botao>
              </View>
            </View>
          ) : itens.length ? (
            <View className="mb-8">
              <Text className="text-sm font-semibold text-nivel-forte">Tudo feito</Text>
              <Text className="mt-2 text-3xl font-normal tracking-tight text-texto">O dia está em dia.</Text>
            </View>
          ) : (
            <View className="mb-8">
              <Text className="text-3xl font-normal tracking-tight text-texto">Dia livre.</Text>
              <Text className="mt-2 text-sm text-apagado">Nada marcado para hoje nos seus planos.</Text>
            </View>
          )}

          <View>
            {resto.map(i => (
              <Linha key={i.chave} item={i} comPlano={ativos.length > 1} onMarcar={() => marcar(i)} onSomar={() => i.tipo === 'habito' && i.medida && somar(i.chave, i.medida.passo, i.medida)} />
            ))}
            <View className="min-h-[60px] flex-row items-center gap-4 border-t border-linha pl-2.5">
              <Plus size={20} color={COR.apagado} strokeWidth={1.6} />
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
                <Text className="flex-1 text-sm text-apagado">Ficou para trás ({atras.length})</Text>
              </Pressable>
              {abrirAtras ? (
                <>
                  <View>
                    {atras.map(i => (
                      <View key={i.chave} className="min-h-[60px] flex-row items-center gap-1 border-t border-linha py-1.5">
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
              <View>
                {rotina.map(b => (
                  <View key={`${b.hora}${b.nome}`} className="min-h-[56px] flex-row items-center gap-4 border-t border-linha py-3">
                    <Text className="w-14 text-sm text-apagado">{b.hora}</Text>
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

function detalheDe(item: ItemDoDia, comPlano = true) {
  const partes =
    item.tipo === 'habito' ? [item.medida ? progresso(item.valor, item.medida) : item.habito.alvo] : [visivel(item.plano) ? null : 'Tarefa avulsa'];
  if (comPlano && visivel(item.plano)) partes.push(item.plano.nome);
  return partes.filter(Boolean).join(' · ') || 'Hábito';
}

/* a barra fina do quanto falta no hábito que se mede */
function Barra({ valor, alvo }: { valor: number; alvo: number }) {
  return (
    <View className="mt-3 h-[3px] bg-borda" accessibilityElementsHidden>
      <View className="h-[3px] bg-nivel" style={{ width: `${Math.min(100, (valor / alvo) * 100)}%` }} />
    </View>
  );
}

/* linha fina, como no Cromo: círculo, nome, um detalhe e a hora à direita. Com mais de um plano, o nome do plano entra no detalhe.
   O hábito que se mede tem o "+" na linha (+250 ml) e o nome abre a página dele, com o histórico. */
function Linha({ item, comPlano, onMarcar, onSomar }: { item: ItemDoDia; comPlano: boolean; onMarcar: () => void; onSomar: () => void }) {
  const nome = nomeDe(item);
  const medida = item.tipo === 'habito' ? item.medida : null;
  const corpo = (
    <>
      <Text className={`text-base ${item.feito ? 'text-apagado line-through' : 'text-texto'}`}>{nome}</Text>
      <Text className="text-sm text-apagado" numberOfLines={1}>
        {detalheDe(item, comPlano)}
      </Text>
    </>
  );
  return (
    <View className="min-h-[60px] flex-row items-center gap-1 border-t border-linha py-1.5">
      <Marcar feito={item.feito} onPress={onMarcar} rotulo={`Marcar ${nome} como feito`} />
      {item.tipo === 'habito' ? (
        <Pressable
          onPress={() => router.push({ pathname: '/habito/[plano]/[id]', params: { plano: item.plano.id, id: item.habito.id } })}
          accessibilityRole="link"
          accessibilityLabel={`Abrir ${nome}`}
          className="flex-1 py-1"
        >
          {corpo}
        </Pressable>
      ) : (
        <View className="flex-1 py-1">{corpo}</View>
      )}
      {medida && !item.feito ? (
        <Pressable
          onPress={onSomar}
          accessibilityRole="button"
          accessibilityLabel={`Somar ${maisPasso(medida)} em ${nome}`}
          className="min-h-toque justify-center rounded-full border border-borda px-3 hover:border-apagado"
        >
          <Text className="text-sm font-semibold text-texto">{maisPasso(medida)}</Text>
        </Pressable>
      ) : horaDe(item) ? (
        <Text className="text-sm text-apagado">{horaDe(item)}</Text>
      ) : null}
    </View>
  );
}
