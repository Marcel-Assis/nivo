/* O começo do Nivo (onboarding, 27/12/2026). Abre na primeira vez, quando ainda não há nenhum plano, com o objetivo no centro:
   0. "Como está cada parte da sua vida?" (Roda da Vida, 30/12/2026): a nota de 0 a 10 das áreas clássicas; as que ganham nota viram
      as áreas da pessoa, e as mais baixas aparecem na pergunta seguinte como ponto de partida;
   1. "O que você quer alcançar?", com ideias para tocar;
   2. quanto tempo por dia e em que parte do dia;
   3. o plano: o Nivo monta na conversa (no grátis, o plano do começo vem com 5 ajustes) ou a pessoa monta à mão;
   4. o Hoje, já com o primeiro passo para marcar.
   Caderno: só texto, a escolhida com o marca-texto, o botão cheio só no passo final de cada tela. "Pular" fica no alto, discreto.
   As respostas ficam no aparelho (src/lib/comeco.ts) e cada etapa entra no funil. */
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Acao, Botao, Escolha, Secao, Simbolo, useLargo } from '../components/ui';
import { NotaAreas, linhasDaNota, salvarNotas } from '../components/NotaAreas';
import { hoje } from '../dados/datas';
import { useLoja } from '../dados/loja';
import { notaDe } from '../dados/roda';
import { useConta } from '../dados/conta';
import { configurado } from '../dados/supabase';
import { PARTES, TEMPOS, mudarComeco, pedidoDoComeco, useComeco } from '../lib/comeco';
import { evento } from '../lib/funil';
import { usePlano } from '../plus/plano';
import { COR } from '../tema/cores';

const IDEIAS = ['Passar numa prova ou concurso', 'Voltar a correr', 'Ler mais livros', 'Dormir melhor', 'Aprender inglês', 'Juntar dinheiro para uma viagem'];

