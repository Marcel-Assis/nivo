import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from './regras.ts';

test('horários, prazo, tomar e parar', () => {
  let r = R.novo('Amoxicilina', ['20:00', '08:00', '8:00', '08:00'], '2026-12-26', { dose: '1 comprimido', ate: R.ateDepoisDe('2026-12-26', 7) });
  assert.deepEqual(r.horarios, ['08:00', '20:00']);
  assert.equal(r.ate, '2027-01-01');
  assert.ok(R.ativoEm(r, '2027-01-01'));
  assert.ok(!R.ativoEm(r, '2027-01-02'));
  r = R.tomar(r, '2026-12-26', '08:00');
  assert.deepEqual(R.noHoje([r], '2026-12-26').map(i => [i.detalhe, i.feito]), [['8h · 1 comprimido', true], ['20h · 1 comprimido', false]]);
  assert.deepEqual(R.tomar(r, '2026-12-26', '08:00').tomadas, {});
  assert.equal(R.textoPrazo(r, '2026-12-26'), 'Até 1 jan');
  r = R.parar(r, '2026-12-27');
  assert.equal(R.noHoje([r], '2026-12-27').length, 0);
  assert.equal(R.noHoje([r], '2026-12-26').length, 2);
  assert.equal(R.textoPrazo(R.retomar(r), '2027-01-01'), 'Último dia hoje');
  const sem = R.novo('Vitamina', ['09:00'], '2026-12-01', { dias: [1, 3, 5] });
  assert.equal(R.doses(sem, '2026-12-26').length, 0); // sábado
});
