import '../global.css';
import '../lib/pwa';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Menu } from '../components/Menu';
import { useLargo } from '../components/ui';
import { ProgressoProvider } from '../dados/progresso';
import { COR } from '../tema/cores';

export default function Raiz() {
  const largo = useLargo();
  return (
    <SafeAreaProvider>
      <ProgressoProvider>
        <StatusBar style="dark" />
        <View className="flex-1 flex-row bg-fundo">
          {largo ? <Menu /> : null}
          <View className="flex-1">
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COR.fundo } }} />
          </View>
        </View>
      </ProgressoProvider>
    </SafeAreaProvider>
  );
}
