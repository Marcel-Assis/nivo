/* Conversa com o Ivo (Caderno: sem balões): abre pela linha do Ivo no alto das telas. Vazia, é o Começar: "Aonde você quer chegar?"
   com ideias prontas em linhas de texto. As falas da pessoa ficam em negrito, à direita; as do Ivo, em texto corrido, com o símbolo.
   O Ivo tira dúvidas e propõe um plano; "Começar este plano" cria tudo de uma vez, na área escolhida (o Hoje passa a mostrar).
   ?texto= já deixa a frase no campo; ?sugestao= é a dica da linha de onde veio; ?area= é a área de onde a pessoa veio.
   Cada área tem a sua conversa, como uma thread (Marcel, 26/12/2026): vinda de uma área, a conversa é só dela; das outras telas,
   é a conversa geral, onde um objetivo novo vira uma área. O que o Ivo sabe de você vale para todas. */
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUp, ChevronLeft } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CartaoPlano } from '../components/CartaoPlano';
import { Acao, Aviso, Desfazer, Ponto, Simbolo, useLargo } from '../components/ui';
import { useConta } from '../dados/conta';
import { novoId } from '../dados/datas';
import { desfazerLembrou } from '../assistente/memoria';
import { type Lembrou, LIMITE_MES, PLUS, perguntar } from '../dados/ia';
import { quandoCurto, tipoCurto, usePorFrase } from '../assistente/porFrase';
import { anotarConversas, restam, usePlano } from '../plus/plano';
import { useLoja } from '../dados/loja';
import { COR } from '../tema/cores';

const IDEIAS: { texto: string; frase: string }[] = [
  { texto: 'Estudar para uma prova', frase: 'Preciso estudar para uma prova' },
  { texto: 'Ler mais livros', frase: 'Quero ler mais livros' },
  { texto: 'Correr 5 km', frase: 'Quero voltar a correr' },
  { texto: 'Dormir melhor', frase: 'Quero dormir melhor' },
];

export default function Conversa() {
  const largo = useLargo();
  const { usuario } = useConta();
  const { conversa: todas, planos, areas, falar, proposta, aceitar, mudarStatus, marcarCriado } = useLoja();
  /* criar e marcar por frase: o dia vai para o Ivo, e o que ele devolve o app aplica (marcar na hora, criar com o toque em Criar) */
  const porFrase = usePorFrase();
  const [aviso, setAviso] = useState<{ texto: string; desfazer: () => void } | null>(null);
  /* substitui: o plano que a versão mais leve troca ("Você ficou N dias fora"): ao começar a nova, o antigo fica pausado */
  const { texto: inicial, sugestao, area, substitui } = useLocalSearchParams<{ texto?: string; sugestao?: string; area?: string; substitui?: string }>();
  const [texto, setTexto] = useState(inicial ?? '');
  const [pensando, setPensando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [semConversas, setSemConversas] = useState(false); // frente 08: acabaram as conversas do mês
  const plano = usePlano();
  const faltam = usuario ? restam(plano.conversas) : null;
  const [guardou, setGuardou] = useState<Lembrou[]>([]);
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
    const r = await perguntar([...conversa, minha], !!usuario, planos, areas, area, porFrase.paraOIvo);
    setPensando(false);
    setSemConversas(r.tipoErro === LIMITE_MES);
    if (r.conversas) anotarConversas(r.conversas);
    if (r.erro) return setErro(r.erro);
    /* a área de onde a pessoa veio vale primeiro; senão a que o Ivo sugeriu (a nova só é criada ao começar o plano) */
    const sug = r.area;
    const p = r.plano ? proposta(r.plano, area ?? (sug && !sug.nova ? (sug.id ?? undefined) : undefined), sug?.nova ? sug.nome : undefined) : null;
    falar({ id: novoId(), quem: 'ia', texto: r.texto, plano: p?.id, ...(r.criar?.length ? { criar: r.criar } : {}), ...naArea });
    if (r.lembrou?.length) setGuardou(r.lembrou);
    const volta = r.marcou?.length ? porFrase.aplicar(r.marcou) : null;
    if (volta && r.marcou) {
      const n = r.marcou.length;
      setAviso({ texto: n === 1 ? `Marquei: ${r.marcou[0].titulo}` : `Marquei ${n} coisas de hoje`, desfazer: volta });
    }
  };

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
              <Text className="text-[17px] font-semibold text-texto">Ivo</Text>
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
                {m.criar?.map((c, i) =>
                  c.criado ? (
                    <Text key={i} className="mb-3 text-[17px] text-apagado">
                      Criado: {c.nome}
                    </Text>
                  ) : (
                    <View key={i} className="mb-2">
                      <Text className="text-[15px] text-apagado">{[tipoCurto(c), quandoCurto(c)].filter(Boolean).join(' · ')}</Text>
                      <Acao
                        mais
                        onPress={() => {
                          const desfazer = porFrase.criar(c);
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
                    onAceitar={a => {
                      aceitar(p.id, a);
                      if (substitui && substitui !== p.id) mudarStatus(substitui, 'pausado');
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
          {pensando ? <Text className="mb-4 text-[17px] text-apagado">Pensando…</Text> : null}
          {erro ? <Aviso>{erro}</Aviso> : null}
          {erro === PLUS || semConversas ? <Acao href={{ pathname: '/plano/editar', params: area ? { area } : {} }}>Montar o plano eu mesmo</Acao> : null}
          {(erro === PLUS || semConversas) && !plano.plus ? <Acao href="/plus">Conhecer o Plus</Acao> : null}
        </ScrollView>

        <View className={`w-full max-w-2xl self-center pb-3 ${largo ? 'px-12 pb-8' : 'px-[26px]'}`}>
          <View className="flex-row items-end gap-2.5 rounded-[26px] bg-fraco py-1.5 pl-3 pr-1.5">
            <TextInput
              ref={campo}
              autoFocus
              value={texto}
              onChangeText={setTexto}
              placeholder={sugestao ? `${sugestao}…` : 'Escreva para o Ivo'}
              placeholderTextColor={COR.apagado}
              accessibilityLabel="Mensagem para o Ivo"
              multiline
              onSubmitEditing={() => enviar()}
              blurOnSubmit
              className="max-h-32 min-h-toque flex-1 py-2.5 text-texto"
              style={{ fontSize: 17 }}
            />
            <Pressable
              onPress={() => enviar()}
              disabled={!pode}
              accessibilityRole="button"
              accessibilityLabel="Enviar"
              className={`h-11 w-11 items-center justify-center rounded-full ${pode ? 'bg-acao' : ''}`}
            >
              <ArrowUp size={20} color={pode ? COR['sobre-acao'] : COR.apagado} strokeWidth={2.2} />
            </Pressable>
          </View>
          {!usuario ? <Text className="mt-2 text-center text-sm text-apagado">Sem conta, o Ivo responde com planos de exemplo.</Text> : null}
          {/* frente 08: quando faltam poucas conversas no mês, avisa antes, com o número real e sem bronca */}
          {faltam !== null && faltam > 0 && faltam <= 3 ? (
            <Text className="mt-2 text-center text-sm text-apagado">
              {faltam === 1 ? 'Falta 1 conversa' : `Faltam ${faltam} conversas`} este mês.{' '}
              {plano.plus ? 'No dia 1º libera de novo.' : `No Plus são ${plano.noPlus.conversasMes}.`}
            </Text>
          ) : null}
        </View>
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
