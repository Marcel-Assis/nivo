import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoSemMedida, textoDoAlvo } from './agora.ts';

const quit = { id: 'q', nome: 'Parar de refrigerante', alvo: '90 dias sem', dias: [0, 1, 2, 3, 4, 5, 6], hora: null, medida: null, tipo: 'quit' };
test('parar de: os dias sem de agora, e a meta como meta', () => {
  assert.equal(estadoSemMedida(quit, { parar: JSON.stringify({ desde: '2026-12-01', vezes: [] }) }, '2026-12-27'), '26 dias sem');
  assert.equal(estadoSemMedida(quit, { parar: JSON.stringify({ desde: '2026-11-01', vezes: ['2026-12-01'] }) }, '2026-12-27'), '26 dias sem');
  assert.equal(textoDoAlvo(quit), 'meta de 90 dias');
  assert.equal(estadoSemMedida({ ...quit, tipo: undefined }, { tipo: 'quit' }, '2026-12-27'), 'meta de 90 dias'); // sem a data, só a meta
});
test('peso: o último anotado; o resto, o alvo escrito', () => {
  const peso = { ...quit, nome: 'Peso', alvo: 'chegar a 75 kg', tipo: 'numero' };
  assert.equal(estadoSemMedida(peso, { pesos: JSON.stringify([{ dia: '2026-12-01', valor: 80 }, { dia: '2026-12-15', valor: 78.5 }]) }, '2026-12-27'), '78,5 kg');
  assert.equal(estadoSemMedida({ ...quit, tipo: 'gym', alvo: '3 treinos por semana' }, {}, '2026-12-27'), '3 treinos por semana');
});

test('parar de: o começo escolhido (um dia que já passou) vale sobre o guardado e sobre o começo do plano', () => {
  // antes, sem nada guardado, a contagem ficava em hoje para sempre
  assert.equal(estadoSemMedida(quit, {}, '2026-12-28', '2026-12-20'), '8 dias sem');
  assert.equal(estadoSemMedida({ ...quit, desde: '2026-03-10' }, {}, '2026-12-28', '2026-12-20'), '293 dias sem');
  assert.equal(estadoSemMedida({ ...quit, desde: '2026-03-10' }, { parar: JSON.stringify({ desde: '2026-12-01', vezes: [] }) }, '2026-12-28'), '293 dias sem');
  // a recaída depois do começo ainda conta; a de antes, não
  assert.equal(estadoSemMedida({ ...quit, desde: '2026-03-10' }, { parar: JSON.stringify({ desde: '2026-12-01', vezes: ['2026-01-05', '2026-12-18'] }) }, '2026-12-28'), '10 dias sem');
});
