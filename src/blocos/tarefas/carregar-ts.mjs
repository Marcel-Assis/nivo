/* Para rodar os testes da frente 03 só com o Node (sem biblioteca nova): os .ts do app importam sem a extensão
   ("../../dados/datas"), como o Metro e o tsc entendem; este gancho tenta o mesmo caminho com ".ts".
   Uso: node --experimental-strip-types --import ./src/blocos/tarefas/carregar-ts.mjs --test src/blocos/*\/*.test.mjs */
import { register } from 'node:module';

register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(esp, ctx, prox) {
  try { return await prox(esp, ctx); }
  catch (e) {
    if ((esp.startsWith('.') || esp.startsWith('/')) && !/\\.[cm]?[jt]sx?$/.test(esp)) return prox(esp + '.ts', ctx);
    throw e;
  }
}`));
