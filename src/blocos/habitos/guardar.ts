/* Frente 02 · o que cada tipo de hábito guarda além do número do dia (o peso para a água, o tempo da corrida, o livro da leitura):
   no aparelho (AsyncStorage, chave nivo-habitos-v1), por hábito e por dia. Subir para o banco vem junto com a rotina (lote D). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

const CHAVE = 'nivo-habitos-v1';
export type Extras = Record<string, Record<string, string | number>>; // chave (hábito ou hábito+dia) → campos

let estado: Extras = {};
let lido = false;
let carregado = false;
const ouvintes = new Set<() => void>();

async function ler() {
  if (lido) return;
  lido = true;
  try { const t = await AsyncStorage.getItem(CHAVE); if (t) estado = JSON.parse(t); } catch {}
  carregado = true;
  ouvintes.forEach(f => f());
}

export function useExtras() {
  useEffect(() => { ler(); }, []);
  const e = useSyncExternalStore(f => (ouvintes.add(f), () => ouvintes.delete(f)), () => estado, () => estado);
  return {
    pronto: carregado && !!e,
    de: (k: string) => e[k] ?? {},
    gravar: (k: string, campos: Record<string, string | number>) => {
      estado = { ...estado, [k]: { ...estado[k], ...campos } };
      ouvintes.forEach(f => f());
      AsyncStorage.setItem(CHAVE, JSON.stringify(estado)).catch(() => {});
    },
  };
}
