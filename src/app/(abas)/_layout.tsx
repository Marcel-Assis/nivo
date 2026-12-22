/* As 3 abas. No celular, o menu de baixo é uma pílula de tinta flutuando, com ícone e nome; a aba aberta fica em lima
   (proposta de visual v1, 22/12/2026). No computador ele some e o menu lateral (na raiz) faz o papel dele.
   O campo do assistente fica no alto de cada aba (CampoIA, em cada tela), com a sugestão daquela tela. */
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ITENS } from '../../components/Menu';
import { useLargo } from '../../components/ui';
import { useCores } from '../../tema/useCores';

export default function Abas() {
  const largo = useLargo();
  const cor = useCores();
  const baixo = useSafeAreaInsets().bottom;
  return (
    <Tabs
      tabBar={({ state }) =>
        largo ? null : (
          <View className="absolute left-5 right-5" style={{ bottom: Math.max(14, baixo) }} pointerEvents="box-none">
            <View className="h-[66px] flex-row items-center gap-1 rounded-full bg-acao p-1.5" accessibilityRole="tablist">
              {ITENS.map(({ rota, href, titulo, Icone }) => {
                const i = state.routes.findIndex(r => r.name === rota);
                const sel = state.index === i;
                return (
                  <Pressable
                    key={rota}
                    onPress={() => !sel && router.navigate(href)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: sel }}
                    className={`h-[54px] flex-1 flex-row items-center justify-center gap-2 rounded-full ${sel ? 'bg-lima' : ''}`}
                  >
                    <Icone size={20} strokeWidth={2} color={sel ? '#15140F' : cor['sobre-acao']} style={sel ? undefined : { opacity: 0.75 }} />
                    <Text className={`text-[15px] font-semibold ${sel ? 'text-sobre-lima' : 'text-sobre-acao'}`} style={sel ? undefined : { opacity: 0.75 }}>
                      {titulo}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )
      }
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: cor.fundo } }}
    >
      {ITENS.map(({ rota, titulo }) => (
        <Tabs.Screen key={rota} name={rota} options={{ title: titulo }} />
      ))}
    </Tabs>
  );
}
