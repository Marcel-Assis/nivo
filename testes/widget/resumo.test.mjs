// Regras do widget do Hoje (src/widget/resumo.ts). Rode: node --import ./testes/frente-02/ts.mjs --test testes/widget/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarDia, fraseDoDia, rotuloDoDia, MAX_PASSOS } from '../../src/widget/resumo.ts';

const i = (nome, feito = false, extra = {}) => ({ nome, cor: '#3D8BDB', feito, conta: true, ...extra });

test('a frase segue a do Hoje', () => {
  assert.deepEqual(fraseDoDia({ feitos: 3, total: 7 }), ['Faltam', '4\u00a0passos']);
  assert.deepEqual(fraseDoDia({ feitos: 6, total: 7 }), ['Falta', '1\u00a0passo']);
  assert.deepEqual(fraseDoDia({ feitos: 7, total: 7 }), ['Tudo feito.', 'O dia está em dia.']);
  assert.deepEqual(fraseDoDia({ feitos: 0, total: 0 }), ['Dia livre', 'nos seus planos.']);
});

test('o dia: só o que falta vai para a lista, até 4, e o resto vira "mais"', () => {
  const d = montarDia('2026-12-27', [i('a', true), i('b'), i('c'), i('d'), i('e'), i('f')]);
  assert.equal(d.rotulo, 'Domingo, 27');
  assert.equal(d.feitos, 1);
  assert.equal(d.total, 6);
  assert.equal(d.passos.length, MAX_PASSOS);
  assert.deepEqual(d.passos.map(p => p.n), ['b', 'c', 'd', 'e']);
  assert.equal(d.mais, 1);
});

test('compromisso não conta na frase nem entra na lista', () => {
  const d = montarDia('2026-12-27', [i('Dentista', false, { conta: false }), i('Ler')]);
  assert.equal(d.total, 1);
  assert.deepEqual(d.passos.map(p => p.n), ['Ler']);
});

test('o nome do remédio nunca vai para o widget', () => {
  const d = montarDia('2026-12-27', [i('Sertralina 50 mg', false, { saude: true, hora: '08:00' }), i('Vitamina D', false, { saude: true })]);
  assert.deepEqual(d.passos.map(p => p.n), ['Remédio das 08:00', 'Remédio']);
  assert.ok(!JSON.stringify(d).includes('Sertralina'));
});

test('rótulo do dia no fuso do aparelho', () => {
  assert.equal(rotuloDoDia('2026-12-28'), 'Segunda, 28');
});
