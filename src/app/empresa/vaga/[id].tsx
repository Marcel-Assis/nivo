/* Candidatos de uma vaga, em ordem explicável, e a resposta para todos: cada um recebe situação e feedback. */
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { avaliar, CartaoCandidato } from '../../../components/CartaoCandidato';
import { useEmpresa } from '../../../components/AreaEmpresa';
import { BotaoChamar } from '../../../components/BotaoChamar';
import { Aviso, Botao, Campo, Ficha, Secao, Selo, Tela, Titulo, faixa } from '../../../components/ui';
import {
  SITUACOES,
  candidatosDaVaga,
  fecharVaga,
  nomeSituacao,
  responder,
  vagasDaEmpresa,
  type Candidato,
  type LinhaVaga,
  type Situacao,
} from '../../../dados/empresa';
import { competencia } from '../../../dados/exemplos';

export default function CandidatosDaVaga() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { empresa } = useEmpresa();
  const [vaga, setVaga] = useState<LinhaVaga | null>(null);
  const [lista, setLista] = useState<Candidato[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [massa, setMassa] = useState('');

  const carregar = useCallback(async () => {
    try {
      const [vs, cs] = await Promise.all([vagasDaEmpresa(empresa!.id), candidatosDaVaga(id)]);
      const v = vs.find(x => x.id === id) ?? null;
      setVaga(v);
      setLista(cs.sort((a, b) => avaliar(b, v?.exige ?? []).pontos - avaliar(a, v?.exige ?? []).pontos));
    } catch {
      setErro('Não deu para carregar a vaga. Confira a internet e recarregue.');
    }
  }, [empresa, id]);
  useEffect(() => {
    carregar();
  }, [carregar]);

  if (!vaga)
    return (
      <Tela voltar="/empresa">
        <Text className="text-base text-apagado">{erro ?? 'Carregando…'}</Text>
      </Tela>
    );

  const semResposta = (lista ?? []).filter(c => !c.candidatura || ['enviada', 'em_analise'].includes(c.candidatura.situacao));
  const fazer = async (f: () => Promise<{ erro?: string }>) => {
    setErro(null);
    const r = await f();
    if (r.erro) setErro(r.erro);
    await carregar();
  };

  return (
    <Tela voltar="/empresa">
      <Titulo sub={`${vaga.cidade} · ${faixa([vaga.salario_min, vaga.salario_max])} · ${vaga.contrato}`}>{vaga.titulo}</Titulo>
      <View className="mb-4 flex-row flex-wrap items-center gap-2">
        <Selo cor={vaga.aberta ? 'nivel' : 'neutro'}>{vaga.aberta ? 'Aberta' : 'Fechada'}</Selo>
        {vaga.exige.map(x => (
          <Selo key={x}>{competencia(x)?.nome ?? x}</Selo>
        ))}
      </View>
      <View className="flex-row">
        <Botao tipo="secundario" onPress={() => fazer(() => fecharVaga(vaga.id, !vaga.aberta))}>
          {vaga.aberta ? 'Fechar a vaga' : 'Reabrir a vaga'}
        </Botao>
      </View>
      {erro ? <Aviso>{erro}</Aviso> : null}

      <Secao>{`Candidatos (${lista?.length ?? 0})`}</Secao>
      <Text className="mb-3 text-base text-apagado">
        Só chega quem passou nas provas das competências da vaga. A ordem segue as competências aprovadas e a nota, e ninguém paga
        para subir.
      </Text>
      {lista?.length === 0 ? <Text className="text-base text-apagado">Ninguém se candidatou ainda.</Text> : null}
      {(lista ?? []).map((c, i) => (
        <CartaoCandidato key={c.usuario} c={c} exige={vaga.exige} posicao={i + 1}>
          <BotaoChamar candidato={c.usuario} vaga={vaga.id} />
          <Resposta c={c} onResponder={(s, fb) => fazer(() => responder(vaga.id, [c.usuario], s, fb))} />
        </CartaoCandidato>
      ))}

      {semResposta.length > 1 ? (
        <View className="mt-6 rounded-2xl border border-borda bg-cartao p-5">
          <Text className="text-lg font-semibold text-texto">{`Responder a todos sem resposta (${semResposta.length})`}</Text>
          <Text className="mb-3 mt-1 text-base text-apagado">Todo mundo recebe resposta no Nivo. Escreva o que podem melhorar para a próxima.</Text>
          <Campo rotulo="Feedback para todos" multilinha value={massa} onChangeText={setMassa} maxLength={2000} />
          <View className="flex-row">
            <Botao onPress={() => fazer(() => responder(vaga.id, semResposta.map(c => c.usuario), 'nao_selecionado', massa))}>
              Marcar como não selecionados e enviar
            </Botao>
          </View>
        </View>
      ) : null}
    </Tela>
  );
}

function Resposta({ c, onResponder }: { c: Candidato; onResponder: (s: Situacao, feedback: string) => void }) {
  const [situacao, setSituacao] = useState<Situacao>(c.candidatura?.situacao ?? 'enviada');
  const [feedback, setFeedback] = useState(c.candidatura?.feedback ?? '');
  return (
    <View className="mt-4 border-t border-borda pt-4">
      <Text className="mb-2 text-sm text-apagado">{`Situação: ${nomeSituacao(c.candidatura?.situacao ?? 'enviada')}`}</Text>
      <View className="mb-3 flex-row flex-wrap gap-2">
        {SITUACOES.map(s => (
          <Ficha key={s.id} ativa={situacao === s.id} onPress={() => setSituacao(s.id)}>
            {s.nome}
          </Ficha>
        ))}
      </View>
      <Campo rotulo="Feedback para o candidato" multilinha value={feedback} onChangeText={setFeedback} maxLength={2000} />
      <View className="flex-row">
        <Botao tipo="secundario" desligado={situacao === 'enviada'} onPress={() => onResponder(situacao, feedback)}>
          Enviar resposta
        </Botao>
      </View>
    </View>
  );
}
