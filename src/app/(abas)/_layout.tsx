/* No celular, o menu de baixo; no desktop ele some e o menu lateral (na raiz) faz o papel dele.
   O campo do Nivo (CampoIA) fica embaixo em todas as abas, logo acima do menu, perto do polegar (Cromo, Marcel 22/12/2026). */
import { BottomTabBar, Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { ITENS } from '../../components/Menu';
import { CampoIA, useLargo } from '../../components/ui';
import { COR } from '../../tema/cores';

export default function Abas() {
  const largo = useLargo();
  return (
    <Tabs
      tabBar={props => (
        <View className="bg-fundo">
          <View className={`w-full self-center px-4 pb-2 pt-2 ${largo ? 'max-w-2xl pb-6' : ''}`}>
            <CampoIA />
          </View>
          {largo ? null : <BottomTabBar {...props} />}
        </View>
      )}
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: COR.fundo, borderTopWidth: 0, elevation: 0, height: 76, paddingTop: 8, paddingBottom: 14 },
        tabBarActiveTintColor: COR.texto,
        tabBarInactiveTintColor: COR.apagado,
        tabBarLabelStyle: { fontSize: 12, lineHeight: 16 },
        sceneStyle: { backgroundColor: COR.fundo },
      }}
    >
      {ITENS.map(({ rota, titulo, Icone }) => (
        <Tabs.Screen key={rota} name={rota} options={{ title: titulo, tabBarIcon: ({ color }) => <Icone color={color} size={21} strokeWidth={1.6} /> }} />
      ))}
    </Tabs>
  );
}
