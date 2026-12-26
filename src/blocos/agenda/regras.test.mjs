import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as A from './regras.ts';

test('todo ano, 29/02 e próximos em ordem', () => {
  const niver = A.novo('Aniversário da Ana', '1996-03-12', { todoAno: true });
  assert.ok(A.ocorreEm(niver, '2027-03-12'));
  assert.equal(A.proximaVez(niver, '2026-12-26'), '2027-03-12');
  assert.equal(A.anos(niver, '2027-03-12'), 31);
  const bis = A.novo('Bissexto', '2024-02-29', { todoAno: true });
  assert.ok(A.ocorreEm(bis, '2027-02-28'));
  assert.ok(!A.ocorreEm(bis, '2028-02-28'));
  assert.equal(A.proximaVez(A.novo('Passou', '2026-12-01'), '2026-12-26'), null);
  const l = [A.novo('Tarde', '2026-12-27', { hora: '15:00' }), A.novo('Dia todo', '2026-12-27'), A.novo('Hoje', '2026-12-26', { hora: '10:00' })];
  assert.deepEqual(A.proximos(l, '2026-12-26').map(x => x.c.nome), ['Hoje', 'Dia todo', 'Tarde']);
});

test('detalhe, Hoje e aviso', () => {
  const c = A.novo('Plantão', '2026-12-26', { hora: '19:00', fim: '07:00', lugar: 'Hospital', aviso: 60 });
  assert.equal(A.detalhe(c), '19h às 7h (termina no dia seguinte) · Hospital');
  assert.deepEqual(A.noHoje([c], '2026-12-26').map(i => [i.titulo, i.marcavel]), [['Plantão', false]]);
  assert.deepEqual(A.quandoAvisar(c, '2026-12-26'), { dia: '2026-12-26', hora: '18:00' });
  const cedo = A.novo('Exame', '2026-12-27', { hora: '07:00', aviso: 1440 });
  assert.deepEqual(A.quandoAvisar(cedo, '2026-12-27'), { dia: '2026-12-26', hora: '07:00' });
  assert.deepEqual(A.quandoAvisar(A.novo('Dia todo', '2026-12-27', { aviso: 0 }), '2026-12-27'), { dia: '2026-12-27', hora: '09:00' });
  assert.equal(A.deFora({ nome: 'x', dia: '2026-13-40' }, null), null);
  assert.equal(A.deFora({ nome: 'x', dia: '2026-12-30', aviso: 7 }, null).aviso, null);
});
