import { test } from 'node:test';
import assert from 'node:assert/strict';
import { juntado, lancar, limparJuntar, planoDoObjetivo, quantoDe, etapaJuntada } from './juntar.ts';

test('juntar: guardar, tirar sem passar do que tem, e o texto', () => {
  let j = limparJuntar(500000, '2027-06');
  j = lancar(j, '2026-12-27', 120000);
  j = lancar(j, '2026-12-28', -999999);
  assert.equal(juntado(j), 0);
  j = lancar(j, '2026-12-29', 30000);
  assert.match(quantoDe(j), /300 de R\$\s5\.000$/);
  assert.equal(etapaJuntada(j, { juntado: 30000 }), true);
  assert.equal(etapaJuntada(j, { juntado: 30001 }), false);
});

test('juntar: o que vem de fora é conferido', () => {
  assert.equal(limparJuntar(0, null), undefined);
  assert.deepEqual(limparJuntar(100, '2027-13', [{ dia: 'x', valor: 1 }, { dia: '2026-12-01', valor: 5.4 }]), { alvo: 100, ate: null, lancamentos: [{ dia: '2026-12-01', valor: 5 }] });
});

test('o objetivo do Dinheiro antigo vira plano de juntar', () => {
  const p = planoDoObjetivo({ id: 'o1', nome: 'Viagem', alvo: 300000, prazo: '2027-07', reserva: false, lancamentos: [{ dia: '2026-12-20', valor: 5000 }], criado: '2026-12-20', atualizado: 1 }, 'a1', 9);
  assert.equal(p.id, 'juntar-o1');
  assert.equal(p.area, 'a1');
  assert.equal(juntado(p.juntar), 5000);
  assert.equal(p.juntar.ate, '2027-07');
  assert.ok(p.semanas > 20 && p.semanas < 40);
});
