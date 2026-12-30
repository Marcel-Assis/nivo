/* "Agora não" no convite das perguntas da área (Roda da Vida, parte 5): guarda neste aparelho o dia em que a pessoa adiou cada
   área, e o convite volta depois de 30 dias. Não sobe para a conta: é só um lembrete de tela. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { entre, hoje } from '../dados/datas';
import { NOTA_DIAS } from '../dados/roda';

const CHAVE = 'nivo-perguntas-depois-v1';
let estado: Record<string, string> | null = null;
const ouvintes = new Set<(e: Record<string, string>) => void>();

export function useDepois() {
  const [e, setE] = useState<Record<string, string>>(estado ?? {});
  useEffect(() => {
    ouvintes.add(setE);
    if (!estado)
      AsyncStorage.getItem(CHAVE)
        .then(t => {
          estado = t ? JSON.parse(t) : {};
          ouvintes.forEach(f => f(estado!));
        })
        .catch(() => {});
    return () => void ouvintes.delete(setE);
  }, []);
  return {
    adiou: (area: string) => !!e[area] && entre(e[area], hoje()) < NOTA_DIAS,
    adiar: (area: string) => {
      estado = { ...(estado ?? e), [area]: hoje() };
      AsyncStorage.setItem(CHAVE, JSON.stringify(estado)).catch(() => {});
      ouvintes.forEach(f => f(estado!));
    },
  };
}
