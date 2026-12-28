/* Frente 02 · o que cada tipo de hábito guarda além do número do dia (o peso para a água, o tempo da corrida, o livro da leitura):
   no aparelho (AsyncStorage, chave nivo-habitos-v1), por hábito e por dia. Subir para o banco vem junto com a rotina (lote D). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import { mudou, registrarFonte } from './fonte02';
import { aoTrocarConta } from '../../conta/dono';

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
/* outra conta entrou neste aparelho: começa do vazio (src/conta/dono.ts) */
aoTrocarConta(() => {
  estado = {};
  leitura = null;
  lido = false;
  carregado = false;
  ouvintes.forEach(f => f());
});
function trocar(novo: Extras) {
  estado = novo;
  ouvintes.forEach(f => f());
  AsyncStorage.setItem(CHAVE, JSON.stringify(estado)).catch(() => {});
}
/* sobe e desce pelo banco em dois documentos: a dieta (que cresce) e o resto dos hábitos.
   Registrar é uma função chamada pelo Sincronizar02: um import só pelo efeito some no build da web (tree shaking), e aí a fonte
   não existia até a pessoa abrir uma tela de hábitos (o que vinha do banco não entrava e o Sair avisava de mudança sem subir). */
export function registrarHabitos02() {
  registrarFonte('habitos', {
    pronta: ler,
    ler: () => Object.fromEntries(Object.entries(estado).filter(([k]) => k !== 'dieta')),
    aplicar: v => trocar({ ...(v as Extras), ...(estado.dieta ? { dieta: estado.dieta } : {}) }),
  });
  registrarFonte('dieta', { pronta: ler, ler: () => estado.dieta ?? {}, aplicar: v => trocar({ ...estado, dieta: v as Extras[string] }) });
}
registrarHabitos02();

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

/* fora de tela (a loja e o Trazer do Homya): lê e grava uma chave depois de ler o aparelho, para não gravar por cima do que ainda não leu */
export async function lerExtra(k: string) {
  await ler();
  return estado[k] ?? {};
}
export async function gravarExtra(k: string, campos: (antes: Record<string, string | number>) => Record<string, string | number>) {
  await ler();
  trocar({ ...estado, [k]: { ...estado[k], ...campos(estado[k] ?? {}) } });
  mudou('habitos');
}

/* ---------- desligar os dados de saúde (frente 09) ---------- */
/* o que é de saúde aqui: a dieta inteira, o ciclo e, em cada hábito, os pesos anotados e o peso dado para o alvo da água */
const CAMPOS_SAUDE = ['pesos', 'kg'];
export function contarSaude(e: Extras = estado) {
  const dieta = (() => { try { return (JSON.parse(String(e.dieta?.comidos ?? '[]')) as unknown[]).length; } catch { return 0; } })();
  const ciclo = (() => { try { return ((JSON.parse(String(e.ciclo?.dados ?? '{}')) as { inicios?: unknown[] }).inicios ?? []).length; } catch { return 0; } })();
  const pesos = Object.entries(e).filter(([k, v]) => k !== 'dieta' && k !== 'ciclo' && CAMPOS_SAUDE.some(c => c in v)).length;
  return { dieta, metaDieta: !!e.dieta && Object.keys(e.dieta).length > 0, ciclo, pesos };
}
export function semSaude(e: Extras): Extras {
  const novo: Extras = {};
  for (const [k, v] of Object.entries(e)) {
    if (k === 'dieta' || k === 'ciclo') continue;
    novo[k] = Object.fromEntries(Object.entries(v).filter(([c]) => !CAMPOS_SAUDE.includes(c)));
  }
  return novo;
}
/* apaga no aparelho e marca os dois documentos para subir: o banco fica com a versão sem saúde (a mais nova ganha nos outros aparelhos) */
export async function apagarSaudeDosHabitos() {
  await ler();
  trocar({ ...semSaude(estado), dieta: {} });
  mudou('habitos');
  mudou('dieta');
}
export async function lerContagemSaude() {
  await ler();
  return contarSaude();
}
