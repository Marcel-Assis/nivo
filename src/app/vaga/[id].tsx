import { Stack, useLocalSearchParams } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { CursoLinha } from '../../components/CursoLinha';
import { Botao, Cartao, Secao, Selo, Tela, reais } from '../../components/ui';
import { competencia, cursosDe, vaga } from '../../dados/exemplos';
import { aprovado, melhorNota, useProgresso } from '../../dados/progresso';

export default function VagaTela() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const v = vaga(id);
  const { tentativas, candidaturas, podeCandidatar, candidatar } = useProgresso();
  if (!v) return <Tela><Text className="text-texto">Vaga não encontrada.</Text></Tela>;

  const candidatou = candidaturas.some(c => c.vaga === v.id);
  const faltam = v.exige.filter(c => !aprovado(tentativas[c]));

  return (
    <Tela>
      <Stack.Screen options={{ title: v.titulo }} />
      <View className="mb-3 flex-row flex-wrap gap-2">
        <Selo>Vaga de exemplo</Selo>
        <Selo>{v.contrato}</Selo>
        <Selo>{v.modelo}</Selo>
      </View>
      <Text className="text-3xl font-bold text-texto">{v.titulo}</Text>
      <Text className="mt-1 text-lg text-apagado">{v.empresa}</Text>
      <Text className="mt-3 text-2xl font-bold text-texto">
        {reais(v.salario[0])} a {reais(v.salario[1])}
      </Text>
      <View className="mt-3 flex-row items-center gap-2">
        <MapPin size={18} color="#9AA3AF" />
        <Text className="flex-1 text-base text-apagado">
          {v.endereco} · {v.bairro}, {v.cidade}
        </Text>
      </View>
      <Text className="mt-4 text-base leading-6 text-texto">{v.descricao}</Text>

      <Secao>O que a vaga exige</Secao>
      {v.exige.map(cid => {
        const c = competencia(cid)!;
        const ts = tentativas[cid];
        const nota = melhorNota(ts);
        const ok = aprovado(ts);
        return (
          <Cartao key={cid} destaque={ok}>
            <View className="flex-row items-center justify-between gap-2">
              <Text className="flex-1 text-lg font-semibold text-texto">{c.nome}</Text>
              {ok ? <Selo cor="nivel">Aprovado</Selo> : nota !== null ? <Selo cor="alerta">Melhor nota {Math.round(nota * 100)}%</Selo> : <Selo>A fazer</Selo>}
            </View>
            {!ok ? (
              <>
                <Text className="mb-1 mt-2 text-sm text-apagado">Cursos gratuitos sugeridos</Text>
                {cursosDe(cid).map(curso => (
                  <CursoLinha key={curso.id} curso={curso} />
                ))}
                <View className="mt-3">
                  <Botao href={`/prova/${cid}`}>Fazer a prova</Botao>
                </View>
              </>
            ) : null}
          </Cartao>
        );
      })}

      <View className="mt-4">
        {candidatou ? (
          <Cartao destaque>
            <Text className="text-lg font-semibold text-texto">Candidatura enviada</Text>
            <Text className="mt-1 text-base text-apagado">
              Você recebe resposta da empresa aqui, com o que pode melhorar se não for desta vez.
            </Text>
          </Cartao>
        ) : (
          <>
            <Botao desligado={!podeCandidatar(v.id)} onPress={() => candidatar(v.id)}>
              Candidatar-me
            </Botao>
            {faltam.length ? (
              <Text className="mt-2 text-center text-sm text-apagado">
                Falta passar em: {faltam.map(c => competencia(c)?.nome).join(', ')}
              </Text>
            ) : null}
          </>
        )}
      </View>
    </Tela>
  );
}
