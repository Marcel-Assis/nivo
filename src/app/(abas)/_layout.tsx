/* As 3 abas: Áreas · Hoje · Você (Caderno, Gus 24/12/2026). No celular, o menu de baixo são três palavras sobre o fundo, sem barra
   nem ícone; a aberta em negrito com o marca-texto. No computador ele some e o menu lateral (na raiz) faz o papel dele.
   A primeira tela é o Hoje (a do meio). */
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ITENS, MenuVidro, PalavraMenu } from '../../components/Menu';
import { useLargo } from '../../components/ui';
import { useCores, useSeda } from '../../tema/useCores';

export const unstable_settings = { initialRouteName: 'index' };

export default function Abas() {
  const largo = useLargo();
  const cor = useCores();
  const seda = useSeda(); // frente 06: no Seda, o menu de vidro flutuante
  const baixo = useSafeAreaInsets().bottom;
  return (
    <Tabs
      tabBar={({ state }) =>
        largo ? null : seda ? (
          <MenuVidro ativo={state.routes[state.index]?.name ?? 'index'} baixo={baixo} />
        ) : (
          <View className="flex-row items-center justify-around bg-fundo px-6 pt-2" style={{ paddingBottom: Math.max(14, baixo) }} accessibilityRole="tablist">
            {ITENS.map(({ rota, href, titulo }) => {
              const sel = state.routes[state.index]?.name === rota;
              return (
                <Pressable
                  key={rota}
                  onPress={() => !sel && router.navigate(href)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: sel }}
                  className="min-h-[48px] min-w-[72px] items-center justify-center"
                >
                  <PalavraMenu titulo={titulo} sel={sel} />
                </Pressable>
              );
            })}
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
