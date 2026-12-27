/* Frente 02 · as fontes que sobem para o banco: a rotina e a escala, o que cada hábito guarda e a dieta.
   Cada uma é um documento inteiro (tabela dados02, migração f02_dados), com a hora da última mudança: o mais recente ganha.
   As lojas (rotina/guardar.ts e habitos/guardar.ts) se registram aqui e avisam quando a pessoa muda algo (mudou);
   o que vem do banco entra por aplicar, sem marcar como mudado. A lista do que falta subir fica guardada no aparelho. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { aoTrocarConta } from '../../conta/dono';

export type Doc02 = 'rotina' | 'habitos' | 'dieta';
export const DOCS02: Doc02[] = ['rotina', 'habitos', 'dieta'];
type Fonte = { pronta: () => Promise<void>; ler: () => unknown; aplicar: (v: unknown) => void };

const CHAVE = 'nivo-f02-meta-v1';
const fontes: Partial<Record<Doc02, Fonte>> = {};
export type Meta02 = { quando: Partial<Record<Doc02, number>>; sujo: Doc02[] };
let meta: Meta02 = { quando: {}, sujo: [] };
let lida: Promise<void> | null = null;
const ouvintes = new Set<() => void>();

export const lerMeta = () => (lida ??= AsyncStorage.getItem(CHAVE).then(t => { if (t) meta = { quando: {}, sujo: [], ...JSON.parse(t) }; }).catch(() => {}));
const guardar = () => AsyncStorage.setItem(CHAVE, JSON.stringify(meta)).catch(() => {});
/* outra conta entrou neste aparelho: começa do vazio (src/conta/dono.ts) */
aoTrocarConta(() => {
  meta = { quando: {}, sujo: [] };
  lida = null;
});

export const registrarFonte = (d: Doc02, f: Fonte) => { fontes[d] = f; };
export const fonte = (d: Doc02) => fontes[d];
export const metaAtual = () => meta;
export const aoMudar = (f: () => void) => (ouvintes.add(f), () => { ouvintes.delete(f); });

/* a pessoa mudou algo: hora nova e entra na lista do que falta subir */
export function mudou(d: Doc02) {
  meta = { quando: { ...meta.quando, [d]: Date.now() }, sujo: meta.sujo.includes(d) ? meta.sujo : [...meta.sujo, d] };
  guardar();
  ouvintes.forEach(f => f());
}
/* subiu: sai da lista (se não mudou de novo enquanto subia) */
export function subiu(d: Doc02, quando: number) {
  if ((meta.quando[d] ?? 0) > quando) return;
  meta = { ...meta, sujo: meta.sujo.filter(x => x !== d) };
  guardar();
}
/* veio do banco e é mais novo: aplica na loja e guarda a hora */
export function veio(d: Doc02, v: unknown, quando: number) {
  fontes[d]?.aplicar(v);
  meta = { quando: { ...meta.quando, [d]: quando }, sujo: meta.sujo.filter(x => x !== d) };
  guardar();
}
/* sobe na próxima vez sem mudar a hora (o deste aparelho é mais novo que o do banco, ou o banco ainda não tem) */
export function marcarSujo(d: Doc02) {
  if (meta.sujo.includes(d)) return;
  meta = { quando: { ...meta.quando, [d]: meta.quando[d] ?? Date.now() }, sujo: [...meta.sujo, d] };
  guardar();
}
