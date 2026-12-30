/* Montar um plano à mão, em telas curtas (Marcel, 27/12/2026: "como um onboarding de telas, com funcionalidades enxutas mas completas
   se o usuário quiser"). É o caminho do grátis (a IA é do Plus) e funciona sem o Nivo.
   Criar: uma pergunta por tela, no jeito do começo (/comecar): 1. o que você quer (e aonde quer chegar) · 2. a área · 3. por quanto
   tempo · 4. etapas · 5. hábitos · 6. tarefas · 7. mais (juntar dinheiro, listas, datas marcadas) · o resumo, com "Começar este plano".
   Só o nome e a área são obrigatórios; o resto se pula com "Continuar" ou com "Resumo", no alto. Hábito, etapa e lista abrem uma tela
   própria com tudo o que aceitam (dias, horário, como medir com unidade livre, "Parar de…", etapa; o "cheguei", as datas e quanto ter
   guardado; os itens). Voltar não perde nada: tudo fica num rascunho só, na tela.
   Editar (?id=): abre direto no resumo, e cada parte abre só a tela dela (trocar a data de uma etapa: tocar nela, mudar, Pronto, Salvar).
   ?passo= abre já numa parte (habitos, etapas, tarefas) a partir do resumo. ?area= deixa a área marcada e pula a tela da área.
   ?nome= e ?comeco= vêm do começo: ao criar, vai para o Hoje com o primeiro passo. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react-native';
import { BackHandler, Pressable, Text, TextInput, View } from 'react-native';
import { usePorFrase } from '../../assistente/porFrase';
import { CampoDia } from '../../components/CampoDia';
import { jeitoDaArea } from '../../dados/areasProntas';
import { EscolherArea } from '../../components/EscolherArea';
import { TelaDePassos, TituloPasso } from '../../components/Passos';
import { Acao, Botao, Campo, Chave, Desfazer, Escolha, Ficha, LinhaBloco, Marca, Pequena, Ponto, Redondo, Secao } from '../../components/ui';
import { curto, diasPorExtenso, entre, hoje, novoId, SEMANA_CURTA, somarDias } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { etapasDe, type EtapaComDatas } from '../../dados/etapas';
import { medidaDe, PRONTAS, valor } from '../../dados/medidas';
import type { CompromissoDoPlano, Habito, Tarefa } from '../../dados/tipos';
import { COR } from '../../tema/cores';
import { comecouPlano } from '../../lib/comeco';
import { evento } from '../../lib/funil';
import { usePlano } from '../../plus/plano';
import { CampoValor } from '../../blocos/dinheiro/pecas';
import { nomeDoMesComAno, reais } from '../../blocos/dinheiro/regras';

const TODOS = [0, 1, 2, 3, 4, 5, 6];
type Passo = 'nome' | 'area' | 'prazo' | 'etapas' | 'habitos' | 'tarefas' | 'mais' | 'resumo';
type Vista = { k: Passo } | { k: 'habito' | 'etapa' | 'lista'; n: number };
type Lista = { nome: string; itens: string[] };
type Rascunho = {
  nome: string;
  objetivo: string;
  area?: string;
  semanas: number;
  etapas: EtapaComDatas[];
  habitos: Habito[];
  tarefas: Tarefa[];
  /* objetivo de dinheiro: quanto juntar (centavos); o mês é o do fim do plano */
  alvo: number | null;
  /* listas e datas marcadas nascem na área ao começar (como as do plano do Nivo); depois mudam nas páginas delas */
  listas: Lista[];
  datas: CompromissoDoPlano[];
};

