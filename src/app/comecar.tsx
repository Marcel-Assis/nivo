/* O começo do Nivo (onboarding, 27/12/2026; Roda da Vida, Marcel 30/12/2026: triagem, "como você se sente", a pontuação de cada
   área que a pessoa pode mudar, e uma recomendação que ela aceita ou não). Abre na primeira vez, quando ainda não há nenhum plano.
   Curto (Marcel, "certo": começo curto, uma área por vez, saúde opcional com autorização):
   1. Sua rotina: trabalho, tempo por dia e parte do dia (a triagem; nada de saúde aqui);
   2. Como você está: uma frase por área (src/dados/comoEsta.ts), cinco respostas; a que a pessoa pula não vira área;
   3. Sua roda: as áreas com a nota das respostas, que a pessoa ajusta no − e no +. Autoavaliação, não diagnóstico;
   4. Por onde começar: uma área só (as duas mais baixas vêm sugeridas), o objetivo dela e o plano, pelo Nivo (no grátis, o plano
      do começo vem com 5 ajustes) ou à mão. As outras áreas ficam para depois, sem cobrança.
   Depois, o Hoje, já com o primeiro passo para marcar.
   Caderno: só texto, a escolhida com o marca-texto, o botão cheio só no passo final de cada tela. "Pular" fica no alto, discreto.
   As respostas ficam no aparelho (src/lib/comeco.ts) e cada etapa entra no funil. */
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Acao, Botao, Escolha, Secao, Simbolo, useLargo } from '../components/ui';
import { NotaAreas, salvarNotas } from '../components/NotaAreas';
import { Roda } from '../components/Roda';
import { FRASES, RESPOSTAS, TRABALHOS, ideiasDe, notaDasRespostas } from '../dados/comoEsta';
import { hoje } from '../dados/datas';
import { useLoja } from '../dados/loja';
import { notaDe } from '../dados/roda';
import { useConta } from '../dados/conta';
import { configurado } from '../dados/supabase';
import { PARTES, TEMPOS, mudarComeco, pedidoDoComeco, useComeco } from '../lib/comeco';
import { evento } from '../lib/funil';
import { usePlano } from '../plus/plano';
import { COR } from '../tema/cores';


