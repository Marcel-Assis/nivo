/* Conversa: abre pelo campo da IA no alto das abas. A pessoa conta o que quer mudar, a IA tira dúvidas e propõe um plano num cartão;
   "Começar este plano" cria os hábitos, as tarefas e a rotina de uma vez (Hoje passa a mostrar). ?texto= já deixa a frase no campo. */
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ArrowUp } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CartaoPlano } from '../components/CartaoPlano';
import { Aviso, Ficha, useLargo } from '../components/ui';
import { useConta } from '../dados/conta';
import { novoId } from '../dados/datas';
import { SUGESTOES } from '../dados/exemplo';
import { perguntar } from '../dados/ia';
import { useLoja } from '../dados/loja';
import { COR } from '../tema/cores';

export default function Conversa() {
  const largo = useLargo();
  const { usuario } = useConta();
  const { conversa, planos, falar, proposta, aceitar } = useLoja();
  const { texto: inicial } = useLocalSearchParams<{ texto?: string }>();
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
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            accessibilityRole="link"
            className="-ml-2 mb-2 min-h-toque flex-row items-center gap-2 self-start rounded-full px-2"
          >
            <ArrowLeft size={18} color={COR.apagado} />
            <Text className="text-base text-apagado">Voltar</Text>
          </Pressable>
          {vazia ? (
            <View className="mb-6 mt-6">
              <Text className="text-4xl font-light tracking-tight text-texto">O que você quer mudar?</Text>
              <Text className="mt-2 text-base text-apagado">
                Conte em uma frase. Eu tiro as dúvidas, monto o plano com hábitos, tarefas e a rotina do dia, e ajusto com você.
              </Text>
              <View className="mt-6 flex-row flex-wrap gap-2">
                {SUGESTOES.map(s => (
                  <Ficha key={s} onPress={() => enviar(s)}>
                    {s}
                  </Ficha>
                ))}
              </View>
            </View>
          ) : null}

          {conversa.map(m => {
            const p = m.plano ? planos.find(x => x.id === m.plano) : undefined;
            return m.quem === 'eu' ? (
              <View key={m.id} className="mb-3 max-w-[85%] self-end rounded-2xl rounded-br-md bg-borda px-4 py-3">
                <Text className="text-base text-texto">{m.texto}</Text>
              </View>
            ) : (
              <View key={m.id} className="mb-4">
                {m.texto ? <Text className="mb-3 text-base leading-6 text-texto">{m.texto}</Text> : null}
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
          <View className="flex-row items-end gap-2 rounded-3xl border border-borda bg-cartao py-1.5 pl-4 pr-1.5">
            <TextInput
              ref={campo}
              autoFocus
              value={texto}
              onChangeText={setTexto}
              placeholder="Escreva para o Nivo…"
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
              className={`h-11 w-11 items-center justify-center rounded-full ${texto.trim() && !pensando ? 'bg-nivel' : 'bg-borda'}`}
            >
              <ArrowUp size={20} color={texto.trim() && !pensando ? COR['sobre-nivel'] : COR.apagado} />
            </Pressable>
          </View>
          {!usuario ? <Text className="mt-2 text-center text-sm text-apagado">Sem conta, a IA responde com planos de exemplo.</Text> : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