/* "7", "7h", "7h30", "730", "07:30" → "07:30"; o que não for hora → null */
function horaDe(t: string): string | null {
  const m = t.trim().toLowerCase().match(/^(\d{1,2})(?:\s*[:h.]\s*(\d{2})?)?$/) ?? t.trim().match(/^(\d{1,2})(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  return h < 24 && min < 60 ? `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}` : null;
}

/* o jeito de um hábito, numa linha: "seg, qua, sex · 07:30 · 20 min por dia" */
function jeitoDe(h: Habito) {
  const m = medidaDe(h);
  return [diasPorExtenso(h.dias), h.hora, h.tipo === 'quit' ? 'dias sem' : m ? `${valor(m.alvo, m.unidade)} por dia` : null].filter(Boolean).join(' · ');
}

/* abrindo direto pelo endereço (?id=), espera os dados do aparelho, para o rascunho nascer com o plano */
export default function MontarPlanoPronto() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { pronto } = useLoja();
  if (id && !pronto) return null;
  return <MontarPlano />;
}

function MontarPlano() {
  const { id, area: areaParam, nome: nomeParam, comeco, passo: passoParam } = useLocalSearchParams<{ id?: string; area?: string; nome?: string; comeco?: string; passo?: string }>();
  const { planos, areas, criarPlano, editarPlano } = useLoja();
  const porFrase = usePorFrase();
  const plano = usePlano();
  const atual = planos.find(p => p.id === id);
  const inicio = atual?.inicio ?? hoje();
  const areaFixa = !atual && !!areaParam && areas.some(a => a.id === areaParam);

  const [r, setR] = useState<Rascunho>(() => ({
    nome: atual?.nome ?? nomeParam ?? '',
    objetivo: atual?.objetivo ?? '',
    area: atual?.area ?? areaParam ?? (areas.length === 1 ? areas[0].id : undefined),
    semanas: atual?.semanas ?? 4,
    etapas: atual ? etapasDe(atual) : [],
    habitos: atual?.habitos ?? [],
    tarefas: atual?.tarefas ?? [],
    alvo: atual?.juntar?.alvo ?? null,
    listas: [],
    datas: [],
  }));
  const jeito = jeitoDaArea(areas.find(a => a.id === r.area)?.nome);
  const [maisOpcoes, setMaisOpcoes] = useState(false);
  const mudar = (m: Partial<Rascunho>) => (setR(x => ({ ...x, ...m })), setErro(''));

  /* a ordem das telas ao criar (sem a da área quando ela já veio marcada) */
  const ORDEM: Passo[] = ['nome', ...(areaFixa ? [] : (['area'] as Passo[])), 'prazo', 'etapas', 'habitos', 'tarefas', 'mais'];
  const [pilha, setPilha] = useState<Vista[]>(() => {
    if (!atual) return [{ k: 'nome' }];
    const p = passoParam as Passo | undefined;
    return p && p !== 'resumo' && ['nome', 'area', 'prazo', 'etapas', 'habitos', 'tarefas', 'mais'].includes(p) ? [{ k: 'resumo' }, { k: p }] : [{ k: 'resumo' }];
  });
  const [erro, setErro] = useState('');
  const [tirado, setTirado] = useState<{ texto: string; volta: Rascunho } | null>(null);
  const vista = pilha[pilha.length - 1];
  const doResumo = pilha.some(v => v.k === 'resumo');

  const ir = (v: Vista) => (setErro(''), setPilha(p => [...p, v]));
  const sair = () => (router.canGoBack() ? router.back() : router.replace(atual ? `/plano/${atual.id}` : '/areas'));
  /* o hábito precisa de pelo menos um dia para sair da tela dele */
  const podeSair = () => {
    if (vista.k === 'habito' && !r.habitos[vista.n]?.dias.length) return (setErro('Escolha pelo menos um dia da semana.'), false);
    if (vista.k === 'etapa' && !r.etapas[vista.n]?.nome.trim()) return (setErro('Dê um nome à etapa, como "Base de Português".'), false);
    return true;
  };
  const voltar = () => {
    if (!podeSair()) return true;
    setErro('');
    if (pilha.length > 1) return (setPilha(p => p.slice(0, -1)), true);
    sair();
    return true;
  };
  /* Android: o voltar do aparelho recua uma tela por vez, sem perder o rascunho */
  useEffect(() => {
    const s = BackHandler.addEventListener('hardwareBackPress', () => (pilha.length > 1 ? voltar() : false));
    return () => s.remove();
  });

  /* o botão do fim de cada tela: segue para a próxima ou, vindo do resumo, volta para ele */
  const seguir = () => {
    if (!podeSair()) return;
    if (vista.k === 'nome' && !r.nome.trim()) return setErro('Dê um nome ao objetivo, como "Voltar a correr".');
    if (vista.k === 'area' && !r.area) return setErro('Escolha a área do objetivo, ou crie uma.');
    if (vista.k === 'habito' || vista.k === 'etapa' || vista.k === 'lista' || doResumo) return voltar();
    const i = ORDEM.indexOf(vista.k as Passo);
    ir({ k: i + 1 < ORDEM.length ? ORDEM[i + 1] : 'resumo' });
  };
  const aoResumo = () => {
    if (!r.nome.trim()) return setErro('Dê um nome ao objetivo, como "Voltar a correr".');
    if (!r.area) return (setPilha([{ k: 'nome' }, ...(areaFixa ? [] : [{ k: 'area' } as Vista])]), setErro('Escolha a área do objetivo, ou crie uma.'));
    ir({ k: 'resumo' });
  };
  const tirar = (texto: string, m: Partial<Rascunho>) => {
    setTirado({ texto, volta: r });
    setR(x => ({ ...x, ...m }));
    setErro('');
    setPilha(p => p.slice(0, -1));
  };

  /* datas do plano: com etapas, o fim é o da última */
  const chega = r.etapas.length ? r.etapas[r.etapas.length - 1].fim : somarDias(inicio, r.semanas * 7 - 1);
  const nomeEtapa = (eid?: string) => {
    const i = r.etapas.findIndex(e => e.id === eid);
    return i < 0 ? 'Objetivo todo' : `Etapa ${i + 1}`;
  };
  const proxEtapa = (eid?: string) => {
    const i = r.etapas.findIndex(e => e.id === eid);
    return i + 1 < r.etapas.length ? r.etapas[i + 1].id : undefined;
  };
  const mudaHabito = (n: number, m: Partial<Habito>) => mudar({ habitos: r.habitos.map((x, i) => (i === n ? { ...x, ...m } : x)) });
  /* mudar as datas de uma etapa empurra as seguintes junto (sem sobrepor nem deixar buraco); começar mais tarde leva a etapa inteira */
  const mudaEtapa = (n: number, m: Partial<EtapaComDatas>) => {
    const e = r.etapas[n];
    const novo = { ...e, ...m };
    if (m.inicio && m.inicio !== e.inicio && !m.fim) novo.fim = somarDias(e.fim, entre(e.inicio, m.inicio));
    const anda = entre(e.fim, novo.fim);
    mudar({ etapas: r.etapas.map((x, i) => (i === n ? novo : i > n && anda ? { ...x, inicio: somarDias(x.inicio, anda), fim: somarDias(x.fim, anda) } : x)) });
  };
  const mudaTarefa = (n: number, m: Partial<Tarefa>) => mudar({ tarefas: r.tarefas.map((x, i) => (i === n ? { ...x, ...m } : x)) });
  const mudaLista = (n: number, m: Partial<Lista>) => mudar({ listas: r.listas.map((x, i) => (i === n ? { ...x, ...m } : x)) });

  const salvar = () => {
    if (!r.nome.trim()) return setErro('Dê um nome ao objetivo, como "Voltar a correr".');
    if (!r.area) return setErro('Escolha a área do objetivo, ou crie uma.');
    if (!r.habitos.some(h => h.nome.trim()) && !r.tarefas.some(t => t.nome.trim()) && !r.alvo)
      return setErro('Ponha pelo menos um hábito ou uma tarefa, como "Correr 20 min".');
    const fim = r.etapas.length ? r.etapas[r.etapas.length - 1].fim : somarDias(inicio, r.semanas * 7 - 1);
    const juntar = r.alvo ? { alvo: r.alvo, ate: fim.slice(0, 7) } : atual?.juntar ? null : undefined;
    const m = {
      nome: r.nome,
      objetivo: r.objetivo,
      semanas: r.semanas,
      habitos: r.habitos,
      tarefas: r.tarefas,
      area: r.area,
      juntar,
      ...(r.etapas.length || atual?.etapas?.length ? { etapas: r.etapas.map(e => (r.alvo ? e : { ...e, juntado: null })) } : {}),
    };
    if (atual) {
      editarPlano(atual.id, m);
      return sair();
    }
    const listas = r.listas.map(l => ({ nome: l.nome.trim().slice(0, 60), itens: l.itens.map(i => i.trim()).filter(Boolean).slice(0, 30) })).filter(l => l.nome);
    const compromissos = r.datas.filter(d => d.nome.trim()).map(d => ({ ...d, nome: d.nome.trim().slice(0, 80) }));
    const p = criarPlano({ ...m, ...(listas.length ? { listas } : {}), ...(compromissos.length ? { compromissos } : {}) });
    porFrase.criarDoPlano(p, r.area);
    if (comeco) {
      evento('onboarding_plano');
      comecouPlano();
      return router.replace({ pathname: '/', params: { primeiro: '1' } });
    }
    router.replace(`/plano/${p.id}`);
  };

  const i = ORDEM.indexOf(vista.k as Passo);
  const contador = !atual && i >= 0 && !doResumo ? `${i + 1} de ${ORDEM.length}` : atual ? 'Editar' : undefined;
  /* "Resumo", no alto: quem quer o enxuto pula o resto (depois do nome e da área) */
  const direita = !atual && i >= 2 && !doResumo ? { texto: 'Resumo', onPress: aoResumo } : undefined;
  const textoBotao = vista.k === 'habito' || vista.k === 'etapa' || vista.k === 'lista' || doResumo ? 'Pronto' : 'Continuar';
  const fim = (
    <>
      {erro ? <Text className="mt-4 text-[15px] text-perigo">{erro}</Text> : null}
      <View className="mt-8">
        <Botao onPress={seguir}>{textoBotao}</Botao>
      </View>
    </>
  );
  const avisoTirado = tirado ? <Desfazer texto={tirado.texto} onDesfazer={() => (setR(tirado.volta), setTirado(null))} onFim={() => setTirado(null)} /> : null;
  const casca = (filhos: ReactNode) => (
    <TelaDePassos onVoltar={voltar} fechar={pilha.length === 1} contador={contador} direita={direita} embaixo={avisoTirado}>
      {filhos}
    </TelaDePassos>
  );

  /* ---------- 1. o que você quer ---------- */
  if (vista.k === 'nome')
    return casca(
      <>
        <TituloPasso frase="Um nome curto para o plano.">O que você quer?</TituloPasso>
        <TextInput
          value={r.nome}
          onChangeText={t => mudar({ nome: t })}
          placeholder="Ex.: Voltar a correr"
          placeholderTextColor={COR.apagado}
          accessibilityLabel="O que você quer"
          autoFocus={!r.nome}
          maxLength={80}
          returnKeyType="next"
          onSubmitEditing={seguir}
          className="min-h-[52px] rounded-2xl bg-fraco px-4 py-3 text-texto"
          style={{ fontSize: 17 }}
        />
        <View className="mt-5">
          <Campo rotulo="Como você vai saber que conseguiu? (opcional)" value={r.objetivo} onChangeText={t => mudar({ objetivo: t })} placeholder="Ex.: Correr 5 km sem parar" maxLength={200} />
        </View>
        {fim}
        {!atual && !(plano.gratis && !plano.plus && plano.gratis.planosRestam === 0) ? (
          <View className="mt-4 items-center">
            <Acao href={{ pathname: '/conversa', params: r.area ? { area: r.area } : {} }}>Ou peça ao Nivo para montar</Acao>
          </View>
        ) : null}
      </>,
    );

  /* ---------- 2. a área ---------- */
  if (vista.k === 'area')
    return casca(
      <>
        <TituloPasso frase="As áreas guardam seus planos: Saúde, Estudo, Leitura…">Em qual área?</TituloPasso>
        <EscolherArea valor={r.area} onEscolher={a => mudar({ area: a })} titulo={null} />
        {fim}
      </>,
    );

  /* ---------- 3. por quanto tempo ---------- */
  if (vista.k === 'prazo')
    return casca(
      <>
        <TituloPasso frase="Comece pequeno: dá para estender depois.">Por quanto tempo?</TituloPasso>
        {r.etapas.length ? (
          <>
            <Text className="text-[17px] leading-6 text-texto">Com etapas, o plano chega no fim da última: {curto(chega)}.</Text>
            <Acao onPress={() => ir({ k: 'etapas' })} ir>
              Mudar as etapas
            </Acao>
          </>
        ) : (
          <>
            <View className="flex-row items-center gap-4">
              <Redondo onPress={() => mudar({ semanas: Math.max(1, r.semanas - 1) })} rotulo="Uma semana a menos" sinal="menos" />
              <Text className="text-xl font-bold text-texto">
                <Marca>{r.semanas === 1 ? '1\u00a0semana' : `${r.semanas}\u00a0semanas`}</Marca>
              </Text>
              <Redondo onPress={() => mudar({ semanas: Math.min(52, r.semanas + 1) })} rotulo="Uma semana a mais" sinal="mais" />
            </View>
            <Text className="mt-3 text-[17px] text-apagado">Chega em {curto(chega)}</Text>
          </>
        )}
        {fim}
      </>,
    );

  /* ---------- 4. etapas ---------- */
  if (vista.k === 'etapas') {
    const addEtapa = (nome: string) => {
      const ini = r.etapas.length ? somarDias(r.etapas[r.etapas.length - 1].fim, 1) : inicio;
      mudar({ etapas: [...r.etapas, { id: novoId(), nome, cheguei: '', semanas: 1, inicio: ini, fim: somarDias(ini, 6), chegou: null }] });
    };
    return casca(
      <>
        <TituloPasso frase="Se o caminho é longo, divida em partes, cada uma com começo e fim. Pode pular.">Quer dividir em etapas?</TituloPasso>
        {r.etapas.map((e, n) => (
          <LinhaBloco key={e.id} nome={`${n + 1}. ${e.nome}`} estado={`${curto(e.inicio)} a ${curto(e.fim)}`} onPress={() => ir({ k: 'etapa', n })} />
        ))}
        <Adicionar enviar={addEtapa} dica={r.etapas.length ? 'Próxima etapa' : 'Primeira etapa, como Base de Português'} />
        {r.etapas.length ? <Text className="mt-1 text-[15px] text-apagado">Toque numa etapa para o "cheguei" e as datas. O plano chega em {curto(chega)}.</Text> : null}
        {fim}
      </>,
    );
  }

  /* ---------- uma etapa ---------- */
  if (vista.k === 'etapa') {
    const n = vista.n;
    const e = r.etapas[n];
    if (!e) return casca(fim);
    return casca(
      <>
        <TituloPasso>{`Etapa ${n + 1}`}</TituloPasso>
        <Campo rotulo="Nome" value={e.nome} onChangeText={t => mudaEtapa(n, { nome: t })} placeholder="Ex.: Base de Português" maxLength={60} />
        <Campo rotulo="Cheguei quando… (se quiser)" value={e.cheguei} onChangeText={t => mudaEtapa(n, { cheguei: t })} placeholder="Ex.: Acertar 7 de 10 no simulado" maxLength={140} />
        <Secao>Quando</Secao>
        <CampoDia rotulo="Começa" dia={e.inicio} onDia={d => d && mudaEtapa(n, { inicio: d })} />
        <CampoDia rotulo="Termina" dia={e.fim} minimo={e.inicio} onDia={d => d && mudaEtapa(n, { fim: d })} />
        {n + 1 < r.etapas.length ? <Text className="mt-1 text-[15px] text-apagado">As etapas seguintes andam junto.</Text> : null}
        {r.alvo ? (
          <View className="mt-4">
            <CampoValor rotulo="Quanto ter guardado no fim (se quiser)" valor={e.juntado ?? null} onValor={v => mudaEtapa(n, { juntado: v })} placeholder="Ex.: 1.000" />
          </View>
        ) : null}
        <View className="mt-4">
          <Acao perigo onPress={() => tirar('Etapa tirada', { etapas: r.etapas.filter((_, x) => x !== n) })}>
            Tirar esta etapa
          </Acao>
        </View>
        {fim}
      </>,
    );
  }

  /* ---------- 5. hábitos ---------- */
  if (vista.k === 'habitos')
    return casca(
      <>
        <TituloPasso frase="O que se repete. Toque num hábito para os dias, o horário e como medir.">O que você vai repetir?</TituloPasso>
        {r.habitos.map((h, n) => (
          <LinhaHabito key={h.id || `h${n}`} h={h} onPress={() => ir({ k: 'habito', n })} />
        ))}
        <Adicionar enviar={nome => mudar({ habitos: [...r.habitos, { id: '', nome, alvo: null, dias: TODOS, hora: null }] })} dica={r.habitos.length ? 'Outro hábito' : 'Novo hábito, como Correr 20 min'} />
        {fim}
      </>,
    );

  /* ---------- um hábito ---------- */
  if (vista.k === 'habito') {
    const n = vista.n;
    const h = r.habitos[n];
    if (!h) return casca(fim);
    return casca(
      <>
        <TituloPasso>{h.nome || 'Hábito'}</TituloPasso>
        <EditarHabito
          h={h}
          medidas={jeito?.medidas ?? null}
          etapas={r.etapas}
          mudar={m => mudaHabito(n, m)}
          tirar={() => tirar('Hábito tirado', { habitos: r.habitos.filter((_, x) => x !== n) })}
        />
        {fim}
      </>,
    );
  }

  /* ---------- 6. tarefas ---------- */
  if (vista.k === 'tarefas')
    return casca(
      <>
        <TituloPasso frase="O que se faz uma vez, num dia certo. Toque no dia para escolher no calendário.">Alguma tarefa com data?</TituloPasso>
        {r.tarefas.map((t, n) => (
          <View key={t.id || `t${n}`} className="py-2">
            <View className="min-h-toque flex-row items-center gap-2">
              <TextInput
                value={t.nome}
                onChangeText={v => mudaTarefa(n, { nome: v })}
                accessibilityLabel="Nome da tarefa"
                className="flex-1 py-2 text-texto"
                style={{ fontSize: 18 }}
                maxLength={80}
              />
              <Pequena onPress={() => tirar('Tarefa tirada', { tarefas: r.tarefas.filter((_, x) => x !== n) })} rotulo={`Tirar ${t.nome}`}>
                Tirar
              </Pequena>
            </View>
            <CampoDia rotulo="Dia" dia={somarDias(inicio, t.dia)} minimo={inicio} maximo={chega} onDia={d => d && mudaTarefa(n, { dia: entre(inicio, d) })} />
            {r.etapas.length ? (
              <View className="flex-row items-center justify-between">
                <Text className="text-[17px] text-apagado">Etapa</Text>
                <Pequena onPress={() => mudaTarefa(n, { etapa: proxEtapa(t.etapa) })} rotulo={`Em que etapa: ${nomeEtapa(t.etapa)}. Toque para trocar`}>
                  {nomeEtapa(t.etapa)}
                </Pequena>
              </View>
            ) : null}
          </View>
        ))}
        <Adicionar enviar={nome => mudar({ tarefas: [...r.tarefas, { id: '', nome, dia: 0 }] })} dica={r.tarefas.length ? 'Outra tarefa' : 'Nova tarefa, como Comprar tênis'} />
        {fim}
      </>,
    );

  /* ---------- 7. mais (juntar dinheiro, listas, datas marcadas) ---------- */
  if (vista.k === 'mais')
    return casca(
      <>
        <TituloPasso frase="Tudo aqui é opcional.">Mais alguma coisa?</TituloPasso>
        {/* juntar dinheiro à vista nas áreas de dinheiro (e nas que a pessoa criou); nas outras, em "Mais opções" */}
        {!jeito || jeito.juntar || r.alvo !== null || maisOpcoes ? (
          <Chave ligada={r.alvo !== null} onPress={() => mudar({ alvo: r.alvo === null ? 0 : null })}>
            É para juntar dinheiro
          </Chave>
        ) : null}
        {r.alvo !== null ? (
          <View className="mt-2">
            <CampoValor rotulo="Quanto quer juntar" valor={r.alvo || null} onValor={v => mudar({ alvo: v ?? 0 })} placeholder="Ex.: 5.000" autoFocus />
            <Text className="-mt-2 text-[15px] text-apagado">Até {nomeDoMesComAno(chega.slice(0, 7), hoje().slice(0, 7))}, o fim do plano.</Text>
          </View>
        ) : null}
        {!atual ? (
          <>
            <Secao>Listas</Secao>
            {r.listas.map((l, n) => (
              <LinhaBloco key={`l${n}`} nome={l.nome} estado={l.itens.length === 1 ? '1 item' : `${l.itens.length} itens`} onPress={() => ir({ k: 'lista', n })} />
            ))}
            <Adicionar enviar={nome => (mudar({ listas: [...r.listas, { nome, itens: [] }] }), ir({ k: 'lista', n: r.listas.length }))} dica="Nova lista, como Material da prova" />
            <Secao>Datas marcadas</Secao>
            {r.datas.map((d, n) => (
              <View key={`d${n}`} className="py-2">
                <View className="min-h-toque flex-row items-center gap-2">
                  <TextInput
                    value={d.nome}
                    onChangeText={v => mudar({ datas: r.datas.map((x, y) => (y === n ? { ...x, nome: v } : x)) })}
                    accessibilityLabel="Nome da data"
                    className="flex-1 py-2 text-texto"
                    style={{ fontSize: 18 }}
                    maxLength={80}
                  />
                  <Pequena onPress={() => tirar('Data tirada', { datas: r.datas.filter((_, y) => y !== n) })} rotulo={`Tirar ${d.nome}`}>
                    Tirar
                  </Pequena>
                </View>
                <CampoDia rotulo="Dia" dia={d.dia} minimo={somarDias(hoje(), 1)} onDia={dia => dia && mudar({ datas: r.datas.map((x, y) => (y === n ? { ...x, dia } : x)) })} />
              </View>
            ))}
            <Adicionar enviar={nome => mudar({ datas: [...r.datas, { nome, dia: somarDias(hoje(), 7), hora: null }] })} dica="Nova data, como Dia da prova" />
            <Text className="mt-1 text-[15px] text-apagado">As datas entram na agenda, com aviso na véspera.</Text>
          </>
        ) : null}
        {jeito && !jeito.juntar && r.alvo === null && !maisOpcoes ? (
          <View className="mt-4">
            <Acao mais onPress={() => setMaisOpcoes(true)}>
              Mais opções
            </Acao>
          </View>
        ) : null}
        {fim}
      </>,
    );

  /* ---------- uma lista ---------- */
  if (vista.k === 'lista') {
    const n = vista.n;
    const l = r.listas[n];
    if (!l) return casca(fim);
    return casca(
      <>
        <TituloPasso>{l.nome || 'Lista'}</TituloPasso>
        <Campo rotulo="Nome" value={l.nome} onChangeText={t => mudaLista(n, { nome: t })} maxLength={60} />
        <Secao>Itens</Secao>
        {l.itens.map((it, x) => (
          <View key={`i${x}`} className="min-h-toque flex-row items-center gap-2">
            <TextInput
              value={it}
              onChangeText={v => mudaLista(n, { itens: l.itens.map((y, z) => (z === x ? v : y)) })}
              accessibilityLabel="Item da lista"
              className="flex-1 py-2 text-texto"
              style={{ fontSize: 17 }}
              maxLength={80}
            />
            <Pequena onPress={() => mudaLista(n, { itens: l.itens.filter((_, z) => z !== x) })} rotulo={`Tirar ${it}`}>
              Tirar
            </Pequena>
          </View>
        ))}
        <Adicionar enviar={nome => mudaLista(n, { itens: [...l.itens, nome] })} dica="Novo item" />
        <View className="mt-4">
          <Acao perigo onPress={() => tirar('Lista tirada', { listas: r.listas.filter((_, x) => x !== n) })}>
            Tirar esta lista
          </Acao>
        </View>
        {fim}
      </>,
    );
  }

  /* ---------- o resumo ---------- */
  const area = areas.find(a => a.id === r.area);
  const habitos = r.habitos.filter(h => h.nome.trim());
  const tarefas = r.tarefas.filter(t => t.nome.trim());
  return casca(
    <>
      <View className="mb-1 flex-row items-center gap-1.5">
        {area ? <Ponto cor={area.cor} /> : null}
        <Text className="text-[15px] text-apagado">{area?.nome ?? 'Sem área'}</Text>
      </View>
      <TituloPasso frase={r.objetivo || undefined}>{r.nome.trim() || 'Novo objetivo'}</TituloPasso>
      <Parte titulo="O objetivo">
        <LinhaBloco nome="Nome" estado={r.nome.trim() || 'sem nome'} onPress={() => ir({ k: 'nome' })} />
        <LinhaBloco nome="Área" estado={area?.nome ?? 'escolha a área'} onPress={() => ir({ k: 'area' })} />
        <LinhaBloco
          nome="Prazo"
          estado={`${r.etapas.length ? '' : r.semanas === 1 ? '1 semana · ' : `${r.semanas} semanas · `}chega em ${curto(chega)}`}
          onPress={() => ir({ k: r.etapas.length ? 'etapas' : 'prazo' })}
        />
      </Parte>
      <Parte titulo="Etapas" onMudar={() => ir({ k: 'etapas' })} vazio={!r.etapas.length ? 'Pôr etapas' : undefined}>
        {r.etapas.map((e, n) => (
          <LinhaBloco key={e.id} nome={`${n + 1}. ${e.nome}`} estado={`${curto(e.inicio)} a ${curto(e.fim)}`} onPress={() => ir({ k: 'etapa', n })} />
        ))}
      </Parte>
      <Parte titulo="Hábitos" onMudar={() => ir({ k: 'habitos' })} vazio={!habitos.length ? 'Pôr hábitos' : undefined}>
        {r.habitos.map((h, n) => (h.nome.trim() ? <LinhaHabito key={h.id || `h${n}`} h={h} onPress={() => ir({ k: 'habito', n })} /> : null))}
      </Parte>
      <Parte titulo="Tarefas" onMudar={() => ir({ k: 'tarefas' })} vazio={!tarefas.length ? 'Pôr tarefas' : undefined}>
        {tarefas.map((t, n) => (
          <LinhaBloco key={t.id || `t${n}`} nome={t.nome} estado={t.dia === 0 ? 'hoje' : curto(somarDias(inicio, t.dia))} onPress={() => ir({ k: 'tarefas' })} />
        ))}
      </Parte>
      {r.alvo || r.listas.length || r.datas.length ? (
        <Parte titulo="Mais" onMudar={() => ir({ k: 'mais' })}>
          {r.alvo ? <LinhaBloco nome="Juntar" estado={`${reais(r.alvo)} até ${nomeDoMesComAno(chega.slice(0, 7), hoje().slice(0, 7))}`} /> : null}
          {r.listas.map((l, n) => (
            <LinhaBloco key={`l${n}`} nome={l.nome} estado={l.itens.length === 1 ? '1 item' : `${l.itens.length} itens`} onPress={() => ir({ k: 'lista', n })} />
          ))}
          {r.datas.map((d, n) => (
            <LinhaBloco key={`d${n}`} nome={d.nome} estado={curto(d.dia)} />
          ))}
        </Parte>
      ) : (
        <Parte titulo="Mais" onMudar={() => ir({ k: 'mais' })} vazio={atual ? 'Juntar dinheiro' : 'Juntar dinheiro, listas, datas'} />
      )}
      {erro ? <Text className="mt-4 text-[15px] text-perigo">{erro}</Text> : null}
      <View className="mt-8">
        <Botao onPress={salvar}>{atual ? 'Salvar' : 'Começar este objetivo'}</Botao>
      </View>
    </>,
  );
}

/* o hábito em duas linhas: o nome e, embaixo, em cinza, o jeito (dias · horário · medida), que não cabe ao lado */
function LinhaHabito({ h, onPress }: { h: Habito; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="min-h-toque flex-row items-center gap-3 py-1.5 active:opacity-70">
      <View className="flex-1">
        <Text className="text-[17px] text-texto">{h.nome}</Text>
        <Text className="text-[15px] text-apagado">{jeitoDe(h)}</Text>
      </View>
      <ChevronRight size={18} color={COR.apagado} strokeWidth={2} />
    </Pressable>
  );
}

/* uma parte do resumo: o rótulo, o "Mudar" à direita e o que já tem (ou o + para pôr) */
function Parte({ titulo, onMudar, children, vazio }: { titulo: string; onMudar?: () => void; children?: ReactNode; vazio?: string }) {
  return (
    <View className="mt-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm text-apagado" accessibilityRole="header">
          {titulo}
        </Text>
        {vazio || !onMudar ? null : (
          <Pequena onPress={onMudar} rotulo={`Mudar ${titulo.toLowerCase()}`}>
            Mudar
          </Pequena>
        )}
      </View>
      {vazio && onMudar ? (
        <Acao mais onPress={onMudar}>
          {vazio}
        </Acao>
      ) : (
        children
      )}
    </View>
  );
}

/* tudo o que um hábito aceita: nome, dias, como medir (com unidade livre e "Parar de…"), horário e etapa */
/* medidas: as que combinam com a área (jeitoDaArea), à vista; as outras em "Ver todas" (a escolhida fica sempre à vista) */
function EditarHabito({ h, etapas, mudar, tirar, medidas }: { h: Habito; etapas: EtapaComDatas[]; mudar: (m: Partial<Habito>) => void; tirar: () => void; medidas: string[] | null }) {
  const m = medidaDe(h);
  const pronta = m ? PRONTAS.find(p => p.unidade === m.unidade) : undefined;
  const [outra, setOutra] = useState(!!m && !pronta);
  const [alvoT, setAlvoT] = useState(m ? String(m.alvo).replace('.', ',') : '');
  const [horaT, setHoraT] = useState(h.hora ?? '');
  const [todas, setTodas] = useState(!medidas);
  const ve = (k: string) => todas || !medidas || medidas.includes(k) || (k === 'quit' ? h.tipo === 'quit' : !outra && m?.unidade === k);
  const escondidas = medidas ? ['quit', ...PRONTAS.map(p => p.unidade)].filter(k => !ve(k)).length : 0;
  const alvoRuim = !!m && alvoT.trim() !== '' && !(Number(alvoT.replace(',', '.')) > 0);
  const horaRuim = horaT.trim() !== '' && !horaDe(horaT);
  const usar = (unidade: string, alvo: number, passo: number) => (setAlvoT(String(alvo).replace('.', ',')), mudar({ medida: { unidade, alvo, passo }, tipo: undefined }));
  return (
    <>
      <Campo rotulo="Nome" value={h.nome} onChangeText={t => mudar({ nome: t })} placeholder="Ex.: Correr 20 min" maxLength={80} />

      <Secao>Em que dias</Secao>
      <View className="flex-row" accessibilityLabel={`Dias de ${h.nome}`}>
        {TODOS.map(dia => {
          const sel = h.dias.includes(dia);
          return (
            <Pressable
              key={dia}
              onPress={() => mudar({ dias: sel ? h.dias.filter(y => y !== dia) : [...h.dias, dia].sort() })}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: sel }}
              accessibilityLabel={SEMANA_CURTA[dia]}
              className="min-h-toque flex-1 items-center justify-center"
            >
              <Text className={`text-[17px] ${sel ? 'font-bold text-texto' : 'text-texto'}`}>{sel ? <Marca>{SEMANA_CURTA[dia]}</Marca> : SEMANA_CURTA[dia]}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text className="text-[15px] text-apagado">{h.dias.length ? diasPorExtenso(h.dias) : 'Nenhum dia escolhido'}</Text>

      <Secao>Como medir</Secao>
      <View className="flex-row flex-wrap gap-x-3">
        {h.tipo === 'numero' ? (
          <Ficha ativa onPress={() => {}}>
            Peso
          </Ficha>
        ) : null}
        <Ficha ativa={!m && !h.tipo} onPress={() => (setOutra(false), mudar({ medida: null, tipo: undefined }))}>
          Só marcar
        </Ficha>
        {ve('quit') ? (
          <Ficha ativa={h.tipo === 'quit'} onPress={() => (setOutra(false), mudar({ medida: null, tipo: 'quit' }))}>
            Parar de…
          </Ficha>
        ) : null}
        {PRONTAS.filter(p => ve(p.unidade)).map(p => (
          <Ficha key={p.unidade} ativa={!outra && m?.unidade === p.unidade} onPress={() => (setOutra(false), usar(p.unidade, p.alvo, p.passo))}>
            {p.rotulo}
          </Ficha>
        ))}
        <Ficha ativa={outra} onPress={() => (setOutra(true), usar(m && !pronta ? m.unidade : '', m?.alvo ?? 1, 1))}>
          Outra
        </Ficha>
        {escondidas ? (
          <Pressable onPress={() => setTodas(true)} accessibilityRole="button" className="min-h-toque justify-center px-1 active:opacity-70">
            <Text className="text-lg text-apagado">Ver todas</Text>
          </Pressable>
        ) : null}
      </View>
      {h.tipo === 'quit' ? (
        <>
          <Text className="mt-1 text-[15px] text-apagado">Conta os dias sem fazer. Se escorregar, recomeça sem zerar o que já foi.</Text>
          {/* o começo pode ser um dia que já passou ("parei em 10 de março"); sem dia, conta do começo do plano */}
          <View className="mt-2">
            <CampoDia rotulo="Contando desde" dia={h.desde ?? null} maximo={hoje()} semDia="Do começo do objetivo" onDia={d => mudar({ desde: d ?? undefined })} />
          </View>
        </>
      ) : null}
      {outra && m ? (
        <View className="mt-3">
          <Campo rotulo="Unidade" value={m.unidade} onChangeText={t => mudar({ medida: { ...m, unidade: t.slice(0, 16) } })} placeholder="Ex.: flexões, copos, questões" maxLength={16} autoFocus={!m.unidade} />
        </View>
      ) : null}
      {m ? (
        <View className="mt-3">
          <Campo
            rotulo={`Alvo por dia${m.unidade ? ` (${m.unidade})` : ''}`}
            keyboardType="decimal-pad"
            value={alvoT}
            onChangeText={t => {
              setAlvoT(t);
              const n = Number(t.replace(',', '.'));
              if (n > 0 && n < 1e6) mudar({ medida: { ...m, alvo: n, passo: Math.min(m.passo, n) } });
            }}
            erro={alvoRuim ? 'Use um número maior que zero, como 20 ou 1,5.' : undefined}
          />
        </View>
      ) : null}

      <Secao>Horário</Secao>
      <Chave ligada={h.hora !== null || horaT !== ''} onPress={() => (h.hora !== null || horaT !== '' ? (setHoraT(''), mudar({ hora: null })) : (setHoraT('07:00'), mudar({ hora: '07:00' })))}>
        Num horário certo
      </Chave>
      {h.hora !== null || horaT !== '' ? (
        <Campo
          rotulo="Hora"
          value={horaT}
          onChangeText={t => {
            setHoraT(t);
            const x = horaDe(t);
            if (x) mudar({ hora: x });
          }}
          onBlur={() => horaDe(horaT) && setHoraT(horaDe(horaT)!)}
          placeholder="Ex.: 07:30"
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          erro={horaRuim ? 'Escreva a hora assim: 07:30.' : undefined}
        />
      ) : null}

      {etapas.length ? (
        <>
          <Secao>Em que etapa</Secao>
          <View accessibilityRole="radiogroup">
            <Escolha ativa={!h.etapa || !etapas.some(e => e.id === h.etapa)} onPress={() => mudar({ etapa: undefined })}>
              O objetivo todo
            </Escolha>
            {etapas.map((e, n) => (
              <Escolha key={e.id} ativa={h.etapa === e.id} onPress={() => mudar({ etapa: e.id })}>
                {`${n + 1}. ${e.nome}`}
              </Escolha>
            ))}
          </View>
        </>
      ) : null}

      <View className="mt-4">
        <Acao perigo onPress={tirar}>
          Tirar este hábito
        </Acao>
      </View>
    </>
  );
}

/* a linha de acrescentar: o + e o campo; Enter ou o + acrescenta (o campo é dela, e limpa sozinho) */
function Adicionar({ enviar, dica }: { enviar: (nome: string) => void; dica: string }) {
  const [valor, setValor] = useState('');
  const ok = () => {
    if (!valor.trim()) return;
    enviar(valor.trim());
    setValor('');
  };
  return (
    <View className="min-h-[52px] flex-row items-center gap-3">
      <Pressable onPress={ok} accessibilityRole="button" accessibilityLabel={dica} className="-ml-2.5 min-h-toque min-w-toque items-center justify-center">
        <Text className="text-2xl text-texto">+</Text>
      </Pressable>
      <TextInput
        value={valor}
        onChangeText={setValor}
        onSubmitEditing={ok}
        blurOnSubmit={false}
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
