/* O plano proposto, na conversa (Caderno: sem cartão): o nome em Bricolage, o ritmo em cinza e o caminho em linhas (os hábitos e
   quantas tarefas). Depois "Em qual área?" (já marcada quando a pessoa veio de uma área) e o botão cheio "Começar este plano". */
import { useState } from 'react';
import { Text, View } from 'react-native';
import { diasPorExtenso } from '../dados/datas';
import { useLoja } from '../dados/loja';
import { medidaDe, valor } from '../dados/medidas';
import type { Plano } from '../dados/tipos';
import { EscolherArea } from './EscolherArea';
import { Acao, Botao, LinhaBloco } from './ui';

export function CartaoPlano({ plano, area, onAceitar, onMudar }: { plano: Plano; area?: string; onAceitar?: (area: string) => void; onMudar?: () => void }) {
  const { areas } = useLoja();
  const proposta = plano.status === 'proposta';
  const [escolhida, setEscolhida] = useState<string | undefined>(plano.area ?? area ?? (areas.length === 1 ? areas[0].id : undefined));
  const dias = [...new Set(plano.habitos.flatMap(h => h.dias))];
  return (
    <View>
      <Text className="text-[15px] text-apagado">{proposta ? `Plano proposto · ${plano.semanas} semanas` : `${plano.semanas} semanas`}</Text>
      <Text className="mt-0.5 font-titulo text-[26px] font-bold leading-[30px] tracking-tight text-texto">{plano.nome}</Text>
      {dias.length ? <Text className="mb-2 mt-0.5 text-[15px] text-apagado">{diasPorExtenso(dias)}</Text> : null}
      {plano.habitos.map(h => {
        const m = medidaDe(h);
        return <LinhaBloco key={h.id} nome={h.nome} estado={m ? valor(m.alvo, m.unidade) : diasPorExtenso(h.dias)} />;
      })}
      {plano.tarefas.length ? (
        <LinhaBloco nome={plano.tarefas.length === 1 ? '1 tarefa com data' : `${plano.tarefas.length} tarefas com data`} />
      ) : null}
      <View className="mt-1">
        <Acao href={`/plano/${plano.id}`}>Ver o plano inteiro</Acao>
      </View>
      {proposta && onAceitar ? (
        <>
          <EscolherArea valor={escolhida} onEscolher={setEscolhida} />
          <View className="mt-5 gap-1">
            <Botao desligado={!escolhida} onPress={() => escolhida && onAceitar(escolhida)}>
              Começar este plano
            </Botao>
            {onMudar ? (
              <Botao onPress={onMudar} tipo="secundario">
                Mudar algo
              </Botao>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}
