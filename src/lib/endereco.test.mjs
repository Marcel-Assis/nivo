import test from 'node:test';
import assert from 'node:assert/strict';
import { chaveDoNivo, raizDaWeb } from './endereco.ts';

test('a volta do login fica em /nivo no homya.app e sem caminho no endereço antigo', () => {
  assert.equal(raizDaWeb({ origin: 'https://homya.app', hostname: 'homya.app' }, '/nivo'), 'https://homya.app/nivo');
  assert.equal(raizDaWeb({ origin: 'https://nivo.marcel-hrzn.workers.dev', hostname: 'nivo.marcel-hrzn.workers.dev' }, '/nivo'), 'https://nivo.marcel-hrzn.workers.dev');
});
test('excluir a conta apaga só o que é do Nivo, nunca o que o Homya guarda no mesmo endereço', () => {
  const s = 'sb-nlmm-auth-token';
  for (const k of ['nivo-dados-v1', 'widgets-hoje', 'homya-tirados', s, `${s}-code-verifier`]) assert.ok(chaveDoNivo(k, s), k);
  for (const k of ['homya-aparencia', 'sb-btxh-auth-token', 'homya.versaoMinima']) assert.ok(!chaveDoNivo(k, s), k);
});
