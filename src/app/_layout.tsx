import '../global.css';
import '../lib/pwa';
import { Stack } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LinhaVersaoNova, TelaAtualize } from '../components/Atualize';
import { Menu } from '../components/Menu';
import { useLargo } from '../components/ui';
import { ContaProvider } from '../dados/conta';
import { LojaProvider } from '../dados/loja';
import { Loja03Provider } from '../blocos/tarefas/loja03';
import { Loja04Provider } from '../blocos/dinheiro/loja04';
import { ObjetivosViramPlanos } from '../blocos/dinheiro/ViramPlanos';
import { Sincronizar02 } from '../blocos/habitos/Sincronizar02';
import { Avisos02 } from '../blocos/avisos/Avisos02';
import { Avisos03 } from '../blocos/tarefas/Avisos03';
import { HomyaProvider } from '../hojeJunto/HojeJunto';
import { evento } from '../lib/funil';
import { useVersao } from '../lib/versao';
import { useEffect } from 'react';
import { COR } from '../tema/cores';
import { AparenciaProvider, BarraDoCelular } from '../tema/aparencia';

export default function Raiz() {
  const largo = useLargo();
  const versao = useVersao();
  useEffect(() => {
    evento('abriu');
  }, []);
  if (versao === 'obrigatoria')
    return (
      <SafeAreaProvider>
        <TelaAtualize />
      </SafeAreaProvider>
    );
  return (
    <SafeAreaProvider>
      <ContaProvider>
      <AparenciaProvider>
      <LojaProvider>
      <Loja03Provider>
      <HomyaProvider>
      <Loja04Provider>
        <BarraDoCelular />
        <Sincronizar02 />
        <Avisos02 />
        <Avisos03 />
        <ObjetivosViramPlanos />
        {versao === 'nova' ? <LinhaVersaoNova /> : null}
        <View className="flex-1 flex-row bg-fundo">
          {largo ? <Menu /> : null}
          <View className="flex-1">
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'var(--cor-fundo)' } }} />
          </View>
        </View>
      </Loja04Provider>
      </HomyaProvider>
      </Loja03Provider>
      </LojaProvider>
      </AparenciaProvider>
      </ContaProvider>
    </SafeAreaProvider>
  );
}
