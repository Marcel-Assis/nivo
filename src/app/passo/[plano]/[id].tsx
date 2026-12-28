/* A página de uma tarefa de plano (Marcel, 28/12/2026: apagar direto no item, não só no Editar do plano): o nome, o dia,
   o marcar e, no fim, "Apagar esta tarefa", com Desfazer. Abre pelo Hoje e pela lista de tarefas do plano.
   As tarefas soltas (frente 03) têm a página delas em /tarefa/[id]. */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Desfazer, Marcar, Tela, Titulo } from '../../../components/ui';
import { curto, hoje, somarDias } from '../../../dados/datas';
import { chaveTarefa, useLoja, visivel, type ItemTirado } from '../../../dados/loja';

export default function PaginaTarefaDoPlano() {
  const { plano: planoId, id } = useLocalSearchParams<{ plano: string; id: string }>();
  const { planos, feitos, areas, alternar, tirarDoPlano, devolverAoPlano } = useLoja();
  const [apagada, setApagada] = useState<ItemTirado | null>(null);
  const p = planos.find(x => x.id === planoId);
  const t = p?.tarefas.find(x => x.id === id);
  const voltar = p && visivel(p) ? `/plano/${p.id}` : '/';

  if (apagada)
    return (
      <Tela voltar={voltar} estreito>
        <Titulo>Tarefa apagada</Titulo>
        <Desfazer texto={`"${apagada.tarefa?.nome}" apagada`} onDesfazer={() => (devolverAoPlano(apagada), setApagada(null))} onFim={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </Tela>
    );
  if (!p || !t)
    return (
      <Tela voltar="/" estreito>
        <Text className="text-base text-apagado">Esta tarefa não existe mais.</Text>
      </Tela>
    );

  const k = chaveTarefa(p.id, t.id);
  const feita = k in feitos;
  const data = somarDias(p.inicio, t.dia);
  const dia = hoje();
  return (
    <Tela voltar={voltar} estreito>
      <Titulo sobre={visivel(p) ? p.nome : 'Passo solto'} ponto={areas.find(a => a.id === p.area)?.cor}>
        {t.nome}
      </Titulo>
      <Text className="-mt-1 mb-8 text-[17px] text-apagado">{data === dia ? 'Para hoje' : `${data < dia ? 'Era para' : 'Para'} ${curto(data)}`}</Text>
      <View className="flex-row items-center gap-2">
        <Marcar feito={feita} onPress={() => alternar(k)} rotulo={`Marcar ${t.nome} como feita`} />
        <Text className="text-base text-texto">{feita ? 'Feita' : 'Marcar como feita'}</Text>
      </View>
      <View className="mt-8">
        <Acao perigo onPress={() => setApagada(tirarDoPlano(p.id, { tarefa: t.id }) ?? null)}>
          Apagar esta tarefa
        </Acao>
      </View>
    </Tela>
  );
}
