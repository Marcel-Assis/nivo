/* Montar um plano à mão (o grátis: a IA é do Plus, a pessoa monta os próprios planos; Marcel 26/12/2026), e editar um que já existe (?id=).
   Na ordem o quê → onde → até quando → como: o nome e, se quiser, aonde quer chegar; a área; quantas semanas (com o dia de chegada);
   os hábitos (o nome e os dias da semana; a medida, como 2 L de água, muda na página do hábito) e as tarefas com data.
   ?area= já deixa a área marcada (veio do + de uma área). O botão cheio só no fim: "Começar este plano" ou "Salvar". */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { EscolherArea } from '../../components/EscolherArea';
import { Acao, BlocoCab, Botao, Campo, Marca, Pequena, Secao, Tela, Titulo } from '../../components/ui';
import { curto, hoje, SEMANA_CURTA, somarDias } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import type { Habito, Tarefa } from '../../dados/tipos';
import { COR } from '../../tema/cores';

const TODOS = [0, 1, 2, 3, 4, 5, 6];

export default function MontarPlano() {
  const { id, area: areaParam } = useLocalSearchParams<{ id?: string; area?: string }>();
  const { planos, areas, criarPlano, editarPlano } = useLoja();
  const atual = planos.find(p => p.id === id);
  const [nome, setNome] = useState(atual?.nome ?? '');
  const [objetivo, setObjetivo] = useState(atual?.objetivo ?? '');
  const [area, setArea] = useState<string | undefined>(atual?.area ?? areaParam ?? (areas.length === 1 ? areas[0].id : undefined));
  const [semanas, setSemanas] = useState(atual?.semanas ?? 4);
  const [habitos, setHabitos] = useState<Habito[]>(atual?.habitos ?? []);
  const [tarefas, setTarefas] = useState<Tarefa[]>(atual?.tarefas ?? []);
  const [novoHabito, setNovoHabito] = useState('');
  const [novaTarefa, setNovaTarefa] = useState('');
  const [erro, setErro] = useState<{ campo: 'nome' | 'itens' | 'area'; texto: string } | null>(null);
  const inicio = atual?.inicio ?? hoje();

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
    if (!hs.length && !ts.length) return setErro({ campo: 'itens', texto: 'Ponha pelo menos um hábito ou uma tarefa, como "Correr 20 min".' });
    if (hs.some(h => !h.dias.length)) return setErro({ campo: 'itens', texto: 'Cada hábito precisa de pelo menos um dia da semana.' });
    if (!area) return setErro({ campo: 'area', texto: 'Escolha a área do plano, ou crie uma.' });
    const m = { nome, objetivo, semanas, habitos: hs, tarefas: ts, area };
    if (atual) {
      editarPlano(atual.id, m);
      router.back();
    } else {
      const p = criarPlano(m);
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
        placeholder="Voltar a correr"
        maxLength={80}
        autoFocus={!atual}
        erro={erro?.campo === 'nome' ? erro.texto : undefined}
      />
      <Campo rotulo="Aonde quer chegar (se quiser)" value={objetivo} onChangeText={setObjetivo} placeholder="Correr 5 km sem parar" maxLength={200} />

      <EscolherArea valor={area} onEscolher={a => (setArea(a), setErro(null))} />
      {erro?.campo === 'area' ? <Text className="mt-1 text-[15px] text-perigo">{erro.texto}</Text> : null}

      <Secao>Até quando?</Secao>
      <View className="flex-row items-center gap-1">
        <Pequena onPress={() => setSemanas(s => Math.max(1, s - 1))} rotulo="Uma semana a menos">
          −
        </Pequena>
        <Text className="text-xl font-bold text-texto">
          <Marca>{semanas === 1 ? '1\u00a0semana' : `${semanas}\u00a0semanas`}</Marca>
        </Text>
        <Pequena onPress={() => setSemanas(s => Math.min(52, s + 1))} rotulo="Uma semana a mais">
          +
        </Pequena>
      </View>
      <Text className="text-[15px] text-apagado">Chega em {curto(somarDias(inicio, semanas * 7 - 1))}</Text>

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
              <Pequena onPress={() => setTarefas(l => l.map((x, i) => (i === n ? { ...x, dia: Math.min(semanas * 7 - 1, x.dia + 1) } : x)))} rotulo="Um dia depois">
                +
              </Pequena>
              {t.dia === 0 ? <Text className="ml-1 text-[15px] text-apagado">o primeiro dia</Text> : null}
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
