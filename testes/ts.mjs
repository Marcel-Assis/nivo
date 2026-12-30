// Deixa o node --test importar os .ts do app sem a extensão no import (como o Metro faz):
// node --import ./testes/ts.mjs --test src/dados/roda.test.mjs
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(esp, ctx, prox) {
  try { return await prox(esp, ctx); }
  catch (e) {
    if (e.code !== 'ERR_MODULE_NOT_FOUND' || !esp.startsWith('.')) throw e;
    for (const fim of ['.ts', '.tsx', '/index.ts']) { try { return await prox(esp + fim, ctx); } catch {} }
    throw e;
  }
}`));
