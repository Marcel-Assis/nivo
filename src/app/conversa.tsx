/* Conversa com o Nivo (Caderno: sem balões): abre pela linha do Nivo no alto das telas. Vazia, é o Começar: "Aonde você quer chegar?"
   com ideias prontas em linhas de texto. As falas da pessoa ficam em negrito, à direita; as do Nivo, em texto corrido, com o símbolo.
   O Nivo tira dúvidas e propõe um plano; "Começar este plano" cria tudo de uma vez, na área escolhida (o Hoje passa a mostrar).
   ?texto= já deixa a frase no campo; ?sugestao= é a dica da linha de onde veio; ?area= é a área de onde a pessoa veio.
   ?enviar=1 manda o texto sozinho (depois do aceite); ?comeco=1 é o passo do plano no começo (onboarding): ao começar, o Hoje
   abre com o primeiro passo.
   Cada área tem a sua conversa, como uma thread (Marcel, 26/12/2026): vinda de uma área, a conversa é só dela; das outras telas,
   é a conversa geral, onde um objetivo novo vira uma área. O que o Nivo sabe de você vale para todas. */
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, ArrowUp, ChevronLeft, Mic, Square } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CartaoPlano } from '../components/CartaoPlano';
import { Montagem } from '../components/Montagem';
import { Acao, Aviso, Botao, Desfazer, Ponto, Simbolo, useLargo } from '../components/ui';
import { useAceite } from '../assistente/aceite';
import { useEscrita } from '../assistente/escrita';
import { MOTIVOS, avisar } from '../assistente/avisar';
import { useVoz } from '../assistente/voz';
import { useConta } from '../dados/conta';
import { novoId } from '../dados/datas';
import { desfazerLembrou } from '../assistente/memoria';
import { type Acesso, type Fase, type Lembrou, LIMITE_MES, PARADO, PLUS, lerAcesso, perguntar, textoGratis } from '../dados/ia';
import { quandoCurto, tipoCurto, usePorFrase } from '../assistente/porFrase';
import { anotarConversas, anotarGratis, restam, usePlano } from '../plus/plano';
import { useLoja } from '../dados/loja';
import { COR } from '../tema/cores';
import { comecouPlano } from '../lib/comeco';
import { evento } from '../lib/funil';

const IDEIAS: { texto: string; frase: string }[] = [
  { texto: 'Estudar para uma prova', frase: 'Preciso estudar para uma prova' },
  { texto: 'Ler mais livros', frase: 'Quero ler mais livros' },
  { texto: 'Correr 5 km', frase: 'Quero voltar a correr' },
  { texto: 'Dormir melhor', frase: 'Quero dormir melhor' },
];

