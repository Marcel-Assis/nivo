/* "Sair deste aparelho" (Você e Conta): sai na hora, a não ser que haja mudanças feitas sem internet que ainda não subiram.
   Aí avisa no lugar (sem janela) e deixa sair mesmo assim: para a mesma conta nada se perde, mas outra conta entrando apaga o aparelho. */
import { useState } from 'react';
import { View } from 'react-native';
import { Acao, Aviso } from '../components/ui';
import { useConta } from '../dados/conta';
import { temMudancaSemSubir } from './dono';

export function useSair() {
  const { sair } = useConta();
  const [aviso, setAviso] = useState(false);
  const tentar = async () => {
    if (!aviso && (await temMudancaSemSubir())) return setAviso(true);
    await sair();
  };
  return { tentar, aviso };
}

export function AvisoSair({ aviso, tentar }: { aviso: boolean; tentar: () => void }) {
  if (!aviso) return null;
  return (
    <View className="mb-2 mt-1">
      <Aviso>Algumas mudanças feitas sem internet ainda não subiram para a sua conta. Conecte à internet e espere um instante antes de sair. Se sair agora e outra conta entrar neste aparelho, elas se perdem.</Aviso>
      <Acao perigo onPress={tentar}>Sair mesmo assim</Acao>
    </View>
  );
}