export default function Comecar() {
  const largo = useLargo();
  const { usuario } = useConta();
  const plano = usePlano();
  const c = useComeco();
  const loja = useLoja();
  const [passo, setPasso] = useState<0 | 1 | 2 | 3>(0);
  const [trabalho, setTrabalho] = useState('');
  const [respostas, setRespostas] = useState<Record<string, number>>({}); // área → índice de RESPOSTAS
  const [ajustar, setAjustar] = useState(false);
  const [ajuste, setAjuste] = useState<Record<string, number>>({});
  const [areaId, setAreaId] = useState('');
  const [objetivo, setObjetivo] = useState('');
  const [tempo, setTempo] = useState('');
  const [parte, setParte] = useState('');

  /* volta de onde parou (depois de criar a conta, por exemplo) */
  useEffect(() => {
    if (!c.pronto) return;
    if (c.objetivo) setObjetivo(o => o || c.objetivo);
    if (c.tempo) setTempo(t => t || c.tempo);
    if (c.parte) setParte(p => p || c.parte);
    if (c.trabalho) setTrabalho(t => t || c.trabalho!);
    if (c.tempo && c.parte) setPasso(1);
    if (loja.areas.some(a => notaDe(a))) setPasso(3);
    if (c.estado === 'novo') {
      evento('onboarding_viu');
      mudarComeco({ estado: 'respondendo' });
    }
  }, [c.pronto]); // eslint-disable-line react-hooks/exhaustive-deps

  const pular = () => {
    evento('onboarding_pulou');
    mudarComeco({ estado: 'pulou' });
    router.replace('/');
  };
  /* 1 → 2: as respostas viram as áreas com a nota (a que ficou sem resposta não vira área) */
  const verRoda = () => {
    evento('onboarding_nota');
    const linhas = FRASES.filter(f => respostas[f.area] !== undefined).map(f => ({ chave: f.area, nome: f.area }));
    const notas = Object.fromEntries(linhas.map(l => [l.chave, notaDasRespostas([respostas[l.chave]])!]));
    salvarNotas(linhas.map(l => ({ ...l, area: loja.areas.find(a => a.nome === l.nome) })), notas, hoje(), loja);
    setPasso(2);
  };
  /* as áreas por nota, da mais baixa para a mais alta; as duas primeiras vêm sugeridas */
  const porNota = [...loja.areas].filter(a => notaDe(a)).sort((a, b) => notaDe(a)!.nota - notaDe(b)!.nota);
  const area = loja.areas.find(a => a.id === areaId);
  /* o plano: com conta, o Nivo monta na conversa; sem conta (com o banco ligado), primeiro a conta; sem banco, o exemplo */
  const comNivo = () => {
    evento('onboarding_rotina');
    mudarComeco({ objetivo: objetivo.trim(), tempo, parte, trabalho, area: areaId, estado: 'montando' });
    if (!usuario && configurado) return router.push({ pathname: '/entrar', params: { depois: '/comecar' } });
    const texto = pedidoDoComeco({ objetivo, tempo, parte, trabalho, area: area?.nome, nota: area ? (notaDe(area)?.nota ?? null) : null });
    router.replace({ pathname: '/conversa', params: { texto, enviar: '1', comeco: '1', ...(areaId ? { area: areaId } : null) } });
  };
  const aMao = () => {
    evento('onboarding_rotina');
    mudarComeco({ objetivo: objetivo.trim(), tempo, parte, trabalho, area: areaId, estado: 'montando' });
    router.replace({ pathname: '/plano/editar', params: { nome: objetivo.trim().slice(0, 60), comeco: '1', ...(areaId ? { area: areaId } : null) } });
  };
  const fechado = !!usuario && !plano.plus && plano.gratis !== null && plano.gratis.planosRestam === 0;

  return (
    <SafeAreaView edges={largo ? [] : ['top', 'bottom']} className="flex-1 bg-fundo">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName={`w-full max-w-2xl self-center pb-10 ${largo ? 'px-12 pt-10' : 'px-[26px] pt-2'}`}>
          <View className="mb-4 h-12 flex-row items-center justify-between">
            {passo > 0 ? (
              <Pressable onPress={() => setPasso((passo - 1) as 0 | 1 | 2)} accessibilityRole="button" accessibilityLabel="Voltar" className="-ml-2.5 min-h-toque min-w-toque items-center justify-center">
                <ChevronLeft size={24} color={COR.texto} />
              </Pressable>
            ) : (
              <Simbolo />
            )}
            <Text className="text-[15px] text-apagado">{passo + 1} de 4</Text>
            <Pressable onPress={pular} accessibilityRole="button" className="-mr-2 min-h-toque min-w-toque items-center justify-center px-2">
              <Text className="text-[17px] text-apagado">Pular</Text>
            </Pressable>
          </View>

          {passo === 0 ? (
            <>
              <Text className="font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">Como é a sua rotina?</Text>
              <Text className="mt-3 text-[17px] leading-6 text-apagado">Para o Nivo sugerir só o que cabe na sua fase agora.</Text>
              <View accessibilityRole="radiogroup" className="mt-4">
                {TRABALHOS.map(t => (
                  <Escolha key={t} ativa={trabalho === t} onPress={() => setTrabalho(t)}>
                    {t}
                  </Escolha>
                ))}
              </View>
              <Secao>Quanto tempo livre você tem por dia?</Secao>
              <View className="flex-row flex-wrap gap-x-5" accessibilityRole="radiogroup">
                {TEMPOS.map(t => (
                  <Escolha key={t} ativa={tempo === t} onPress={() => setTempo(t)}>
                    {t}
                  </Escolha>
                ))}
              </View>
              <Secao>Quando fica mais fácil?</Secao>
              <View className="flex-row flex-wrap gap-x-5" accessibilityRole="radiogroup">
                {PARTES.map(p => (
                  <Escolha key={p} ativa={parte === p} onPress={() => setParte(p)}>
                    {p}
                  </Escolha>
                ))}
              </View>
              <View className="mt-8">
                <Botao
                  desligado={!trabalho || !tempo || !parte}
                  onPress={() => {
                    evento('onboarding_rotina');
                    mudarComeco({ trabalho, tempo, parte });
                    setPasso(1);
                  }}
                >
                  Continuar
                </Botao>
              </View>
            </>
          ) : passo === 1 ? (
            <>
              <Text className="font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">Como você está?</Text>
              <Text className="mt-3 text-[17px] leading-6 text-apagado">Quanto cada frase tem a ver com você hoje. Pule a que não importa agora.</Text>
              {FRASES.map(f => (
                <View key={f.area} className="mt-6">
                  <Text className="text-[15px] text-apagado">{f.area}</Text>
                  <Text className="mt-0.5 text-[19px] font-semibold leading-6 text-texto">{f.frase}</Text>
                  <View className="mt-2 flex-row justify-between" accessibilityRole="radiogroup" accessibilityLabel={f.frase}>
                    {RESPOSTAS.map((r, i) => {
                      const ativa = respostas[f.area] === i;
                      return (
                        <Pressable
                          key={r}
                          accessibilityRole="radio"
                          accessibilityLabel={r}
                          accessibilityState={{ selected: ativa }}
                          onPress={() => setRespostas(x => (ativa ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== f.area)) : { ...x, [f.area]: i }))}
                          className="min-h-toque flex-1 items-center gap-1 active:opacity-70"
                        >
                          <View className={`h-7 w-7 rounded-full border-[1.5px] ${ativa ? 'border-texto bg-texto' : 'border-anel'}`} />
                          <Text numberOfLines={1} className={`text-[12px] ${ativa ? 'font-bold text-texto' : 'text-apagado'}`}>
                            {r}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
              <View className="mt-8">
                <Botao onPress={verRoda} desligado={!Object.keys(respostas).length}>
                  Ver a minha roda
                </Botao>
              </View>
            </>
          ) : passo === 2 ? (
            <>
              <Text className="font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">Sua roda</Text>
              <Text className="mb-4 mt-3 text-[17px] leading-6 text-apagado">Cada área de 0 a 10, pelas suas respostas. É uma autoavaliação, não um diagnóstico: mude o que não parecer você.</Text>
              {ajustar ? (
                <NotaAreas
                  linhas={loja.areas.map(a => ({ chave: a.id, nome: a.nome }))}
                  notas={{ ...Object.fromEntries(loja.areas.map(a => [a.id, notaDe(a)?.nota ?? 5])), ...ajuste }}
                  mudar={(k, n) => setAjuste(x => ({ ...x, [k]: n }))}
                />
              ) : (
                <Roda simples />
              )}
              <View className="mt-6">
                <Botao
                  onPress={() => {
                    if (Object.keys(ajuste).length) salvarNotas(loja.areas.map(a => ({ chave: a.id, nome: a.nome, area: a })), ajuste, hoje(), loja);
                    setAjustar(false);
                    setAjuste({});
                    setPasso(3);
                  }}
                >
                  {ajustar ? 'Salvar e continuar' : 'Está certo, continuar'}
                </Botao>
              </View>
              {!ajustar ? (
                <View className="mt-4 items-center">
                  <Acao onPress={() => setAjustar(true)}>Ajustar os números</Acao>
                </View>
              ) : null}
            </>
          ) : (
            <>
              <Text className="font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">Por onde começar?</Text>
              <Text className="mt-3 text-[17px] leading-6 text-apagado">Uma área de cada vez. As outras esperam, sem pressa.</Text>
              <View accessibilityRole="radiogroup" className="mt-4">
                {porNota.map((a, i) => (
                  <Escolha key={a.id} ativa={areaId === a.id} ponto={a.cor} onPress={() => (setAreaId(a.id), setObjetivo(''))}>
                    {`${a.nome} · ${notaDe(a)!.nota}${i < 2 ? ' · sugerida' : ''}`}
                  </Escolha>
                ))}
              </View>
              {area ? (
                <>
                  <Secao>O que você quer em {area.nome.toLowerCase()}?</Secao>
                  <TextInput
                    value={objetivo}
                    onChangeText={setObjetivo}
                    placeholder={`Ex.: ${ideiasDe(area.nome)[0] ?? 'Um objetivo pequeno'}`}
                    placeholderTextColor={COR.apagado}
                    accessibilityLabel="O que você quer alcançar"
                    className="mt-1 min-h-[52px] rounded-2xl bg-fraco px-4 py-3 text-texto"
                    style={{ fontSize: 17 }}
                  />
                  <View className="mt-1" accessibilityRole="radiogroup">
                    {ideiasDe(area.nome).map(i => (
                      <Escolha key={i} ativa={objetivo === i} onPress={() => setObjetivo(i)}>
                        {i}
                      </Escolha>
                    ))}
                  </View>
                </>
              ) : null}
              <View className="mt-8 gap-1">
                {fechado ? (
                  <Botao onPress={aMao} desligado={!objetivo.trim()}>
                    Montar o meu objetivo
                  </Botao>
                ) : (
                  <>
                    <Botao onPress={comNivo} desligado={!objetivo.trim()}>
                      Montar o meu objetivo com o Nivo
                    </Botao>
                    <Text className="mt-2 text-center text-[15px] text-apagado">
                      {!usuario && configurado
                        ? 'Antes, você cria a sua conta. Leva um minuto.'
                        : usuario && !plano.plus && plano.gratis?.onboarding
                          ? `Você vê o objetivo antes de começar e pode ajustar até ${plano.noGratis.onboardingAjustes} vezes.`
                          : 'Você vê o objetivo antes de começar e decide se quer.'}
                    </Text>
                  </>
                )}
              </View>
              {!fechado && objetivo.trim() ? (
                <View className="mt-4 items-center">
                  <Acao onPress={aMao}>Prefiro montar eu mesmo</Acao>
                </View>
              ) : null}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