export default function Conversa() {
  const largo = useLargo();
  const { usuario, carregando } = useConta();
  const { conversa: todas, planos, areas, falar, proposta, aceitar, mudarStatus, marcarCriado, juntarNaEtapa } = useLoja();
  /* criar e marcar por frase: o dia vai para o Nivo, e o que ele devolve o app aplica (marcar na hora, criar com o toque em Criar) */
  const porFrase = usePorFrase();
  const [aviso, setAviso] = useState<{ texto: string; desfazer: () => void } | null>(null);
  const [naoCriou, setNaoCriou] = useState<Record<string, string>>({});
  /* substitui: o plano que a versão mais leve troca ("Você ficou N dias fora"): ao começar a nova, o antigo fica pausado */
  /* etapaDe e etapa: a conversa monta a próxima etapa de um plano que já existe; o "sim" põe o que veio nela (não cria outro plano) */
  const { texto: inicial, sugestao, area, substitui, etapaDe, etapa, enviar: enviarJa, comeco } = useLocalSearchParams<{
    enviar?: string;
    comeco?: string;
    texto?: string;
    sugestao?: string;
    area?: string;
    substitui?: string;
    etapaDe?: string;
    etapa?: string;
  }>();
  const naEtapa = !!(etapaDe && etapa && planos.some(x => x.id === etapaDe));
  const [texto, setTexto] = useState(inicial ?? '');
  const [pensando, setPensando] = useState(false);
  /* a montagem ao vivo do plano (com conta): cada busca e cada grupo que o Nivo começa */
  const [fases, setFases] = useState<Fase[]>([]);
  /* a resposta aparecendo aos poucos (as respostas prontas e as prévias só vêm quando o texto termina) */
  const escrita = useEscrita();
  const [erro, setErro] = useState<string | null>(null);
  const [semConversas, setSemConversas] = useState(false); // frente 08: acabaram as conversas do mês
  const plano = usePlano();
  const faltam = usuario ? restam(plano.conversas) : null;
  const [guardou, setGuardou] = useState<Lembrou[]>([]);
  const { aceito, aceitar: concordar } = useAceite();
  /* o pedido em andamento, para o botão Parar */
  const pedido = useRef<AbortController | null>(null);
  /* "Avisar sobre esta resposta": a mensagem aberta para escolher o motivo e as já avisadas */
  const [avisando, setAvisando] = useState<string | null>(null);
  const [avisadas, setAvisadas] = useState<string[]>([]);
  /* a IA é do Plus. No grátis: o plano do começo com 5 ajustes, depois 1 plano por mês com 3 ajustes cada; sem plano nem ajuste
     que caiba, o campo dá lugar ao plano feito à mão */
  const [acesso, setAcesso] = useState<Acesso | null>(null);
  useEffect(() => {
    if (usuario) lerAcesso().then(setAcesso);
  }, [usuario]);
  /* falar em vez de escrever: a fala vira texto no campo, e a pessoa confere antes de enviar */
  const voz = useVoz(setTexto);
  const daArea = areas.find(a => a.id === area);
  /* só as mensagens desta conversa: as da área de onde a pessoa veio, ou as gerais */
  const conversa = todas.filter(m => (m.area ?? '') === (daArea?.id ?? ''));
  const naArea = daArea ? { area: daArea.id } : {};
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const campo = useRef<ComponentRef<typeof TextInput>>(null);

  const enviar = async (t = texto) => {
    const msg = t.trim();
    if (!msg || pensando) return;
    setTexto('');
    setErro(null);
    const minha = { id: novoId(), quem: 'eu' as const, texto: msg, ...naArea };
    falar(minha);
    setPensando(true);
    setFases([]);
    escrita.limpar();
    const ctl = new AbortController();
    pedido.current = ctl;
    /* com conta, a resposta chega em partes: o texto vai aparecendo; o plano tem a montagem dele (e um texto próprio) */
    const aoVivo = (f: Fase) => {
      if (f.fase === 'texto') return escrita.por(f.texto);
      if (f.fase === 'montando') escrita.limpar();
      setFases(a => [...a, f]);
    };
    const r = await perguntar([...conversa, minha], !!usuario, planos, areas, area, porFrase.paraOIvo, ctl.signal, usuario ? aoVivo : undefined);
    pedido.current = null;
    /* parou no meio: fica o que a pessoa já leu */
    const lido = r.erro === PARADO ? escrita.atual() : '';
    if (!r.erro && !r.plano && r.texto) await escrita.terminar(r.texto);
    escrita.limpar();
    setPensando(false);
    if (lido) falar({ id: novoId(), quem: 'ia', texto: lido, ...naArea });
    setSemConversas(r.tipoErro === LIMITE_MES);
    if (r.conversas) anotarConversas(r.conversas);
    if (r.acesso) {
      setAcesso(r.acesso);
      if (r.acesso.nivel === 'amostra') anotarGratis(r.acesso.restam, r.acesso.ajustes, r.acesso.onboarding);
    }
    if (r.erro === PARADO) return;
    if (r.erro) return setErro(r.erro);
    /* a área de onde a pessoa veio vale primeiro; senão a que o Nivo sugeriu (a nova só é criada ao começar o plano) */
    const sug = r.area;
    const p = r.plano ? proposta(r.plano, area ?? (sug && !sug.nova ? (sug.id ?? undefined) : undefined), sug?.nova ? sug.nome : undefined) : null;
    if (p && comeco) evento('onboarding_plano');
    falar({ id: novoId(), quem: 'ia', texto: r.texto, plano: p?.id, ...(r.criar?.length ? { criar: r.criar } : {}), ...(r.opcoes?.length ? { opcoes: r.opcoes } : {}), ...naArea });
    if (r.lembrou?.length) setGuardou(r.lembrou);
    const volta = r.marcou?.length ? porFrase.aplicar(r.marcou) : null;
    if (volta && r.marcou) {
      const n = r.marcou.length;
      setAviso({ texto: n === 1 ? `Marquei: ${r.marcou[0].titulo}` : `Marquei ${n} coisas de hoje`, desfazer: volta });
    }
  };

  const parar = () => pedido.current?.abort();

  /* ?enviar=1 (o começo): manda a frase uma vez, assim que dá (com conta, depois do aceite) */
  const jaEnviou = useRef(false);
  useEffect(() => {
    if (!enviarJa || jaEnviou.current || !inicial) return;
    /* enquanto a conta carrega (a tela abre por baixo da porta), ainda não se sabe quem é: mandar agora iria para o exemplo e se perderia */
    if (carregando) return;
    if (usuario && aceito !== true) return;
    jaEnviou.current = true;
    enviar(inicial);
  }, [enviarJa, usuario, aceito, carregando]); // eslint-disable-line react-hooks/exhaustive-deps

  /* com conta, a mensagem vai para a IA da Anthropic: antes da primeira, a pessoa lê e concorda (sem conta, a resposta é do exemplo) */
  if (usuario && aceito === false) return <AntesDeComecar onConcordar={concordar} />;

  const vazia = conversa.length === 0;
  const pode = !!texto.trim() && !pensando;
  return (
    <SafeAreaView edges={largo ? [] : ['top']} className="flex-1 bg-fundo">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={rolagem}
          className="flex-1"
          onContentSizeChange={() => rolagem.current?.scrollToEnd({ animated: true })}
          contentContainerClassName={`w-full max-w-2xl self-center pb-6 ${largo ? 'px-12 pt-10' : 'px-[26px] pt-2'}`}
        >
          <View className="mb-4 h-12 flex-row items-center justify-between">
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              accessibilityRole="link"
              accessibilityLabel="Voltar"
              className="-ml-2.5 min-h-toque min-w-toque items-center justify-center"
            >
              <ChevronLeft size={24} color={COR.texto} />
            </Pressable>
            <View className="flex-row items-center gap-2">
              <Simbolo />
              <Text className="text-[17px] font-semibold text-texto">Nivo</Text>
              {daArea ? (
                <>
                  <Text className="text-[17px] text-apagado">·</Text>
                  <Ponto cor={daArea.cor} />
                  <Text className="text-[17px] text-apagado" numberOfLines={1}>
                    {daArea.nome}
                  </Text>
                </>
              ) : null}
            </View>
            <View className="w-11" />
          </View>
          {vazia && daArea ? (
            <View className="mb-6 mt-2">
              <Text className="font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">O que falta em {daArea.nome.toLowerCase()}?</Text>
              <Text className="mt-3 text-[17px] leading-6 text-apagado">
                Esta conversa é só de {daArea.nome}. Peça um plano novo, ajuste o que está difícil ou tire uma dúvida.
              </Text>
            </View>
          ) : vazia ? (
            <View className="mb-6 mt-2">
              <Text className="font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">Aonde você quer chegar?</Text>
              <Text className="mt-3 text-[17px] leading-6 text-apagado">Conte em uma frase. Eu monto o caminho em passos pequenos e ajusto quando a vida mudar.</Text>
              <Text className="mb-1 mt-8 text-sm text-apagado">Ou comece por uma destas</Text>
              {IDEIAS.map(({ texto: t, frase }) => (
                <Acao key={t} onPress={() => enviar(frase)}>
                  {t}
                </Acao>
              ))}
              <Text className="mb-1 mt-6 text-sm text-apagado">Prefere fazer do seu jeito?</Text>
              <Acao href={{ pathname: '/plano/editar', params: area ? { area } : {} }}>Montar o plano eu mesmo</Acao>
            </View>
          ) : null}

          {conversa.map(m => {
            const p = m.plano ? planos.find(x => x.id === m.plano) : undefined;
            return m.quem === 'eu' ? (
              <Text key={m.id} className="mb-5 max-w-[85%] self-end text-right text-[17px] font-bold leading-6 text-texto">
                {m.texto}
              </Text>
            ) : (
              <View key={m.id} className="mb-6">
                {m.texto ? (
                  <View className="mb-4 flex-row gap-3">
                    <View className="mt-0.5">
                      <Simbolo />
                    </View>
                    <Text className="flex-1 text-[17px] leading-6 text-texto">{m.texto}</Text>
                  </View>
                ) : null}
                {/* respostas prontas: só na última fala do Nivo, enquanto a pessoa não respondeu; o campo continua livre */}
                {m.opcoes?.length && !pensando && m.id === conversa.at(-1)?.id && acesso?.nivel !== 'fechado' ? (
                  <View className="-mt-2 mb-3 pl-8">
                    {[...m.opcoes, 'Ainda não sei'].map(o => (
                      <Pressable key={o} accessibilityRole="button" onPress={() => enviar(o)} className="min-h-toque flex-row items-center gap-2 self-start active:opacity-70">
                        <Text className={`text-lg font-bold ${o === 'Ainda não sei' ? 'text-apagado' : 'text-texto'}`}>{o}</Text>
                        {o === 'Ainda não sei' ? null : <ArrowRight size={18} color={COR.texto} strokeWidth={2} />}
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                {m.texto ? (
                  avisadas.includes(m.id) ? (
                    <Text className="-mt-2 mb-3 pl-8 text-sm text-apagado">Obrigado. Vamos olhar esta resposta.</Text>
                  ) : avisando === m.id ? (
                    <View className="-mt-2 mb-3 pl-8">
                      <Text className="text-sm text-apagado">O que há de errado com esta resposta?</Text>
                      {MOTIVOS.map(({ k, nome }) => (
                        <Pressable
                          key={k}
                          accessibilityRole="button"
                          onPress={() => {
                            avisar(m.texto, k, !!usuario);
                            setAvisadas(a => [...a, m.id]);
                            setAvisando(null);
                          }}
                          className="min-h-toque justify-center active:opacity-70"
                        >
                          <Text className="text-[17px] font-semibold text-texto">{nome}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : (
                    <Pressable accessibilityRole="button" onPress={() => setAvisando(m.id)} className="-mt-3 mb-2 min-h-toque justify-center self-start pl-8 active:opacity-70">
                      <Text className="text-sm text-apagado">Algo errado nesta resposta?</Text>
                    </Pressable>
                  )
                ) : null}
                {m.criar?.map((c, i) =>
                  c.criado ? (
                    <Text key={i} className="mb-3 text-[17px] text-apagado">
                      Criado: {c.nome}
                    </Text>
                  ) : (
                    <View key={i} className="mb-2">
                      <Text className="text-[15px] text-apagado">{[tipoCurto(c), quandoCurto(c)].filter(Boolean).join(' · ')}</Text>
                      {naoCriou[`${m.id}:${i}`] ? <Text className="text-[15px] text-perigo">{naoCriou[`${m.id}:${i}`]}</Text> : null}
                      <Acao
                        mais
                        onPress={() => {
                          const desfazer = porFrase.criar(c);
                          if (typeof desfazer === 'string') return setNaoCriou(n => ({ ...n, [`${m.id}:${i}`]: desfazer }));
                          marcarCriado(m.id, i, true);
                          setAviso({
                            texto: `Criei: ${c.nome}`,
                            desfazer: () => {
                              desfazer();
                              marcarCriado(m.id, i, false);
                            },
                          });
                        }}
                      >{`Criar “${c.nome}”`}</Acao>
                    </View>
                  ),
                )}
                {p ? (
                  <CartaoPlano
                    plano={p}
                    area={area}
                    textoAceitar={naEtapa ? 'Pôr nesta etapa' : undefined}
                    onAceitar={a => {
                      if (naEtapa) {
                        juntarNaEtapa(etapaDe!, etapa!, p.id);
                        return router.replace(`/plano/${etapaDe}`);
                      }
                      aceitar(p.id, a);
                      porFrase.criarDoPlano(p, a);
                      if (substitui && substitui !== p.id) mudarStatus(substitui, 'pausado');
                      if (comeco && comecouPlano()) return router.replace({ pathname: '/', params: { primeiro: '1' } });
                      router.replace('/');
                    }}
                    onMudar={() => {
                      setTexto('Mude o plano: ');
                      campo.current?.focus();
                    }}
                  />
                ) : null}
              </View>
            );
          })}
          {escrita.mostra ? (
            <View className="mb-6 flex-row gap-3">
              <View className="mt-0.5">
                <Simbolo />
              </View>
              <Text className="flex-1 text-[17px] leading-6 text-texto">{escrita.mostra}</Text>
            </View>
          ) : pensando && fases.length ? (
            <Montagem fases={fases} />
          ) : pensando ? (
            <Text className="mb-4 text-[17px] text-apagado">Pensando…</Text>
          ) : null}
          {erro ? <Aviso>{erro}</Aviso> : null}
          {(erro === PLUS && acesso?.nivel !== 'fechado') || semConversas ? <Acao href={{ pathname: '/plano/editar', params: area ? { area } : {} }}>Montar o plano eu mesmo</Acao> : null}
          {(erro === PLUS || semConversas) && acesso?.nivel !== 'fechado' && !plano.plus ? <Acao href="/plus">Conhecer o Plus</Acao> : null}
        </ScrollView>

        {usuario && acesso?.nivel === 'fechado' ? (
          <View className={`w-full max-w-2xl self-center pb-6 ${largo ? 'px-12 pb-8' : 'px-[26px]'}`}>
            <Text className="text-[17px] font-semibold text-texto">O plano do Nivo deste mês já saiu</Text>
            <Text className="mt-1 text-[15px] leading-[22px] text-apagado">
              No grátis, o Nivo monta {plano.noGratis.planosMes === 1 ? '1 plano' : `${plano.noGratis.planosMes} planos`} por mês, e no dia 1º libera de novo. Até lá, você monta e muda os planos à mão. No Plus, são {plano.noPlus.planosMes} planos por mês.
            </Text>
            <Acao href={{ pathname: '/plano/editar', params: area ? { area } : {} }}>Montar o plano eu mesmo</Acao>
            {!plano.plus ? <Acao href="/plus">Conhecer o Plus</Acao> : null}
          </View>
        ) : (
        <View className={`w-full max-w-2xl self-center pb-3 ${largo ? 'px-12 pb-8' : 'px-[26px]'}`}>
          <View className="flex-row items-end gap-2.5 rounded-[26px] bg-fraco py-1.5 pl-3 pr-1.5">
            <TextInput
              ref={campo}
              autoFocus
              value={texto}
              onChangeText={setTexto}
              placeholder={voz.ouvindo ? 'Ouvindo…' : sugestao ? `${sugestao}…` : 'Escreva ou fale com o Nivo'}
              placeholderTextColor={COR.apagado}
              accessibilityLabel="Mensagem para o Nivo"
              multiline
              onSubmitEditing={() => enviar()}
              blurOnSubmit
              className="max-h-32 min-h-toque flex-1 py-2.5 text-texto"
              style={{ fontSize: 17 }}
            />
            {pensando ? (
              <Pressable onPress={parar} accessibilityRole="button" accessibilityLabel="Parar a resposta" className="h-11 w-11 items-center justify-center rounded-full bg-acao">
                <Square size={14} color={COR['sobre-acao']} fill={COR['sobre-acao']} />
              </Pressable>
            ) : voz.ouvindo ? (
              <Pressable onPress={voz.parar} accessibilityRole="button" accessibilityLabel="Parar de ouvir" className="h-11 w-11 items-center justify-center rounded-full bg-acao">
                <Square size={14} color={COR['sobre-acao']} fill={COR['sobre-acao']} />
              </Pressable>
            ) : !texto.trim() && voz.pode ? (
              <Pressable onPress={voz.ouvir} accessibilityRole="button" accessibilityLabel="Falar com o Nivo" className="h-11 w-11 items-center justify-center rounded-full">
                <Mic size={20} color={COR.texto} strokeWidth={2} />
              </Pressable>
            ) : (
              <Pressable
                onPress={() => enviar()}
                disabled={!pode}
                accessibilityRole="button"
                accessibilityLabel="Enviar"
                className={`h-11 w-11 items-center justify-center rounded-full ${pode ? 'bg-acao' : ''}`}
              >
                <ArrowUp size={20} color={pode ? COR['sobre-acao'] : COR.apagado} strokeWidth={2.2} />
              </Pressable>
            )}
          </View>
          {voz.erro ? <Text className="mt-2 text-center text-sm text-apagado">{voz.erro}</Text> : null}
          {!usuario ? <Text className="mt-2 text-center text-sm text-apagado">Sem conta, o Nivo responde com planos de exemplo.</Text> : null}
          {usuario && acesso?.nivel === 'amostra' ? <Text className="mt-2 text-center text-sm text-apagado">{textoGratis(acesso)}</Text> : null}
          {/* frente 08: quando faltam poucas conversas no mês, avisa antes, com o número real e sem bronca */}
          {faltam !== null && faltam > 0 && faltam <= 3 ? (
            <Text className="mt-2 text-center text-sm text-apagado">
              {faltam === 1 ? 'Falta 1 conversa' : `Faltam ${faltam} conversas`} este mês.{' '}
              {plano.plus ? 'No dia 1º libera de novo.' : `No Plus são ${plano.noPlus.conversasMes}.`}
            </Text>
          ) : null}
        </View>
        )}
      </KeyboardAvoidingView>
      {aviso ? (
        <Desfazer
          texto={aviso.texto}
          onDesfazer={() => {
            aviso.desfazer();
            setAviso(null);
          }}
          onFim={() => setAviso(null)}
        />
      ) : guardou.length ? (
        <Desfazer
          texto={guardou.length === 1 ? `Guardei: ${guardou[0].texto}` : `Guardei ${guardou.length} coisas sobre você`}
          onDesfazer={() => {
            guardou.forEach(l => desfazerLembrou(l));
            setGuardou([]);
          }}
          onFim={() => setGuardou([])}
        />
      ) : null}
    </SafeAreaView>
  );
}

/* "Antes de conversar com o Nivo": uma vez por aparelho, antes da primeira mensagem com conta (Apple 5.1.2, Google Play).
   Diz para onde vai a mensagem, o que vai junto e o que não vai, e que a IA pode errar. O botão cheio é o passo final. */
const ANTES: string[] = [
  'Para responder, o Nivo manda a sua mensagem para a Anthropic, a empresa que faz o Claude, a IA por trás dele.',
  'Vai junto só o que ajuda a responder: a conversa, o que o Nivo sabe de você, as suas áreas e o que é de hoje. Remédios não vão.',
  'A Anthropic não usa as suas conversas para treinar a IA.',
  'A IA pode errar. Confira o que for importante e, em saúde ou dinheiro, procure quem entende do assunto.',
  'O que o Nivo guarda de você fica em Você › O que o Nivo sabe de você, e você muda ou apaga quando quiser.',
];

function AntesDeComecar({ onConcordar }: { onConcordar: () => void }) {
  const largo = useLargo();
  return (
    <SafeAreaView edges={largo ? [] : ['top', 'bottom']} className="flex-1 bg-fundo">
      <ScrollView contentContainerClassName={`w-full max-w-2xl self-center pb-8 ${largo ? 'px-12 pt-10' : 'px-[26px] pt-2'}`}>
        <View className="mb-4 h-12 flex-row items-center">
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            accessibilityRole="link"
            accessibilityLabel="Voltar"
            className="-ml-2.5 min-h-toque min-w-toque items-center justify-center"
          >
            <ChevronLeft size={24} color={COR.texto} />
          </Pressable>
        </View>
        <Simbolo />
        <Text className="mt-4 font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">Antes de conversar</Text>
        {ANTES.map(t => (
          <Text key={t} className="mt-4 text-[17px] leading-6 text-texto">
            {t}
          </Text>
        ))}
        <View className="mt-10 gap-1">
          <Botao onPress={onConcordar}>Concordar e conversar</Botao>
          <Botao tipo="secundario" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            Agora não
          </Botao>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