export default function Comecar() {
  const largo = useLargo();
  const { usuario } = useConta();
  const plano = usePlano();
  const c = useComeco();
  const loja = useLoja();
  const [passo, setPasso] = useState<0 | 1 | 2>(0);
  const linhasNota = linhasDaNota(loja.areas, true);
  const [notas, setNotas] = useState<Record<string, number>>({});
  /* as duas áreas com a nota mais baixa (até 6), para sugerir por onde começar */
  const baixas = loja.areas
    .map(a => ({ nome: a.nome, nota: notaDe(a)?.nota ?? null }))
    .filter((x): x is { nome: string; nota: number } => x.nota !== null && x.nota <= 6)
    .sort((a, b) => a.nota - b.nota)
    .slice(0, 2);
  const [objetivo, setObjetivo] = useState('');
  const [tempo, setTempo] = useState('');
  const [parte, setParte] = useState('');

  /* volta de onde parou (depois de criar a conta, por exemplo) */
  useEffect(() => {
    if (!c.pronto) return;
    if (c.objetivo) setObjetivo(o => o || c.objetivo);
    if (c.tempo) setTempo(t => t || c.tempo);
    if (c.parte) setParte(p => p || c.parte);
    if (loja.areas.some(a => notaDe(a) !== null)) setPasso(1);
    if (c.objetivo && c.tempo) setPasso(2);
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
  const seguir = () => {
    if (!objetivo.trim()) return;
    evento('onboarding_objetivo');
    mudarComeco({ objetivo: objetivo.trim() });
    setPasso(2);
  };
  /* o plano: com conta, o Nivo monta na conversa; sem conta (com o banco ligado), primeiro a conta; sem banco, o exemplo */
  const comNivo = () => {
    evento('onboarding_rotina');
    mudarComeco({ objetivo: objetivo.trim(), tempo, parte, estado: 'montando' });
    if (!usuario && configurado) return router.push({ pathname: '/entrar', params: { depois: '/comecar' } });
    router.replace({ pathname: '/conversa', params: { texto: pedidoDoComeco({ objetivo, tempo, parte }), enviar: '1', comeco: '1' } });
  };
  const aMao = () => {
    evento('onboarding_rotina');
    mudarComeco({ objetivo: objetivo.trim(), tempo, parte, estado: 'montando' });
    router.replace({ pathname: '/plano/editar', params: { nome: objetivo.trim().slice(0, 60), comeco: '1' } });
  };
  const fechado = !!usuario && !plano.plus && plano.gratis !== null && plano.gratis.planosRestam === 0;

  return (
    <SafeAreaView edges={largo ? [] : ['top', 'bottom']} className="flex-1 bg-fundo">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName={`w-full max-w-2xl self-center pb-10 ${largo ? 'px-12 pt-10' : 'px-[26px] pt-2'}`}>
          <View className="mb-4 h-12 flex-row items-center justify-between">
            {passo > 0 ? (
              <Pressable onPress={() => setPasso(passo === 2 ? 1 : 0)} accessibilityRole="button" accessibilityLabel="Voltar" className="-ml-2.5 min-h-toque min-w-toque items-center justify-center">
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
              <Text className="font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">Como está cada parte da sua vida?</Text>
              <Text className="mt-3 text-[17px] leading-6 text-apagado">De 0 a 10, do jeito que você sente. Dê nota só às que importam agora: elas viram as suas áreas.</Text>
              <View className="mt-4">
                <NotaAreas linhas={linhasNota} notas={notas} mudar={(k, n) => setNotas(x => ({ ...x, [k]: n }))} />
              </View>
              <View className="mt-8">
                <Botao
                  desligado={!Object.keys(notas).length}
                  onPress={() => {
                    evento('onboarding_nota');
                    salvarNotas(linhasNota, notas, hoje(), loja);
                    setPasso(1);
                  }}
                >
                  Continuar
                </Botao>
              </View>
              <View className="mt-4 items-center">
                <Acao onPress={() => setPasso(1)}>Agora não</Acao>
              </View>
            </>
          ) : passo === 1 ? (
            <>
              <Text className="font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">O que você quer alcançar?</Text>
              <Text className="mt-3 text-[17px] leading-6 text-apagado">
                {baixas.length
                  ? `${baixas.map(b => `${b.nome} está com ${b.nota}`).join(' e ')}. Pode começar por ${baixas.length === 1 ? 'ela' : 'uma delas'}, ou por qualquer outra coisa.`
                  : 'Pode ser grande ou pequeno. O Nivo transforma em passos que cabem no seu dia.'}
              </Text>
              <TextInput
                value={objetivo}
                onChangeText={setObjetivo}
                placeholder="Ex.: Passar no concurso em junho"
                placeholderTextColor={COR.apagado}
                accessibilityLabel="O que você quer alcançar"
                returnKeyType="next"
                onSubmitEditing={seguir}
                className="mt-6 min-h-[52px] rounded-2xl bg-fraco px-4 py-3 text-texto"
                style={{ fontSize: 17 }}
              />
              <Secao>Ou toque numa ideia</Secao>
              <View accessibilityRole="radiogroup">
                {IDEIAS.map(i => (
                  <Escolha key={i} ativa={objetivo === i} onPress={() => setObjetivo(i)}>
                    {i}
                  </Escolha>
                ))}
              </View>
              <View className="mt-8">
                <Botao onPress={seguir} desligado={!objetivo.trim()}>
                  Continuar
                </Botao>
              </View>
            </>
          ) : (
            <>
              <Text className="font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto">Quanto tempo você tem por dia?</Text>
              <Text className="mt-3 text-[17px] leading-6 text-apagado">Para {objetivo.trim().replace(/[.!]+$/, '').toLowerCase()}. Melhor pouco todo dia do que muito de vez em quando.</Text>
              <View accessibilityRole="radiogroup" className="mt-4">
                {TEMPOS.map(t => (
                  <Escolha key={t} ativa={tempo === t} onPress={() => setTempo(t)}>
                    {t}
                  </Escolha>
                ))}
              </View>
              <Secao>Quando fica mais fácil?</Secao>
              <View accessibilityRole="radiogroup">
                {PARTES.map(p => (
                  <Escolha key={p} ativa={parte === p} onPress={() => setParte(p)}>
                    {p}
                  </Escolha>
                ))}
              </View>
              <View className="mt-8 gap-1">
                {fechado ? (
                  <Botao onPress={aMao} desligado={!tempo || !parte}>
                    Montar o meu plano
                  </Botao>
                ) : (
                  <>
                    <Botao onPress={comNivo} desligado={!tempo || !parte}>
                      Montar o meu plano com o Nivo
                    </Botao>
                    <Text className="mt-2 text-center text-[15px] text-apagado">
                      {!usuario && configurado
                        ? 'Antes, você cria a sua conta. Leva um minuto.'
                        : usuario && !plano.plus && plano.gratis?.onboarding
                          ? `Você vê o plano antes de começar e pode ajustar até ${plano.noGratis.onboardingAjustes} vezes.`
                          : 'Você vê o plano antes de começar e ajusta o que quiser.'}
                    </Text>
                  </>
                )}
              </View>
              {!fechado ? (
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
