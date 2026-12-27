/* Montar um plano à mão (o grátis: a IA é do Plus, a pessoa monta os próprios planos; Marcel 26/12/2026), e editar um que já existe (?id=).
   Na ordem o quê → onde → até quando → como: o nome e, se quiser, aonde quer chegar; a área; quantas semanas (com o dia de chegada);
   as etapas (o nome, o "cheguei" e o começo e o fim de cada uma; com etapas, o fim do plano é o fim da última), os hábitos (o nome,
   os dias da semana e a etapa; a medida, como 2 L de água, muda na página do hábito) e as tarefas com data (e a etapa).
   ?area= já deixa a área marcada (veio do + de uma área). O botão cheio só no fim: "Começar este plano" ou "Salvar". */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { EscolherArea } from '../../components/EscolherArea';
import { Acao, BlocoCab, Botao, Campo, Marca, Pequena, Redondo, Secao, Tela, Titulo } from '../../components/ui';
import { curto, entre, hoje, novoId, SEMANA_CURTA, somarDias } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { etapasDe, type EtapaComDatas } from '../../dados/etapas';
import type { Habito, Tarefa } from '../../dados/tipos';
import { COR } from '../../tema/cores';
import { comecouPlano } from '../../lib/comeco';
import { evento } from '../../lib/funil';
import { CampoValor } from '../../blocos/dinheiro/pecas';

const TODOS = [0, 1, 2, 3, 4, 5, 6];

/* abrindo direto pelo endereço (?id=), espera os dados do aparelho, para o formulário nascer com o plano */
export default function MontarPlanoPronto() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { pronto } = useLoja();
  if (id && !pronto) return null;
  return <MontarPlano />;
}

