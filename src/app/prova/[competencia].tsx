/* A prova de uma competência: sorteia PERGUNTAS_POR_PROVA, sem voltar atrás; passa com NOTA_PARA_PASSAR.
   Com conta, é a prova valendo: o servidor sorteia, corrige e grava (src/dados/provaServidor.ts), e é essa nota que a
   empresa vê. Sem conta, usa o banco local e a nota fica só no aparelho. Tentativas limitadas e espera entre elas. */
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Botao, Cartao, Tela } from '../../components/ui';
import { NOTA_PARA_PASSAR, PERGUNTAS_POR_PROVA, TENTATIVAS_POR_DIA, competencia, questoesDe, type Questao } from '../../dados/exemplos';
import { useConta } from '../../dados/conta';
import { liberaEm, useProgresso } from '../../dados/progresso';
import { entregarNoServidor, sortearNoServidor } from '../../dados/provaServidor';
import { Aviso } from '../../components/ui';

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
/* Cada pergunta guarda a ordem original das opções (original[k] = índice da opção mostrada em k), que é o que o servidor corrige. */
type Pergunta = Questao & { original: number[] };
const misturar = (q: Questao): Pergunta => {
  const ordem = embaralhar(q.opcoes.map((_, k) => k));
  return { ...q, opcoes: ordem.map(k => q.opcoes[k]), certa: ordem.indexOf(q.certa), original: ordem };
};
const sortear = (qs: Questao[], n: number): Pergunta[] => embaralhar(qs).slice(0, n).map(misturar);
const hora = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export default function Prova() {
  const { competencia: cid } = useLocalSearchParams<{ competencia: string }>();
  const c = competencia(cid);
  const { tentativas, registrarTentativa } = useProgresso();
  const { usuario } = useConta();
  const [rodada, setRodada] = useState(0);
  const locais = useMemo(() => sortear(questoesDe(cid), PERGUNTAS_POR_PROVA), [cid, rodada]); // eslint-disable-line react-hooks/exhaustive-deps
  const [doServidor, setDoServidor] = useState<{ id: string; perguntas: Pergunta[] } | null>(null);
  const questoes = usuario && doServidor ? doServidor.perguntas : locais;
  const [respostas, setRespostas] = useState<Record<string, number>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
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

  async function comecar() {
    setErro(null);
    setAcertos(0);
    setRespostas({});
    if (!usuario) {
      setRodada(r => r + 1);
      setI(0);
      return;
    }
    setOcupado(true);
    const r = await sortearNoServidor(cid);
    setOcupado(false);
    if (r.erro || !r.prova) return setErro(r.erro ?? null);
    setDoServidor({ id: r.prova.id, perguntas: r.prova.questoes.map(q => misturar({ ...q, competencia: cid, certa: 0 })) });
    setI(0);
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
        <Text className="mt-2 text-base text-apagado">
          {usuario
            ? 'Prova valendo: a nota fica na sua conta e as empresas veem.'
            : 'Sem conta, a nota fica só neste aparelho e as empresas não veem.'}
        </Text>
        {erro ? <View className="mt-4"><Aviso>{erro}</Aviso></View> : null}
        <View className="mt-6">
          {bloqueio && !usuario ? (
            <>
              <Botao desligado>Começar</Botao>
              <Text className="mt-2 text-center text-sm text-apagado">Próxima tentativa liberada às {hora(bloqueio)}.</Text>
            </>
          ) : (
            <Botao desligado={ocupado} onPress={comecar}>{ocupado ? 'Abrindo…' : 'Começar'}</Botao>
          )}
        </View>
      </Tela>
    );
  }

  const q = questoes[i];
  const responder = async () => {
    if (escolha === null) return;
    const certos = acertos + (escolha === q.certa ? 1 : 0);
    const todas = { ...respostas, [q.id]: q.original[escolha] };
    setEscolha(null);
    if (i + 1 < questoes.length) {
      setAcertos(certos);
      setRespostas(todas);
      setI(i + 1);
      return;
    }
    if (usuario && doServidor) {
      setOcupado(true);
      const r = await entregarNoServidor(doServidor.id, todas);
      setOcupado(false);
      if (r.erro || !r.resultado) {
        setErro(r.erro ?? null);
        setI(-1);
        return;
      }
      const nota = r.resultado.acertos / r.resultado.total;
      registrarTentativa(cid, nota, { quando: new Date(r.resultado.feita_em).getTime() });
      setDoServidor(null);
      setFim(nota);
      return;
    }
    const nota = certos / questoes.length;
    registrarTentativa(cid, nota);
    setFim(nota);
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
        <Botao desligado={escolha === null || ocupado} onPress={responder}>
          {i + 1 < questoes.length ? 'Próxima' : 'Terminar'}
        </Botao>
      </View>
    </Tela>
  );
}
