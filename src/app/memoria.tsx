/* "O que o Nivo sabe de você" (Você › O que o Nivo sabe de você; frente 05). Caderno: só texto, sem cartões. Os itens em grupos
   (Rotina e tempo livre, Do que você gosta…); tocar num item abre o campo ali mesmo para mudar ou apagar (apagar tem Desfazer).
   "+ Contar algo de você" acrescenta à mão. O Nivo também guarda aqui pela conversa e diz quando usou. */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ASSUNTOS, type Assunto, type ItemMemoria, useMemoria } from '../assistente/memoria';
import { Acao, Aviso, Botao, CampoIA, Campo, Desfazer, Ficha, Frase, Secao, Tela, Titulo } from '../components/ui';
import { useLoja } from '../dados/loja';

export default function Memoria() {
  const m = useMemoria();
  const { areas } = useLoja(); // o fato que é de uma área diz qual (Roda da Vida, 30/12/2026)
  const [aberto, setAberto] = useState<string | null>(null); // id do item aberto, ou 'novo'
  const [texto, setTexto] = useState('');
  const [assunto, setAssunto] = useState<Assunto>('rotina');
  const [erroCampo, setErroCampo] = useState<string | undefined>();
  const [apagado, setApagado] = useState<ItemMemoria | null>(null);

  const abrir = (i?: ItemMemoria) => {
    setAberto(i ? i.id : 'novo');
    setTexto(i?.texto ?? '');
    setAssunto(i?.assunto ?? 'rotina');
    setErroCampo(undefined);
  };
  const salvar = () => {
    if (!texto.trim()) return setErroCampo('Escreva em poucas palavras, como "Rendo mais de manhã".');
    if (aberto === 'novo') m.adicionar(texto, assunto);
    else if (aberto) m.mudar(aberto, texto, assunto);
    setAberto(null);
  };
  const apagar = (id: string) => {
    const i = m.apagar(id);
    setAberto(null);
    if (i) setApagado(i);
  };

  const formulario = (
    <View className="mt-2">
      <Campo
        rotulo="O que o Nivo deve saber"
        value={texto}
        onChangeText={t => {
          setTexto(t);
          setErroCampo(undefined);
        }}
        placeholder="Ex.: Trabalho em escala 12x36"
        maxLength={160}
        autoFocus
        erro={erroCampo}
        onSubmitEditing={salvar}
      />
      <View className="-mt-1 mb-3 flex-row flex-wrap gap-x-3">
        {ASSUNTOS.map(a => (
          <Ficha key={a.k} ativa={assunto === a.k} onPress={() => setAssunto(a.k)}>
            {a.nome}
          </Ficha>
        ))}
      </View>
      <Botao onPress={salvar}>Guardar</Botao>
      <View className="mt-1 flex-row gap-6">
        <Acao onPress={() => setAberto(null)}>Cancelar</Acao>
        {aberto && aberto !== 'novo' ? <Acao perigo onPress={() => apagar(aberto)}>Apagar</Acao> : null}
      </View>
    </View>
  );

  return (
    <Tela voltar="/voce" estreito>
      <CampoIA texto="Conte algo de você ao Nivo…" />
      <Titulo sobre="Você">O que o Nivo sabe de você</Titulo>
      <Text className="-mt-2 mb-2 text-[17px] leading-6 text-apagado">
        O Nivo usa isto para montar e ajustar seus objetivos e diz quando usou. Mude ou apague o que quiser.
      </Text>
      {!m.naConta ? <Text className="mb-2 text-[15px] text-apagado">Sem conta, fica só neste aparelho e sobe quando você entrar.</Text> : null}
      {m.erro ? <Aviso>{m.erro}</Aviso> : null}

      {m.pronto && !m.itens.length && aberto !== 'novo' ? (
        <View className="mt-4">
          <Frase>Ainda nada guardado.</Frase>
          <Text className="-mt-3 mb-2 text-[17px] leading-6 text-apagado">Conte seu horário, sua escala ou o que já tentou. O Nivo também guarda quando você conta na conversa.</Text>
        </View>
      ) : null}

      {ASSUNTOS.map(a => {
        const doGrupo = m.itens.filter(i => i.assunto === a.k);
        if (!doGrupo.length) return null;
        return (
          <View key={a.k}>
            <Secao>{a.nome}</Secao>
            {doGrupo.map(i =>
              aberto === i.id ? (
                <View key={i.id}>{formulario}</View>
              ) : (
                <Pressable
                  key={i.id}
                  onPress={() => abrir(i)}
                  accessibilityRole="button"
                  accessibilityLabel={`Mudar: ${i.texto}`}
                  className="min-h-[48px] justify-center py-2 active:opacity-70"
                >
                  <Text className="text-[17px] leading-6 text-texto">{i.texto}</Text>
                  {i.area || i.origem === 'ivo' ? (
                    <Text className="mt-0.5 text-[15px] text-apagado">
                      {[i.area ? `Só de ${areas.find(a => a.id === i.area)?.nome ?? 'uma área'}` : null, i.origem === 'ivo' ? 'o Nivo guardou da conversa' : null].filter(Boolean).join(' · ')}
                    </Text>
                  ) : null}
                </Pressable>
              ),
            )}
          </View>
        );
      })}

      <View className="mt-5">
        {aberto === 'novo' ? (
          formulario
        ) : m.cheia ? (
          <Text className="text-[15px] text-apagado">Já são 80 coisas guardadas. Apague o que não vale mais para contar algo novo.</Text>
        ) : (
          <Acao mais onPress={() => abrir()}>
            Contar algo de você
          </Acao>
        )}
      </View>

      {apagado ? (
        <Desfazer
          texto="Apagado"
          onDesfazer={() => {
            m.restaurar(apagado);
            setApagado(null);
          }}
          onFim={() => setApagado(null)}
        />
      ) : null}
    </Tela>
  );
}
