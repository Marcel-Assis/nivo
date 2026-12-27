/* Suas conversas com o Nivo (Marcel, 27/12/2026: "as conversas poderiam ser separadas, como threads"): a falada por último em
   cima, cada uma com o nome curto e quando foi; o › volta a ela. "+ Nova conversa" abre uma vazia. Editar, no alto, mostra o
   Apagar de cada uma e o "Apagar todas"; apagar pergunta antes, dizendo o que some e o que fica, e ainda tem Desfazer.
   Abre pelo ícone do alto da conversa e por Você › Conversas. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { aoApagar, lista, nomeDa, quando, textoApagarConversa, textoApagarTodas } from '../assistente/conversas';
import { Acao, Confirmar, Desfazer, Frase, LinhaBloco, Tela, Titulo } from '../components/ui';
import { type ConversaApagada, useLoja } from '../dados/loja';

export default function Conversas() {
  const { conversa, conversas, planos, areas, apagarConversa, restaurarConversa, limparConversa } = useLoja();
  const [editando, setEditando] = useState(false);
  const [pergunta, setPergunta] = useState<string | null>(null); // id da conversa, ou 'todas'
  const [apagada, setApagada] = useState<ConversaApagada | null>(null);
  const [todas, setTodas] = useState<{ mensagens: typeof conversa; conversas: typeof conversas; propostas: typeof planos } | null>(null);
  const itens = lista(conversas, conversa);
  const propostas = planos.filter(p => p.status === 'proposta');

  return (
    <Tela
      voltar="/"
      estreito
      direita={
        itens.length ? (
          <Pressable accessibilityRole="button" onPress={() => (setEditando(e => !e), setPergunta(null))} className="-mr-1 min-h-toque justify-center px-1 active:opacity-70">
            <Text className="text-[17px] font-semibold text-texto">{editando ? 'OK' : 'Editar'}</Text>
          </Pressable>
        ) : undefined
      }
    >
      <Titulo>Conversas</Titulo>
      {!itens.length ? <Frase>Cada conversa com o Nivo fica aqui, para você voltar quando quiser.</Frase> : null}
      {editando ? null : (
        <View className="mb-2">
          <Acao mais onPress={() => router.push('/conversa')}>
            Nova conversa
          </Acao>
        </View>
      )}

      {itens.map(c => {
        const cor = areas.find(a => a.id === c.area)?.cor;
        const nome = nomeDa(c, planos);
        if (!editando) return <LinhaBloco key={c.id} nome={nome} estado={quando(c.atualizada)} ponto={cor} onPress={() => router.push({ pathname: '/conversa', params: { c: c.id } })} />;
        return (
          <View key={c.id}>
            <View className="min-h-toque flex-row items-center justify-between gap-3 py-1.5">
              <Text className="shrink grow text-[17px] text-texto" numberOfLines={1}>
                {nome}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Apagar ${nome}`} onPress={() => setPergunta(c.id)} className="min-h-toque justify-center pl-2 active:opacity-70">
                <Text className="text-[17px] font-semibold text-perigo">Apagar</Text>
              </Pressable>
            </View>
            {pergunta === c.id ? (
              <Confirmar
                titulo={`Apagar “${nome}”?`}
                texto={textoApagarConversa(aoApagar(c.id, conversa, planos))}
                sim="Apagar a conversa"
                onSim={() => {
                  setApagada(apagarConversa(c.id));
                  setPergunta(null);
                  if (itens.length === 1) setEditando(false);
                }}
                onNao={() => setPergunta(null)}
              />
            ) : null}
          </View>
        );
      })}

      {editando && itens.length > 1 ? (
        <View className="mt-6">
          {pergunta === 'todas' ? (
            <Confirmar
              titulo={`Apagar as ${itens.length} conversas?`}
              texto={textoApagarTodas(conversa.length, propostas.length)}
              sim="Apagar todas"
              onSim={() => {
                setTodas({ mensagens: conversa, conversas, propostas });
                limparConversa();
                setPergunta(null);
                setEditando(false);
              }}
              onNao={() => setPergunta(null)}
            />
          ) : (
            <Acao perigo onPress={() => setPergunta('todas')}>
              Apagar todas as conversas
            </Acao>
          )}
        </View>
      ) : null}

      {apagada ? (
        <Desfazer texto="Conversa apagada" onDesfazer={() => (restaurarConversa(apagada), setApagada(null))} onFim={() => setApagada(null)} />
      ) : todas ? (
        <Desfazer
          texto="Conversas apagadas"
          onDesfazer={() => {
            todas.conversas.forEach(c => restaurarConversa({ conversa: c, mensagens: todas.mensagens.filter(m => m.conversa === c.id), propostas: [] }));
            restaurarConversa({ conversa: undefined, mensagens: [], propostas: todas.propostas });
            setTodas(null);
          }}
          onFim={() => setTodas(null)}
        />
      ) : null}
    </Tela>
  );
}
