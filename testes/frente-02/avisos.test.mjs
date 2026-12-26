import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escolher, noSilencio, entre, PREFERENCIAS } from '../../src/blocos/avisos/regras.ts';

const p = { ...PREFERENCIAS, ligado: true, porDia: 2 };
test('silêncio passa da meia-noite', () => {
  assert.equal(noSilencio('23:30', p), true);
  assert.equal(noSilencio('06:59', p), true);
  assert.equal(noSilencio('07:00', p), false);
});
test('limite por dia, silêncio e origem desligada', () => {
  const r = escolher({
    habitos: [{ id: 'a', titulo: 'Água', hora: '09:00' }, { id: 'b', titulo: 'Ler', hora: '21:00', dias: [1] }, { id: 'c', titulo: 'Dormir', hora: '22:30' }],
    tarefas: [{ id: 'd', titulo: 'Pagar', hora: '10:00', data: '2026-12-28' }, { id: 'e', titulo: 'Ligar', hora: '12:00' }],
  }, p);
  assert.deepEqual(r.vale.map(a => a.id), ['a', 'd', 'e']); // Ler na segunda passaria de 2; Dormir cai no silêncio
  assert.equal(r.fora, 1);
  assert.deepEqual(escolher({ habitos: [{ id: 'a', titulo: 'Água', hora: '09:00' }] }, { ...p, origens: { habitos: false } }).vale, []);
  assert.deepEqual(escolher({ habitos: [{ id: 'a', titulo: 'Água', hora: '09:00' }] }, { ...p, ligado: false }).vale, []);
});
test('o que tocou entre duas horas', () => {
  const v = [{ id: 'a', titulo: 'Água', hora: '09:00' }, { id: 'b', titulo: 'Ler', hora: '09:00', dias: [2] }];
  const seg = (h, m) => new Date(2026, 11, 28, h, m); // segunda
  assert.deepEqual(entre(v, seg(8, 59), seg(9, 0)).map(a => a.id), ['a']);
  assert.deepEqual(entre(v, seg(9, 0), seg(9, 1)), []);
});
