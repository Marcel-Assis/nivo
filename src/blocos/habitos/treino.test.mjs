import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alternarDia, anotar, diasDoTreino, fichaDoDia, novoExercicio, seriesIniciais, seriesTexto, sugestao, ultimaVez, ultimosDias } from './treino.ts';

const t = { ex: [{ id: 'a', nome: 'Agachamento', reps: 10 }, { id: 'b', nome: 'Barra' }], fichas: [{ id: 'p', nome: 'Pernas', dias: [1, 4], ex: ['a'] }, { id: 's', nome: 'Superiores', dias: [2], ex: ['b'] }] };

test('a ficha do dia pelo dia da semana', () => {
  assert.equal(fichaDoDia(t, '2026-12-28').id, 'p'); // segunda
  assert.equal(fichaDoDia(t, '2026-12-29').id, 's');
  assert.equal(fichaDoDia(t, '2026-12-27'), null); // domingo, sem ficha
  assert.deepEqual(fichaDoDia({ ex: t.ex, fichas: [] }, '2026-12-27').ex, ['a', 'b']);
});

test('séries, última vez e subir a carga', () => {
  let h = anotar([], '2026-12-21', 'a', [{ kg: 40, r: 10 }, { kg: 40, r: 10 }, { kg: 40, r: 10 }]);
  h = anotar(h, '2026-12-24', 'a', [{ kg: 40, r: 10 }, { kg: 45, r: 8 }, { kg: 0, r: 0 }]);
  assert.equal(h.length, 2);
  assert.equal(h[1].s.length, 2); // série sem repetição sai
  assert.equal(seriesTexto(h[0].s), '3×10 · 40 kg');
  assert.equal(seriesTexto(h[1].s), '2 séries · até 45 kg');
  assert.equal(seriesTexto([{ kg: 0, r: 10 }, { kg: 0, r: 8 }]), '10, 8');
  assert.equal(ultimaVez(h, 'a', '2026-12-24').dia, '2026-12-21');
  assert.equal(sugestao(t.ex[0], ultimaVez(h, 'a', '2026-12-24')), 'tente 42,5 kg');
  assert.equal(sugestao(t.ex[0], ultimaVez(h, 'a')), null); // não fez as 10 em todas
  assert.equal(sugestao({ id: 'b', nome: 'Barra', reps: 8 }, { dia: 'x', ex: 'b', s: [{ kg: 0, r: 8 }] }), 'tente 9 repetições');
  assert.deepEqual(seriesIniciais(t.ex[0], null), [{ kg: 0, r: 10 }, { kg: 0, r: 10 }, { kg: 0, r: 10 }]);
  assert.equal(anotar(h, '2026-12-24', 'a', []).length, 1); // sem série, sai o dia
  assert.deepEqual(ultimosDias(h).map(d => d.dia), ['2026-12-24', '2026-12-21']);
});

test('mudar as fichas', () => {
  const n = alternarDia(t, 's', 1); // segunda sai de Pernas e vai para Superiores
  assert.deepEqual(n.fichas.map(f => f.dias), [[4], [1, 2]]);
  assert.deepEqual(diasDoTreino(n), [1, 2, 4]);
  assert.equal(novoExercicio(t, 'agachamento', 'z').ex.length, 2); // mesmo nome é reaproveitado
  assert.equal(novoExercicio(t, 'Supino', 'z').ex.length, 3);
});
