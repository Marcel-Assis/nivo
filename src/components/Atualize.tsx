/* As duas formas do "Atualize o Nivo" (src/lib/versao.ts): a linha no alto quando há versão nova, e a tela inteira quando esta versão
   já não pode ser usada. No tema Caderno: texto, o símbolo e o botão cheio só na tela inteira (é o passo final). */
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { atualizar } from '../lib/versao';
import { Botao, Frase, Marca, Simbolo } from './ui';

export function LinhaVersaoNova() {
  if (Platform.OS !== 'web') return null;
  return (
    <SafeAreaView edges={['top']} className="bg-fundo">
      <Pressable
        onPress={atualizar}
        accessibilityRole="button"
        accessibilityLabel="Versão nova do Nivo. Atualizar"
        className="min-h-toque flex-row items-center justify-center gap-2 px-6 active:opacity-70"
      >
        <Text className="text-[15px] text-apagado">Versão nova do Nivo ·</Text>
        <Text className="text-[15px] font-bold text-texto">
          <Marca>Atualizar</Marca>
        </Text>
      </Pressable>
    </SafeAreaView>
  );
}

export function TelaAtualize() {
  return (
    <SafeAreaView className="flex-1 bg-fundo">
      <View className="w-full max-w-md flex-1 justify-center self-center px-[26px]">
        <Simbolo tamanho={56} />
        <Text className="mb-3 mt-8 font-titulo text-[40px] font-bold leading-[42px] tracking-tighter text-texto" accessibilityRole="header">
          Atualize o Nivo
        </Text>
        <Frase>Esta versão ficou para trás e não consegue mais guardar o que você faz.</Frase>
        <Text className="-mt-3 mb-8 text-[17px] leading-6 text-apagado">
          {Platform.OS === 'web' ? 'Seus objetivos e o que você já fez estão guardados. É só atualizar.' : 'Seus objetivos estão guardados. Atualize o Nivo na loja do celular.'}
        </Text>
        {Platform.OS === 'web' ? <Botao onPress={atualizar}>Atualizar agora</Botao> : null}
      </View>
    </SafeAreaView>
  );
}
