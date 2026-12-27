/* Criar por frase: o app mostra a prévia só dos tipos de TIPOS_CRIAR (src/dados/tipos.ts). A lista tem de ser a mesma da função
   nivo-ia (acoes.ts): em 27/12/2026 o servidor criava 14 tipos e o app mostrava 3, e compromisso, lista, hábito… sumiam sem aviso. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIPOS_CRIAR } from './tipos.ts';

const lista = (arquivo) => {
  const m = readFileSync(new URL(arquivo, import.meta.url), 'utf8').match(/const TIPOS_CRIAR = \[([^\]]+)\]/);
  assert.ok(m, `TIPOS_CRIAR em ${arquivo}`);
  return [...m[1].matchAll(/'([a-z_]+)'/g)].map(x => x[1]);
};

test('criar por frase: o app aceita todos os tipos que a nivo-ia cria', () => {
  assert.deepEqual([...TIPOS_CRIAR].sort(), lista('../../supabase/functions/nivo-ia/acoes.ts').sort());
});
