/* A prova de uma competência: sorteia PERGUNTAS_POR_PROVA do banco, sem voltar atrás; passa com NOTA_PARA_PASSAR.
   Tentativas limitadas por dia e espera entre elas (src/dados/progresso.ts). */
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Botao, Cartao, Tela } from '../../components/ui';
import { NOTA_PARA_PASSAR, PERGUNTAS_POR_PROVA, TENTATIVAS_POR_DIA, competencia, questoesDe, type Questao } from '../../dados/exemplos';
import { liberaEm, useProgresso } from '../../dados/progresso';

/* Fisher-Yates: embaralha de verdade (o sort com Math.random puxa para a ordem original). */
function embaralhar<T>(lista: T[]): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Sorteia as perguntas e embaralha as opções de cada uma, para a resposta certa não ficar sempre no mesmo lugar. */
const sortear = (qs: Questao[], n: number): Questao[] =>
  embaralhar(qs)
    .slice(0, n)
    .map(q => {
      const ordem = embaralhar(q.opcoes.map((_, k) => k));
      return { ...q, opcoes: ordem.map(k => q.opcoes[k]), certa: ordem.indexOf(q.certa) };
    });
const hora = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export default function Prova() {
  const { competencia: cid } = useLocalSearchParams<{ competencia: string }>();
  const c = competencia(cid);
  const { tentativas, registrarTentativa } = useProgresso();
  const [rodada, setRodada] = useState(0);
  const questoes = useMemo(() => sortear(questoesDe(cid), PERGUNTAS_POR_PROVA), [cid, rodada]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(-1); // -1 = antes de começar
  const [escolha, setEscolha] = useState<number | null>(null);
  const [acertos, setAcertos] = useState(0);
  const [fim, setFim] = useState<number | null>(null);

  if (!c) return <Tela voltar="/aprender" estreito><Text className="text-texto">Prova não encontrada.</Text></Tela>;

  const ts = tentativas[cid] ?? [];
  const bloqueio = liberaEm(ts);

  if (fim !== null) {
    const passou = fim >= NOTA_PARA_PASSAR;
    return (
      <Tela voltar="/aprender" estreito>
        <Cartao destaque={passou}>
          <Text className="text-base text-apagado">{c.nome}</Text>
          <Text className="mt-1 text-4xl font-bold text-texto">{Math.round(fim * 100)}%</Text>
          <Text className="mt-2 text-lg text-texto">{passou ? 'Aprovado! A competência já está no seu perfil.' : `Faltou pouco. Precisa de ${NOTA_PARA_PASSAR * 100}%.`}</Text>
          {!passou ? <Text className="mt-1 text-base text-apagado">Revise os cursos gratuitos e tente de novo depois da espera.</Text> : null}
        </Cartao>
        <Botao onPress={() => router.back()}>Voltar</Botao>
      </Tela>
    );
  }

  if (i === -1) {
    return (
      <Tela voltar="/aprender" estreito>
        <Text className="text-3xl font-bold text-texto">Prova de {c.nome}</Text>
        <Text className="mt-3 text-base leading-6 text-apagado">
          {PERGUNTAS_POR_PROVA} perguntas sorteadas. Passa com {NOTA_PARA_PASSAR * 100}%. Até {TENTATIVAS_POR_DIA} tentativas por dia, com
          espera entre elas. Não dá para voltar a uma pergunta.
        </Text>
        <Text className="mt-2 text-base text-apagado">Tentativas até agora: {ts.length}</Text>
        <View className="mt-6">
          {bloqueio ? (
            <>
              <Botao desligado>Começar</Botao>
              <Text className="mt-2 text-center text-sm text-apagado">Próxima tentativa liberada às {hora(bloqueio)}.</Text>
            </>
          ) : (
            <Botao onPress={() => { setRodada(r => r + 1); setAcertos(0); setI(0); }}>Começar</Botao>
          )}
        </View>
      </Tela>
    );
  }

  const q = questoes[i];
  const responder = () => {
    if (escolha === null) return;
    const certos = acertos + (escolha === q.certa ? 1 : 0);
    setEscolha(null);
    if (i + 1 < questoes.length) {
      setAcertos(certos);
      setI(i + 1);
    } else {
      const nota = certos / questoes.length;
      registrarTentativa(cid, nota);
      setFim(nota);
    }
  };

  return (
    <Tela voltar="/aprender" estreito>
      <Text className="text-sm text-apagado">
        Pergunta {i + 1} de {questoes.length}
      </Text>
      <View className="my-3 h-1.5 overflow-hidden rounded-full bg-borda">
        <View className="h-full bg-nivel-forte" style={{ width: `${(i / questoes.length) * 100}%` }} />
      </View>
      <Text className="mb-5 mt-2 text-2xl font-semibold leading-8 text-texto">{q.enunciado}</Text>
      {q.opcoes.map((o, k) => (
        <Pressable
          key={k}
          onPress={() => setEscolha(k)}
          accessibilityRole="radio"
          accessibilityState={{ checked: escolha === k }}
          className={`mb-3 min-h-toque rounded-2xl border p-4 ${escolha === k ? 'border-nivel-forte bg-nivel-suave' : 'border-borda bg-cartao'}`}
        >
          <Text className="text-base text-texto">{o}</Text>
        </Pressable>
      ))}
      <View className="mt-3">
        <Botao desligado={escolha === null} onPress={responder}>
          {i + 1 < questoes.length ? 'Próxima' : 'Terminar'}
        </Botao>
      </View>
    </Tela>
  );
}