function MontarPlano() {
  /* nome: o objetivo que veio do começo (onboarding); comeco: ao criar, vai para o Hoje com o primeiro passo */
  const { id, area: areaParam, nome: nomeParam, comeco } = useLocalSearchParams<{ id?: string; area?: string; nome?: string; comeco?: string }>();
  const { planos, areas, criarPlano, editarPlano } = useLoja();
  const atual = planos.find(p => p.id === id);
  const [nome, setNome] = useState(atual?.nome ?? nomeParam ?? '');
  const [objetivo, setObjetivo] = useState(atual?.objetivo ?? '');
  const [area, setArea] = useState<string | undefined>(atual?.area ?? areaParam ?? (areas.length === 1 ? areas[0].id : undefined));
  const [semanas, setSemanas] = useState(atual?.semanas ?? 4);
  /* o valor a juntar só aparece quando a pessoa diz que o plano é de dinheiro (curadoria, 27/12/2026) */
  const [comDinheiro, setComDinheiro] = useState(!!atual?.juntar);
  const [habitos, setHabitos] = useState<Habito[]>(atual?.habitos ?? []);
  const [tarefas, setTarefas] = useState<Tarefa[]>(atual?.tarefas ?? []);
  const [novoHabito, setNovoHabito] = useState('');
  const [novaTarefa, setNovaTarefa] = useState('');
  const [etapas, setEtapas] = useState<EtapaComDatas[]>(() => (atual ? etapasDe(atual) : []));
  const [novaEtapa, setNovaEtapa] = useState('');
  /* objetivo de dinheiro (se for): quanto juntar; o mês é o do fim do plano */
  const [alvo, setAlvo] = useState<number | null>(atual?.juntar?.alvo ?? null);
  const [erro, setErro] = useState<{ campo: 'nome' | 'itens' | 'area'; texto: string } | null>(null);
  const inicio = atual?.inicio ?? hoje();
  const chega = etapas.length ? etapas[etapas.length - 1].fim : somarDias(inicio, semanas * 7 - 1);
  const ultimoDia = etapas.length ? entre(inicio, chega) : semanas * 7 - 1;
  /* a etapa seguinte começa no dia depois da última, com uma semana */
  const addEtapa = () => {
    if (!novaEtapa.trim()) return;
    const ini = etapas.length ? somarDias(etapas[etapas.length - 1].fim, 1) : inicio;
    setEtapas(l => [...l, { id: novoId(), nome: novaEtapa.trim(), cheguei: '', semanas: 1, inicio: ini, fim: somarDias(ini, 6), chegou: null }]);
    setNovaEtapa('');
  };
  const mudaEtapa = (n: number, f: (e: EtapaComDatas) => EtapaComDatas) => setEtapas(l => l.map((x, i) => (i === n ? f(x) : x)));
  /* a etapa de um hábito ou de uma tarefa: um toque passa para a próxima (Plano todo → 1 → 2 …) */
  const proxEtapa = (atualId?: string) => {
    const i = etapas.findIndex(e => e.id === atualId);
    return i + 1 < etapas.length ? etapas[i + 1].id : undefined;
  };
  const nomeEtapa = (id?: string) => {
    const i = etapas.findIndex(e => e.id === id);
    return i < 0 ? 'Plano todo' : `Etapa ${i + 1}`;
  };

  const addHabito = () => {
    if (!novoHabito.trim()) return;
    setHabitos(h => [...h, { id: '', nome: novoHabito.trim(), alvo: null, dias: TODOS, hora: null }]);
    setNovoHabito('');
    setErro(null);
  };
  const addTarefa = () => {
    if (!novaTarefa.trim()) return;
    setTarefas(t => [...t, { id: '', nome: novaTarefa.trim(), dia: 0 }]);
    setNovaTarefa('');
    setErro(null);
  };
  const salvar = () => {
    if (!nome.trim()) return setErro({ campo: 'nome', texto: 'Dê um nome ao plano, como "Voltar a correr".' });
    const hs = novoHabito.trim() ? [...habitos, { id: '', nome: novoHabito.trim(), alvo: null, dias: TODOS, hora: null }] : habitos;
    const ts = novaTarefa.trim() ? [...tarefas, { id: '', nome: novaTarefa.trim(), dia: 0 }] : tarefas;
    if (!hs.length && !ts.length && !alvo) return setErro({ campo: 'itens', texto: 'Ponha pelo menos um hábito ou uma tarefa, como "Correr 20 min".' });
    if (hs.some(h => !h.dias.length)) return setErro({ campo: 'itens', texto: 'Cada hábito precisa de pelo menos um dia da semana.' });
    if (!area) return setErro({ campo: 'area', texto: 'Escolha a área do plano, ou crie uma.' });
    if (etapas.some(e => e.fim < e.inicio)) return setErro({ campo: 'itens', texto: 'Cada etapa precisa terminar depois de começar.' });
    const es = novaEtapa.trim() ? [...etapas, { id: novoId(), nome: novaEtapa.trim(), cheguei: '', semanas: 1, inicio: etapas.length ? somarDias(etapas[etapas.length - 1].fim, 1) : inicio, fim: somarDias(etapas.length ? somarDias(etapas[etapas.length - 1].fim, 1) : inicio, 6), chegou: null }] : etapas;
    const fimDoPlano = es.length ? es[es.length - 1].fim : somarDias(inicio, semanas * 7 - 1);
    const juntar = alvo ? { alvo, ate: fimDoPlano.slice(0, 7) } : atual?.juntar ? null : undefined;
    const m = { nome, objetivo, semanas, habitos: hs, tarefas: ts, area, juntar, ...(es.length || atual?.etapas?.length ? { etapas: es } : {}) };
    if (atual) {
      editarPlano(atual.id, m);
      router.back();
    } else {
      const p = criarPlano(m);
      if (comeco) {
        evento('onboarding_plano');
        comecouPlano();
        return router.replace({ pathname: '/', params: { primeiro: '1' } });
      }
      router.replace(`/plano/${p.id}`);
    }
  };

  return (
    <Tela voltar={atual ? `/plano/${atual.id}` : '/areas'} estreito>
      <Titulo sobre={atual ? 'Editar' : undefined}>{atual ? atual.nome : 'Novo plano'}</Titulo>
      <Campo
        rotulo="O que você quer?"
        value={nome}
        onChangeText={t => (setNome(t), setErro(null))}
        placeholder="Ex.: Voltar a correr"
        maxLength={80}
        autoFocus={!atual}
        erro={erro?.campo === 'nome' ? erro.texto : undefined}
      />
      <Campo rotulo="Aonde quer chegar (se quiser)" value={objetivo} onChangeText={setObjetivo} placeholder="Ex.: Correr 5 km sem parar" maxLength={200} />
      {comDinheiro ? (
        <CampoValor rotulo="Quanto quer juntar" valor={alvo} onValor={v => (setAlvo(v), setErro(null))} placeholder="Ex.: 5.000" />
      ) : (
        <View className="-mt-2 mb-2">
          <Acao mais onPress={() => setComDinheiro(true)}>É para juntar dinheiro</Acao>
        </View>
      )}

      <EscolherArea valor={area} onEscolher={a => (setArea(a), setErro(null))} />
      {erro?.campo === 'area' ? <Text className="mt-1 text-[15px] text-perigo">{erro.texto}</Text> : null}

      {etapas.length ? null : (
        <>
      <Secao>Até quando?</Secao>
      <View className="flex-row items-center gap-4">
        <Redondo onPress={() => setSemanas(s => Math.max(1, s - 1))} rotulo="Uma semana a menos" sinal="menos" />
        <Text className="text-xl font-bold text-texto">
          <Marca>{semanas === 1 ? '1\u00a0semana' : `${semanas}\u00a0semanas`}</Marca>
        </Text>
        <Redondo onPress={() => setSemanas(s => Math.min(52, s + 1))} rotulo="Uma semana a mais" sinal="mais" />
      </View>
      <Text className="text-[15px] text-apagado">Chega em {curto(somarDias(inicio, semanas * 7 - 1))}</Text>
        </>
      )}

      <View className="mt-6">
        <BlocoCab titulo="Etapas" />
        <Text className="mb-1 text-[15px] text-apagado">{etapas.length ? `O caminho em partes. O plano chega em ${curto(chega)}.` : 'Se quiser, divida o caminho em partes, cada uma com começo e fim.'}</Text>
        {etapas.map((e, n) => (
          <View key={e.id} className="py-2">
            <View className="min-h-toque flex-row items-center gap-2">
              <Text className="text-[17px] text-apagado">{n + 1}.</Text>
              <TextInput
                value={e.nome}
                onChangeText={t => mudaEtapa(n, x => ({ ...x, nome: t }))}
                accessibilityLabel={`Nome da etapa ${n + 1}`}
                className="flex-1 py-2 text-lg font-semibold text-texto"
                style={{ fontSize: 18 }}
                maxLength={60}
              />
              <Pequena onPress={() => setEtapas(l => l.filter((_, i) => i !== n))} rotulo={`Tirar a etapa ${e.nome}`}>
                Tirar
              </Pequena>
            </View>
            <TextInput
              value={e.cheguei}
              onChangeText={t => mudaEtapa(n, x => ({ ...x, cheguei: t }))}
              placeholder="Cheguei quando… (como acertar 7 de 10)"
              placeholderTextColor={COR.apagado}
              accessibilityLabel={`O que conta como cheguei na etapa ${n + 1}`}
              className="py-2 text-texto"
              style={{ fontSize: 17 }}
              maxLength={140}
            />
            <Dia rotulo="Começa" dia={e.inicio} mudar={d => mudaEtapa(n, x => ({ ...x, inicio: d, fim: x.fim < d ? d : x.fim }))} />
            <Dia rotulo="Termina" dia={e.fim} minimo={e.inicio} mudar={d => mudaEtapa(n, x => ({ ...x, fim: d }))} />
          </View>
        ))}
        <Adicionar valor={novaEtapa} mudar={setNovaEtapa} enviar={addEtapa} dica="Nova etapa, como Base de Português" />
      </View>

      <View className="mt-6">
        <BlocoCab titulo="Hábitos" />
        <Text className="mb-1 text-[15px] text-apagado">O que se repete. Toque nos dias para escolher.</Text>
        {habitos.map((h, n) => (
          <View key={h.id || `n${n}`} className="py-2">
            <View className="min-h-toque flex-row items-center gap-2">
              <TextInput
                value={h.nome}
                onChangeText={t => setHabitos(l => l.map((x, i) => (i === n ? { ...x, nome: t } : x)))}
                accessibilityLabel="Nome do hábito"
                className="flex-1 py-2 text-lg font-semibold text-texto"
                style={{ fontSize: 18 }}
                maxLength={80}
              />
              <Pequena onPress={() => setHabitos(l => l.filter((_, i) => i !== n))} rotulo={`Tirar ${h.nome}`}>
                Tirar
              </Pequena>
            </View>
            <View className="flex-row" accessibilityRole="radiogroup" accessibilityLabel={`Dias de ${h.nome}`}>
              {TODOS.map(dia => {
                const sel = h.dias.includes(dia);
                return (
                  <Pressable
                    key={dia}
                    onPress={() => setHabitos(l => l.map((x, i) => (i === n ? { ...x, dias: sel ? x.dias.filter(y => y !== dia) : [...x.dias, dia] } : x)))}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: sel }}
                    accessibilityLabel={SEMANA_CURTA[dia]}
                    className="min-h-toque flex-1 items-center justify-center"
                  >
                    <Text className={`text-[15px] ${sel ? 'font-bold text-texto' : 'text-apagado'}`}>{sel ? <Marca>{SEMANA_CURTA[dia]}</Marca> : SEMANA_CURTA[dia]}</Text>
                  </Pressable>
                );
              })}
            </View>
            {etapas.length ? (
              <View className="items-start">
              <Pequena onPress={() => setHabitos(l => l.map((x, i) => (i === n ? { ...x, etapa: proxEtapa(x.etapa) } : x)))} rotulo={`Em que etapa: ${nomeEtapa(h.etapa)}. Toque para trocar`}>
                {nomeEtapa(h.etapa)}
              </Pequena>
              </View>
            ) : null}
          </View>
        ))}
        <Adicionar valor={novoHabito} mudar={setNovoHabito} enviar={addHabito} dica="Novo hábito, como Correr 20 min" />
      </View>

      <View className="mt-6">
        <BlocoCab titulo="Tarefas com data" />
        <Text className="mb-1 text-[15px] text-apagado">O que se faz uma vez. Use − e + para mudar o dia.</Text>
        {tarefas.map((t, n) => (
          <View key={t.id || `t${n}`} className="py-2">
            <View className="min-h-toque flex-row items-center gap-2">
              <TextInput
                value={t.nome}
                onChangeText={v => setTarefas(l => l.map((x, i) => (i === n ? { ...x, nome: v } : x)))}
                accessibilityLabel="Nome da tarefa"
                className="flex-1 py-2 text-texto"
                style={{ fontSize: 18 }}
                maxLength={80}
              />
              <Pequena onPress={() => setTarefas(l => l.filter((_, i) => i !== n))} rotulo={`Tirar ${t.nome}`}>
                Tirar
              </Pequena>
            </View>
            <View className="flex-row items-center gap-1">
              <Pequena onPress={() => setTarefas(l => l.map((x, i) => (i === n ? { ...x, dia: Math.max(0, x.dia - 1) } : x)))} rotulo="Um dia antes">
                −
              </Pequena>
              <Text className="text-[17px] text-texto">{curto(somarDias(inicio, t.dia))}</Text>
              <Pequena onPress={() => setTarefas(l => l.map((x, i) => (i === n ? { ...x, dia: Math.min(ultimoDia, x.dia + 1) } : x)))} rotulo="Um dia depois">
                +
              </Pequena>
              {t.dia === 0 ? <Text className="ml-1 text-[15px] text-apagado">o primeiro dia</Text> : null}
              {etapas.length ? (
                <Pequena onPress={() => setTarefas(l => l.map((x, i) => (i === n ? { ...x, etapa: proxEtapa(x.etapa) } : x)))} rotulo={`Em que etapa: ${nomeEtapa(t.etapa)}. Toque para trocar`}>
                  {nomeEtapa(t.etapa)}
                </Pequena>
              ) : null}
            </View>
          </View>
        ))}
        <Adicionar valor={novaTarefa} mudar={setNovaTarefa} enviar={addTarefa} dica="Nova tarefa, como Comprar tênis" />
      </View>
      {erro?.campo === 'itens' ? <Text className="mt-2 text-[15px] text-perigo">{erro.texto}</Text> : null}

      <View className="mt-8">
        <Botao onPress={salvar}>{atual ? 'Salvar' : 'Começar este plano'}</Botao>
      </View>
      {!atual ? (
        <View className="mt-2 items-center">
          <Acao href={{ pathname: '/conversa', params: area ? { area } : {} }}>Ou peça ao Nivo para montar</Acao>
        </View>
      ) : null}
    </Tela>
  );
}

