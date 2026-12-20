import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Botao, Cartao, Secao, Selo, Tela, Titulo } from '../../components/ui';
import { COMPETENCIAS, vaga } from '../../dados/exemplos';
import { aprovado, melhorNota, useProgresso } from '../../dados/progresso';

export default function Perfil() {
  const { nome, setNome, tentativas, candidaturas, apagarTudo } = useProgresso();
  const [texto, setTexto] = useState(nome);
  const provadas = COMPETENCIAS.filter(c => aprovado(tentativas[c.id]));

  return (
    <Tela>
      <Titulo sub="Tudo fica guardado neste aparelho por enquanto.">Perfil</Titulo>

      <Text className="mb-2 text-base text-apagado">Como quer ser chamado?</Text>
      <TextInput
        value={texto}
        onChangeText={setTexto}
        onBlur={() => setNome(texto.trim())}
        onSubmitEditing={() => setNome(texto.trim())}
        placeholder="Seu nome"
        placeholderTextColor="#6B7280"
        className="min-h-toque rounded-2xl border border-borda bg-cartao px-4 py-3 text-texto"
        style={{ fontSize: 17 }}
      />

      <Secao>Competências provadas</Secao>
      <Text className="mb-3 text-base text-apagado">Valem em todas as vagas que pedem a mesma competência.</Text>
      {provadas.length === 0 ? (
        <Text className="text-base text-apagado">Nenhuma ainda. Comece por Aprender ou por uma vaga.</Text>
      ) : (
        <View className="flex-row flex-wrap gap-2">
          {provadas.map(c => (
            <Selo key={c.id} cor="nivel">
              {`${c.nome} · ${Math.round((melhorNota(tentativas[c.id]) ?? 0) * 100)}%`}
            </Selo>
          ))}
        </View>
      )}

      <Secao>Candidaturas</Secao>
      {candidaturas.length === 0 ? (
        <Text className="text-base text-apagado">Nenhuma candidatura ainda.</Text>
      ) : (
        candidaturas.map(c => {
          const v = vaga(c.vaga);
          return (
            <Cartao key={c.vaga} href={`/vaga/${c.vaga}`}>
              <Text className="text-lg font-semibold text-texto">{v?.titulo}</Text>
              <Text className="text-base text-apagado">
                {v?.empresa} · enviada em {new Date(c.quando).toLocaleDateString('pt-BR')}
              </Text>
              <Text className="mt-1 text-sm text-alerta">Aguardando resposta</Text>
            </Cartao>
          );
        })
      )}

      <View className="mt-10">
        <Botao tipo="secundario" onPress={apagarTudo}>
          Apagar meu progresso neste aparelho
        </Botao>
      </View>
    </Tela>
  );
}
