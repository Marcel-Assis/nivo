/* A fila de gravações (frente 01): o que mudou no aparelho e ainda não subiu para o banco. A tela muda na hora e a fila sobe depois,
   mesmo sem internet. A fila fica guardada no aparelho (sobrevive a fechar o app) e tenta de novo com espera crescente (2 s, 4 s… até 1 min),
   quando a internet volta e quando o app volta para a frente.
   Cada item é só a chave (tabela + id): ao subir, vale o que está no aparelho naquela hora (existe = grava, sumiu = apaga). */
import AsyncStorage from '@react-native-async-storage/async-storage';

export const TABELAS = ['areas', 'planos', 'feitos', 'registros'] as const;
export type Tabela = (typeof TABELAS)[number];
export type Fila = Record<Tabela, Set<string>>;

const CHAVE = 'nivo-fila-v1';

export const filaVazia = (): Fila => ({ areas: new Set(), planos: new Set(), feitos: new Set(), registros: new Set() });
export const tamanho = (f: Fila) => TABELAS.reduce((s, t) => s + f[t].size, 0);

export async function lerFila(): Promise<Fila> {
  const f = filaVazia();
  try {
    const t = await AsyncStorage.getItem(CHAVE);
    const o = t ? (JSON.parse(t) as Partial<Record<Tabela, string[]>>) : {};
    for (const k of TABELAS) (o[k] ?? []).forEach(id => f[k].add(id));
  } catch {
    /* fila ilegível: começa vazia (o que está no aparelho continua lá e sobe na próxima mudança) */
  }
  return f;
}

export function guardarFila(f: Fila) {
  const o = Object.fromEntries(TABELAS.map(k => [k, [...f[k]]]));
  return AsyncStorage.setItem(CHAVE, JSON.stringify(o)).catch(() => {});
}

/* erro que não adianta repetir: a tabela não existe no banco (42P01 no Postgres, PGRST205 no PostgREST) ou o dado é recusado
   pela regra do banco (23xxx, 22xxx). O item sai da fila; o dado continua no aparelho. Sem internet ou servidor fora, repete. */
export const naoRepete = (codigo?: string) => !!codigo && (/^(42P01|PGRST205)$/.test(codigo) || /^2[23]/.test(codigo));

/* a espera antes da próxima tentativa: 2 s, 4 s, 8 s… até 1 min */
export const espera = (tentativa: number) => Math.min(60_000, 2000 * 2 ** Math.max(0, tentativa - 1));

/* Leitura por partes: depois da primeira leitura completa da conta, só pede o que mudou desde a última vez (com uma folga de 1 dia,
   porque a hora gravada vem do relógio de cada aparelho). Guarda a marca por pessoa e por tabela. */
const CHAVE_LIDO = 'nivo-lido-v1';
export type Lido = { usuario: string; desde: Partial<Record<Tabela, string>> };
export const FOLGA = 24 * 60 * 60 * 1000;

export async function lerMarca(usuario: string): Promise<Lido> {
  try {
    const t = await AsyncStorage.getItem(CHAVE_LIDO);
    const o = t ? (JSON.parse(t) as Lido) : null;
    if (o?.usuario === usuario) return o;
  } catch {
    /* sem marca: lê tudo */
  }
  return { usuario, desde: {} };
}
export const guardarMarca = (l: Lido) => AsyncStorage.setItem(CHAVE_LIDO, JSON.stringify(l)).catch(() => {});
/* a marca nova: a maior hora que veio do banco nesta leitura (ou a anterior, se nada veio) */
export const maiorHora = (horas: string[], antes?: string) => horas.reduce((m, h) => (!m || h > m ? h : m), antes);
/* a partir de quando pedir: a marca menos a folga (ISO) */
export const aPartir = (marca?: string) => (marca ? new Date(Date.parse(marca) - FOLGA).toISOString() : undefined);
