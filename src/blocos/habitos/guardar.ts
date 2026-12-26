/* Frente 02 · o que cada tipo de hábito guarda além do número do dia (o peso para a água, o tempo da corrida, o livro da leitura):
   no aparelho (AsyncStorage, chave nivo-habitos-v1), por hábito e por dia. Subir para o banco vem junto com a rotina (lote D). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import { mudou, registrarFonte } from './fonte02';

const CHAVE = 'nivo-habitos-v1';
export type Extras = Record<string, Record<string, string | number>>; // chave (hábito ou hábito+dia) → campos

let estado: Extras = {};
let lido = false;
let carregado = false;
const ouvintes = new Set<() => void>();

let leitura: Promise<void> | null = null;
function ler() {
  if (leitura) return leitura;
  lido = true;
  leitura = AsyncStorage.getItem(CHAVE)
    .then(t => { if (t) estado = JSON.parse(t); })
    .catch(() => {})
    .then(() => { carregado = true; ouvintes.forEach(f => f()); });
  return leitura;
}
function trocar(novo: Extras) {
  estado = novo;
  ouvintes.forEach(f => f());
  AsyncStorage.setItem(CHAVE, JSON.stringify(estado)).catch(() => {});
}
/* sobe e desce pelo banco em dois documentos: a dieta (que cresce) e o resto dos hábitos */
registrarFonte('habitos', {
  pronta: ler,
  ler: () => Object.fromEntries(Object.entries(estado).filter(([k]) => k !== 'dieta')),
  aplicar: v => trocar({ ...(v as Extras), ...(estado.dieta ? { dieta: estado.dieta } : {}) }),
});
registrarFonte('dieta', { pronta: ler, ler: () => estado.dieta ?? {}, aplicar: v => trocar({ ...estado, dieta: v as Extras[string] }) });

export function useExtras() {
  useEffect(() => { ler(); }, []);
  const e = useSyncExternalStore(f => (ouvintes.add(f), () => ouvintes.delete(f)), () => estado, () => estado);
  return {
    pronto: carregado && !!e,
    de: (k: string) => e[k] ?? {},
    gravar: (k: string, campos: Record<string, string | number>) => {
      trocar({ ...estado, [k]: { ...estado[k], ...campos } });
      mudou(k === 'dieta' ? 'dieta' : 'habitos');
    },
  };
}
