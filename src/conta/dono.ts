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
