/* Frente 07 · onde fica a lista do que veio do Homya e foi apagado (as regras em tirados.ts, sem tela e sem aparelho) */
import { gravarExtra, lerExtra } from '../blocos/habitos/guardar';
import { CHAVE_TIRADOS, doHomya, juntarLista, lerLista } from './tirados';

/* lembrar os ids apagados e esquecer os que voltaram pelo Desfazer; o que não veio do Homya nem passa por aqui */
export function marcarTirados(lembrar: string[], esquecer: string[] = []) {
  if (!lembrar.some(doHomya) && !esquecer.some(doHomya)) return;
  (async () => {
    const antes = lerLista(await lerExtra(CHAVE_TIRADOS));
    const novo = juntarLista(antes, lembrar, esquecer);
    if (novo.join() === antes.join()) return; // nada mudou: não sobe de novo
    await gravarExtra(CHAVE_TIRADOS, () => ({ ids: JSON.stringify(novo) }));
  })().catch(() => {});
}
export async function lerTirados() {
  return new Set(lerLista(await lerExtra(CHAVE_TIRADOS)));
}
