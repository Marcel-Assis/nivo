import '../global.css';
import '../lib/pwa';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProgressoProvider } from '../dados/progresso';

export default function Raiz() {
  return (
    <SafeAreaProvider>
      <ProgressoProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: '#0B0D10' },
            headerTintColor: '#F2F4F7',
            headerShadowVisible: false,
            contentStyle: { backgroundColor: '#0B0D10' },
            headerBackTitle: 'Voltar',
          }}
        >
          <Stack.Screen name="(abas)" options={{ headerShown: false, title: 'Nivo' }} />
          <Stack.Screen name="vaga/[id]" options={{ title: 'Vaga' }} />
          <Stack.Screen name="prova/[competencia]" options={{ title: 'Prova' }} />
        </Stack>
      </ProgressoProvider>
    </SafeAreaProvider>
  );
}
