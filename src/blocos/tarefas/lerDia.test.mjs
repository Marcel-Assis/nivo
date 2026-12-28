import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerDia } from './campos.ts';

test('lerDia: sem o ano, o próximo; no passado (o começo de um contador), o último que já passou', () => {
  assert.equal(lerDia('10/03', '2026-12-28'), '2027-03-10');
  assert.equal(lerDia('10/03', '2026-12-28', true), '2026-03-10');
  assert.equal(lerDia('28/12', '2026-12-28', true), '2026-12-28');
  assert.equal(lerDia('30/12', '2026-12-28', true), '2025-12-30');
  assert.equal(lerDia('10/03/2020', '2026-12-28', true), '2020-03-10');
});
