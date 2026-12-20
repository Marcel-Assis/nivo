import { Tabs } from 'expo-router';
import { Briefcase, GraduationCap, House, User } from 'lucide-react-native';

export default function Abas() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: '#0B0D10', borderTopColor: '#262A31' },
        tabBarActiveTintColor: '#C6F432',
        tabBarInactiveTintColor: '#9AA3AF',
        sceneStyle: { backgroundColor: '#0B0D10' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: ({ color }) => <House color={color} size={22} /> }} />
      <Tabs.Screen name="vagas" options={{ title: 'Vagas', tabBarIcon: ({ color }) => <Briefcase color={color} size={22} /> }} />
      <Tabs.Screen name="aprender" options={{ title: 'Aprender', tabBarIcon: ({ color }) => <GraduationCap color={color} size={22} /> }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: ({ color }) => <User color={color} size={22} /> }} />
    </Tabs>
  );
}
