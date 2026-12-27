/* "Antes de conversar com o Nivo" (frente 05; Apple 5.1.2 e Google Play pedem o aviso antes de mandar dados a uma IA de outra empresa):
   na primeira conversa com conta, a pessoa lê para onde vai a mensagem e concorda. Fica guardado neste aparelho; a versão sobe
   quando o texto mudar de um jeito que peça um novo sim. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const CHAVE = 'nivo-ia-aceite-v1';

/* null = ainda lendo; false = falta o sim; true = já concordou */
export function useAceite() {
  const [aceito, setAceito] = useState<boolean | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(CHAVE)
      .then(v => setAceito(!!v))
      .catch(() => setAceito(false));
  }, []);
  const aceitar = () => {
    setAceito(true);
    AsyncStorage.setItem(CHAVE, String(Date.now())).catch(() => {});
  };
  return { aceito, aceitar };
}
