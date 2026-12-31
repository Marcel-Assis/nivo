import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../src/blocos/habitos/evolucao.ts';
import { somarDias, diaDaSemana } from '../../src/dados/datas.ts';

const hoje = '2026-12-31';
/* água: 2 L de alvo; no fim de semana bebe bem menos; nos dias de corrida, mais */
function agua() {
  const comeco = somarDias(hoje, -70);
  const v = d => { const w = diaDaSemana(d); const base = w === 0 || w === 6 ? 1000 : 1900; return d === hoje ? 1250 : base + (Number(d.slice(8)) % 3) * 150; };
  return { comeco, previsto: () => true, valor: v, feito: d => v(d) >= 2000, alvo: 2000, fmt: n => `${n} ml` };
}
test('gráfico de 7 dias, 8 semanas e 6 meses', () => {
  const f = agua();
  assert.equal(E.grafico(f, '7d', hoje).barras.length, 7);
  assert.equal(E.grafico(f, '8s', hoje).barras.length, 8);
  const m = E.grafico(f, '6m', hoje);
  assert.equal(m.barras.length, 6);
  assert.equal(m.barras.at(-1).rotulo, 'dez');
  assert.equal(m.barras[0].v, 0); // julho: antes do começo
  assert.equal(m.alvo, 2000);
});
test('o fim de semana e o que anda junto aparecem', () => {
  const f = agua();
  const corrida = { nome: 'Correr', fez: d => [1, 3, 5].includes(diaDaSemana(d)) };
  const ds = E.descobertas(f, hoje, [corrida]);
  assert.ok(ds.some(d => d.id === 'fds' && !d.bom), JSON.stringify(ds));
  assert.ok(E.ideiaDaSemana(ds));
});
test('sem dias suficientes, diz quantos faltam', () => {
  const f = { ...agua(), comeco: somarDias(hoje, -5) };
  assert.deepEqual(E.descobertas(f, hoje), []);
  assert.equal(E.faltamDias(f, hoje), 9);
});
test('só marcar: recordes em dias, sem 7 dias de valor', () => {
  const f = { comeco: somarDias(hoje, -30), previsto: d => diaDaSemana(d) % 2 === 1, valor: d => (diaDaSemana(d) === 1 ? 1 : 0), feito: d => diaDaSemana(d) === 1, alvo: null, fmt: String };
  const r = E.recordes(f, hoje);
  assert.equal(r[0].valor, '1 dia');
  assert.ok(E.comoEsta(f, hoje));
});
