/* Conversa com o Nivo: abre pelo campo do assistente no alto das abas. Vazia, é o Começar: "Aonde você quer chegar?" com ideias prontas.
   O Nivo tira dúvidas e propõe um plano num cartão; "Começar este plano" cria tudo de uma vez (o Hoje passa a mostrar).
   ?texto= já deixa a frase no campo; ?sugestao= é a dica do campo da tela de onde veio. */
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUp, BookOpen, ChevronLeft, Footprints, Languages, Moon, type LucideIcon } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CartaoPlano } from '../components/CartaoPlano';
import { Aviso, Simbolo, useLargo } from '../components/ui';
import { useConta } from '../dados/conta';
import { novoId } from '../dados/datas';
import { perguntar } from '../dados/ia';
import { useLoja } from '../dados/loja';
import { COR } from '../tema/cores';

const IDEIAS: { texto: string; frase: string; Icone: LucideIcon; cor: string }[] = [
  { texto: 'Aprender uma língua', frase: 'Quero aprender inglês do zero', Icone: Languages, cor: 'bg-p2' },
  { texto: 'Ler mais livros', frase: 'Quero ler mais livros', Icone: BookOpen, cor: 'bg-p1' },
  { texto: 'Correr 5 km', frase: 'Quero voltar a correr', Icone: Footprints, cor: 'bg-p3' },
  { texto: 'Dormir melhor', frase: 'Quero dormir melhor', Icone: Moon, cor: 'bg-p4' },
];

export default function Conversa() {
  const largo = useLargo();
  const { usuario } = useConta();
  const { conversa, planos, falar, proposta, aceitar } = useLoja();
  const { texto: inicial, sugestao } = useLocalSearchParams<{ texto?: string; sugestao?: string }>();
  const [texto, setTexto] = useState(inicial ?? '');
  const [pensando, setPensando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const campo = useRef<ComponentRef<typeof TextInput>>(null);

  const enviar = async (t = texto) => {
    const msg = t.trim();
    if (!msg || pensando) return;
    setTexto('');
    setErro(null);
    const minha = { id: novoId(), quem: 'eu' as const, texto: msg };
    falar(minha);
    setPensando(true);
    const r = await perguntar([...conversa, minha], !!usuario, planos);
    setPensando(false);
    if (r.erro) return setErro(r.erro);
    const p = r.plano ? proposta(r.plano) : null;
    falar({ id: novoId(), quem: 'ia', texto: r.texto, plano: p?.id });
  };

  const vazia = conversa.length === 0;
  return (
    <SafeAreaView edges={largo ? [] : ['top']} className="flex-1 bg-fundo">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={rolagem}
          className="flex-1"
          onContentSizeChange={() => rolagem.current?.scrollToEnd({ animated: true })}
          contentContainerClassName={`w-full max-w-2xl self-center pb-6 ${largo ? 'px-12 pt-10' : 'px-5 pt-4'}`}
        >
          <View className="mb-4 flex-row items-center justify-between">
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              accessibilityRole="link"
              accessibilityLabel="Voltar"
              className="-ml-2 min-h-toque min-w-toque items-center justify-center rounded-full"
            >
              <ChevronLeft size={24} color={COR.texto} />
            </Pressable>
            <View className="flex-row items-center gap-2">
              <Simbolo />
              <Text className="text-base font-semibold text-texto">Nivo</Text>
            </View>
            <View className="w-11" />
          </View>
          {vazia ? (
            <View className="mb-6 mt-4">
              <Text className="font-titulo text-[40px] font-bold leading-[44px] text-texto">Aonde você quer chegar?</Text>
              <Text className="mt-3 text-base text-apagado">Conte em uma frase. Eu monto o caminho em passos pequenos e ajusto quando a vida mudar.</Text>
              <Text className="mb-2 ml-0.5 mt-8 text-sm font-semibold text-apagado">Ou comece por uma destas</Text>
              {IDEIAS.map(({ texto: t, frase, Icone, cor }) => (
                <Pressable
                  key={t}
                  onPress={() => enviar(frase)}
                  accessibilityRole="button"
                  className="mb-2 min-h-[64px] flex-row items-center gap-3 rounded-[20px] border border-linha bg-cartao px-3 hover:border-apagado"
                >
                  <View className={`h-10 w-10 items-center justify-center rounded-full ${cor}`}>
                    <Icone size={20} color="#15140F" strokeWidth={2} />
                  </View>
                  <Text className="text-base text-texto">{t}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {conversa.map(m => {
            const p = m.plano ? planos.find(x => x.id === m.plano) : undefined;
            return m.quem === 'eu' ? (
              <View key={m.id} className="mb-3 max-w-[80%] self-end rounded-[22px] rounded-br-md bg-acao px-4 py-3">
                <Text className="text-base text-sobre-acao">{m.texto}</Text>
              </View>
            ) : (
              <View key={m.id} className="mb-4">
                {m.texto ? (
                  <View className="mb-3 max-w-[88%] self-start rounded-[22px] rounded-bl-md border border-linha bg-cartao px-4 py-3">
                    <Text className="text-base leading-6 text-texto">{m.texto}</Text>
                  </View>
                ) : null}
                {p ? (
                  <CartaoPlano
                    plano={p}
                    onAceitar={() => {
                      aceitar(p.id);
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
          {pensando ? <Text className="mb-4 text-base text-apagado">Pensando…</Text> : null}
          {erro ? <Aviso>{erro}</Aviso> : null}
        </ScrollView>

        <View className={`w-full max-w-2xl self-center pb-3 ${largo ? 'px-12 pb-8' : 'px-5'}`}>
          <View className="flex-row items-end gap-2.5 rounded-[26px] border border-linha bg-cartao py-1.5 pl-3 pr-1.5">
            <View className="mb-2.5">
              <Simbolo />
            </View>
            <TextInput
              ref={campo}
              autoFocus
              value={texto}
              onChangeText={setTexto}
              placeholder={sugestao ? `${sugestao}…` : 'Escreva para o Nivo'}
              placeholderTextColor={COR.apagado}
              accessibilityLabel="Mensagem para o Nivo"
              multiline
              onSubmitEditing={() => enviar()}
              blurOnSubmit
              className="max-h-32 min-h-toque flex-1 py-2.5 text-texto"
              style={{ fontSize: 17 }}
            />
            <Pressable
              onPress={() => enviar()}
              disabled={!texto.trim() || pensando}
              accessibilityRole="button"
              accessibilityLabel="Enviar"
              className={`h-11 w-11 items-center justify-center rounded-full ${texto.trim() && !pensando ? 'bg-lima' : 'bg-sup2'}`}
            >
              <ArrowUp size={20} color={texto.trim() && !pensando ? '#15140F' : COR.apagado} strokeWidth={2.2} />
            </Pressable>
          </View>
          {!usuario ? <Text className="mt-2 text-center text-sm text-apagado">Sem conta, a IA responde com planos de exemplo.</Text> : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
