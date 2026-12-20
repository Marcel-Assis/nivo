import { COR } from '../tema/cores';
/* "Instale o Nivo": só no navegador e só quando ainda não abriu instalado. No Android/desktop abre o Instalar do Chrome
   num toque; no iPhone mostra os passos do Safari. O X esconde por 30 dias neste aparelho. */
import { X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { ehIphone, instalado, useInstalar } from '../lib/pwa';
import { Botao } from './ui';

const CHAVE = 'nivo-instalar-escondido-ate';

export function Instalar() {
  const { podePedir, pedir } = useInstalar();
  const [mostrar, setMostrar] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || instalado()) return;
    const ate = Number(localStorage.getItem(CHAVE) ?? 0);
    setMostrar(Date.now() > ate);
  }, []);

  if (!mostrar || (!podePedir && !ehIphone())) return null;

  const esconder = () => {
    localStorage.setItem(CHAVE, String(Date.now() + 30 * 24 * 60 * 60 * 1000));
    setMostrar(false);
  };

  return (
    <View className="mb-4 rounded-2xl border border-nivel-forte bg-nivel-suave p-4">
      <View className="flex-row items-start justify-between">
        <Text className="flex-1 text-lg font-semibold text-texto">Instale o Nivo</Text>
        <Pressable onPress={esconder} className="-mr-2 -mt-2 min-h-toque min-w-toque items-center justify-center" accessibilityLabel="Agora não">
          <X size={20} color={COR.apagado} />
        </Pressable>
      </View>
      {ehIphone() ? (
        <Text className="mt-1 text-base text-apagado">
          No Safari, toque em Compartilhar (o quadrado com a seta) e depois em "Adicionar à Tela de Início".
        </Text>
      ) : (
        <>
          <Text className="mb-3 mt-1 text-base text-apagado">Abra direto da tela inicial, como um app, mesmo com internet fraca.</Text>
          <Botao onPress={pedir}>Instalar</Botao>
        </>
      )}
    </View>
  );
}
