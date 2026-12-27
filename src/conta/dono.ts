/* De quem são os dados guardados neste aparelho (login obrigatório, 27/12/2026).
   - Primeira vez que alguém entra (ou quem usava antes do login obrigatório): o aparelho passa a ser dessa conta e o que estava nele sobe.
   - A mesma pessoa sai e entra de novo: nada muda (o que ainda não tinha subido continua na fila).
   - Outra conta entra neste aparelho: o que era da conta anterior sai do aparelho antes (continua na conta dela, no banco), para não
     subir para a conta errada. As lojas que guardam na memória se registram em aoTrocarConta para começar do zero. */
import AsyncStorage from '@react-native-async-storage/async-storage';

const CHAVE = 'nivo-dono-v1';
/* o que é do aparelho, não da pessoa: fica */
const FICA = new Set([CHAVE, 'nivo-aparencia-v1', 'nivo-instalar-escondido-ate', 'nivo-funil-v1', 'nivo-avisos-v1']);

const limpezas = new Set<() => void>();
/* a loja que guarda o estado fora do React registra aqui como voltar ao vazio */
export const aoTrocarConta = (f: () => void) => {
  limpezas.add(f);
};

export type Preparo = 'mesma' | 'adotou' | 'trocou';

export async function prepararAparelho(usuario: string): Promise<Preparo> {
  const dono = await AsyncStorage.getItem(CHAVE).catch(() => null);
  if (dono === usuario) return 'mesma';
  if (!dono) {
    await AsyncStorage.setItem(CHAVE, usuario).catch(() => {});
    return 'adotou';
  }
  const chaves = (await AsyncStorage.getAllKeys().catch(() => [] as readonly string[])).filter(k => k.startsWith('nivo-') && !FICA.has(k));
  if (chaves.length) await AsyncStorage.multiRemove(chaves).catch(() => {});
  limpezas.forEach(f => f());
  await AsyncStorage.setItem(CHAVE, usuario).catch(() => {});
  return 'trocou';
}

/* Há mudanças feitas sem internet que ainda não subiram para a conta? (as filas de cada loja, guardadas no aparelho)
   Sair não perde nada para a mesma conta, mas se outra conta entrar depois, prepararAparelho apaga o aparelho: por isso Sair avisa antes. */
const FILAS = ['nivo-fila-v1', 'nivo-f03-fila-v1', 'nivo-f04-fila-v1'];
export async function temMudancaSemSubir(): Promise<boolean> {
  try {
    const pares = await AsyncStorage.multiGet([...FILAS, 'nivo-f02-meta-v1', 'nivo-aceite-saude-v2']);
    const v = Object.fromEntries(pares) as Record<string, string | null>;
    const cheia = (t: string | null) => {
      if (!t) return false;
      const o = JSON.parse(t) as unknown;
      return Array.isArray(o) ? o.length > 0 : Object.values(o as Record<string, unknown[]>).some(l => Array.isArray(l) && l.length > 0);
    };
    if (FILAS.some(k => cheia(v[k]))) return true;
    if (v['nivo-f02-meta-v1'] && (JSON.parse(v['nivo-f02-meta-v1']) as { sujo?: unknown[] }).sujo?.length) return true;
    return !!v['nivo-aceite-saude-v2'] && !!(JSON.parse(v['nivo-aceite-saude-v2']) as { pendente?: boolean }).pendente;
  } catch {
    return false;
  }
}
