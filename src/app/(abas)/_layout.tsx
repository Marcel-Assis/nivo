/* No celular, o menu de baixo; no desktop ele some e o menu lateral (na raiz) faz o papel dele. */
import { Tabs } from 'expo-router';
import { ITENS } from '../../components/Menu';
import { useLargo } from '../../components/ui';
import { COR } from '../../tema/cores';

export default function Abas() {
  const largo = useLargo();
  return (
    <Tabs
      tabBar={largo ? () => null : undefined}
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: COR.cartao, borderTopColor: COR.borda },
        tabBarActiveTintColor: COR['nivel-forte'],
        tabBarInactiveTintColor: COR.apagado,
        sceneStyle: { backgroundColor: COR.fundo },
      }}
    >
      {ITENS.map(({ rota, titulo, Icone }) => (
        <Tabs.Screen key={rota} name={rota} options={{ title: titulo, tabBarIcon: ({ color }) => <Icone color={color} size={22} /> }} />
      ))}
    </Tabs>
  );
}
