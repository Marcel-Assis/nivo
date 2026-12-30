import '../global.css';
import '../lib/pwa';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Platform, View } from 'react-native';
import { Abertura } from '../components/Abertura';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LinhaVersaoNova, TelaAtualize } from '../components/Atualize';
import { Menu } from '../components/Menu';
import { useLargo } from '../components/ui';
import { ContaProvider, useConta } from '../dados/conta';
import { configurado } from '../dados/supabase';
import { Portao } from '../conta/Portao';
import { VoltarATrazer } from '../importar/querTrazer';
import { LojaProvider, useLoja } from '../dados/loja';
import { Loja03Provider } from '../blocos/tarefas/loja03';
import { JuntarProjetos } from '../blocos/projetos/JuntarProjetos';
import { Loja04Provider } from '../blocos/dinheiro/loja04';
import { ObjetivosViramPlanos } from '../blocos/dinheiro/ViramPlanos';
import { Sincronizar02 } from '../blocos/habitos/Sincronizar02';
import { Avisos02 } from '../blocos/avisos/Avisos02';
import { Avisos03 } from '../blocos/tarefas/Avisos03';
import { AtualizarWidget } from '../widget/AtualizarWidget';
import { HomyaProvider } from '../hojeJunto/HojeJunto';
import { evento } from '../lib/funil';
import { useVersao } from '../lib/versao';
import { useEffect, useState } from 'react';
import { COR } from '../tema/cores';
import { AparenciaProvider, BarraDoCelular } from '../tema/aparencia';

/* a abertura do celular fica até a primeira tela desenhar a Abertura, que é igual a ela (src/components/Abertura.tsx) */
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Raiz() {
  const largo = useLargo();
  const versao = useVersao();
  useEffect(() => {
    evento('abriu');
  }, []);
  /* a primeira tela já desenhou: some a abertura do celular e a da web (#abertura em public/index.html) */
  const desenhou = () => {
    SplashScreen.hideAsync().catch(() => {});
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.getElementById('abertura')?.remove();
  };
  if (versao === 'obrigatoria')
    return (
      <SafeAreaProvider>
        <View className="flex-1" onLayout={desenhou}>
          <TelaAtualize />
        </View>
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
        <AtualizarWidget />
        <ObjetivosViramPlanos />
        <JuntarProjetos />
        {versao === 'nova' ? <LinhaVersaoNova /> : null}
        <Corpo largo={largo} desenhou={desenhou} />
      </Loja04Provider>
      </HomyaProvider>
      </Loja03Provider>
      </LojaProvider>
      </AparenciaProvider>
      </ContaProvider>
    </SafeAreaProvider>
  );
}

/* as telas, o menu lateral (só com a pessoa dentro da conta) e a porta por cima de tudo (src/conta/Portao.tsx) */
function Corpo({ largo, desenhou }: { largo: boolean; desenhou: () => void }) {
  const { usuario } = useConta();
  return (
    <View className="flex-1 flex-row bg-fundo" onLayout={desenhou}>
      {largo && (usuario || !configurado) ? <Menu /> : null}
      <View className="flex-1">
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'var(--cor-fundo)' } }} />
      </View>
      <Portao />
      <Esperar />
      <VoltarATrazer />
    </View>
  );
}

/* A tela de carregamento (Marcel, 28/12/2026): por cima de tudo enquanto a conta abre e enquanto os dados do aparelho são lidos.
   No aparelho novo (nada guardado nele), espera também chegar o que já está na conta, para o Hoje não abrir vazio e logo encher.
   Nunca prende a pessoa: depois de 8 s abre do jeito que estiver (sem internet, a leitura desiste sozinha antes disso). */
const ESPERA_MAX = 8000;
function Esperar() {
  const { usuario, carregando } = useConta();
  const { pronto, lida, planos, areas } = useLoja();
  const [cansou, setCansou] = useState(false);
  /* conta a espera de novo quando a pessoa entra (vindo de /entrar, os dados dela começam a chegar agora) */
  useEffect(() => {
    setCansou(false);
    const t = setTimeout(() => setCansou(true), ESPERA_MAX);
    return () => clearTimeout(t);
  }, [usuario]);
  if (!configurado || cansou) return null;
  const novoAparelho = !planos.length && !areas.length;
  const esperando = carregando || (!!usuario && (!pronto || (novoAparelho && !lida)));
  return esperando ? <Abertura /> : null;
}