/* a linha de acrescentar: o + e o campo; Enter ou o botão acrescenta */
function Adicionar({ valor, mudar, enviar, dica }: { valor: string; mudar: (t: string) => void; enviar: () => void; dica: string }) {
  return (
    <View className="min-h-[52px] flex-row items-center gap-3">
      <Pressable onPress={enviar} accessibilityRole="button" accessibilityLabel={dica} className="min-h-toque min-w-toque items-center justify-center -ml-2.5">
        <Text className="text-2xl text-texto">+</Text>
      </Pressable>
      <TextInput
        value={valor}
        onChangeText={mudar}
        onSubmitEditing={enviar}
        placeholder={dica}
        placeholderTextColor={COR.apagado}
        returnKeyType="done"
        accessibilityLabel={dica}
        className="flex-1 py-3 text-texto"
        style={{ fontSize: 17 }}
        maxLength={80}
      />
    </View>
  );
}

/* um dia com − e +, como a data das tarefas */
function Dia({ rotulo, dia, mudar, minimo }: { rotulo: string; dia: string; mudar: (d: string) => void; minimo?: string }) {
  return (
    <View className="flex-row items-center gap-1">
      <Text className="w-20 text-[15px] text-apagado">{rotulo}</Text>
      <Pequena onPress={() => mudar(minimo && somarDias(dia, -1) < minimo ? minimo : somarDias(dia, -1))} rotulo={`${rotulo} um dia antes`}>
        −
      </Pequena>
      <Text className="text-[17px] text-texto">{curto(dia)}</Text>
      <Pequena onPress={() => mudar(somarDias(dia, 1))} rotulo={`${rotulo} um dia depois`}>
        +
      </Pequena>
    </View>
  );
}
