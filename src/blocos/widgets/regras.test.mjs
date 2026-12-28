import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contador, doHabito, doJuntar, limparWidgets, mostrar, semana, diaValido } from './regras.ts';

const H = '2026-12-28';
const plano = (habitos, extra = {}) => ({ id: 'p1', nome: 'Saúde', objetivo: '', semanas: 8, inicio: '2026-12-01', status: 'ativo', habitos, tarefas: [], rotina: [], dicas: [], atualizado: 0, ...extra });
const dados = (x = {}) => ({ planos: [], feitos: {}, registros: {}, extras: () => ({}), ...x });

test('contador: dias desde, até e hoje, com o ano quando é outro', () => {
  assert.deepEqual(contador('Sem fumar', '2026-12-18', H), { rotulo: 'Sem fumar', numero: '10', unidade: 'dias', detalhe: 'desde 18 dez' });
  assert.deepEqual(contador('Prova', '2027-01-04', H), { rotulo: 'Prova', numero: '7', unidade: 'dias', detalhe: 'até 4 jan 2027' });
  assert.equal(contador('Casamento', H, H).numero, 'Hoje');
  assert.equal(contador('Juntos', '2026-12-27', H).unidade, 'dia');
  assert.equal(contador('Juntos', '2020-03-10', H).numero, '2.484');
});

test('hábito que se mede: o número de hoje e o alvo', () => {
  const agua = { id: 'a', nome: 'Água', alvo: null, dias: [0, 1, 2, 3, 4, 5, 6], hora: null, medida: { unidade: 'ml', alvo: 2000, passo: 250 } };
  const m = doHabito(plano([agua]), agua, dados({ registros: { [`h:${H}:p1:a`]: 1500 } }), H);
  assert.equal(m.numero, '1,5');
  assert.equal(m.unidade, 'L');
  assert.equal(m.detalhe, 'hoje, de 2 L');
  const flex = { ...agua, nome: 'Flexões', medida: { unidade: 'vezes', alvo: 30, passo: 10 } };
  assert.equal(doHabito(plano([flex]), flex, dados({ registros: { [`h:${H}:p1:a`]: 20 } }), H).unidade, 'vezes');
});

test('parar de: começa no desde do hábito, senão no gravado, senão no começo do plano', () => {
  const q = { id: 'q', nome: 'Sem fumar', alvo: null, dias: [0, 1, 2, 3, 4, 5, 6], hora: null, medida: null, tipo: 'quit' };
  assert.equal(doHabito(plano([q]), q, dados(), H).numero, '27'); // começo do plano, 01/12
  assert.equal(doHabito(plano([q]), { ...q, desde: '2026-12-20' }, dados(), H).numero, '8');
  const x = { parar: JSON.stringify({ desde: '2026-11-01', vezes: ['2026-12-25'] }) };
  const m = doHabito(plano([q]), q, dados({ extras: () => x }), H);
  assert.equal(m.numero, '3');
  assert.equal(m.unidade, 'dias sem');
  assert.equal(m.detalhe, 'a melhor foi 54');
});

test('peso: o último e a diferença desde o começo', () => {
  const p = { id: 'n', nome: 'Peso', alvo: null, dias: [1], hora: null, medida: null, tipo: 'numero' };
  const x = { pesos: JSON.stringify([{ dia: '2026-12-01', valor: 80 }, { dia: '2026-12-27', valor: 78.5 }]) };
  const m = doHabito(plano([p]), p, dados({ extras: () => x }), H);
  assert.equal(m.numero, '78,5');
  assert.match(m.detalhe, /^−1,5 kg desde o começo$/);
  assert.equal(doHabito(plano([p]), p, dados(), H).detalhe, 'nada anotado ainda');
});

test('hábito que só se marca: os dias feitos nos últimos 7', () => {
  const h = { id: 'm', nome: 'Meditar', alvo: null, dias: [0, 1, 2, 3, 4, 5, 6], hora: null, medida: null };
  const feitos = { [`h:${H}:p1:m`]: 1, 'h:2026-12-25:p1:m': 1, 'h:2026-12-10:p1:m': 1 };
  assert.equal(doHabito(plano([h]), h, dados({ feitos }), H).numero, '2');
});

test('semana: os passos dos últimos 7 dias contra os 7 de antes', () => {
  const agora = Date.UTC(2026, 11, 28, 12);
  const d = n => agora - n * 864e5;
  assert.deepEqual(semana({ a: d(1), b: d(2), c: d(3), x: d(9) }, agora), { rotulo: 'Sua semana', numero: '3', unidade: 'passos', detalhe: '+2 que os 7 de antes' });
  assert.equal(semana({}, agora).detalhe, 'nos últimos 7 dias');
});

test('juntar: o guardado e o alvo; plano apagado some do Hoje', () => {
  const p = plano([], { juntar: { alvo: 500000, ate: null, lancamentos: [{ dia: H, valor: 120000 }] } });
  assert.equal(doJuntar(p).numero, 'R$\u00a01.200');
  assert.match(doJuntar(p).detalhe, /^de R\$\s?5\.000/);
  assert.equal(mostrar({ id: '1', tipo: 'juntar', plano: 'nao' }, dados({ planos: [p] }), H, 0), null);
});

test('limpar: tipos conhecidos, data válida, sem repetir, no máximo seis', () => {
  const l = limparWidgets([
    { id: '1', tipo: 'contador', nome: ' Sem fumar ', dia: '2026-03-10' },
    { id: '2', tipo: 'contador', nome: 'Errado', dia: '2026-02-30' },
    { id: '3', tipo: 'semana' }, { id: '4', tipo: 'semana' },
    { id: '5', tipo: 'habito', plano: 'p', habito: 'h' }, { id: '6', tipo: 'habito', plano: 'p', habito: 'h' },
    { id: '7', tipo: 'outro' }, null,
    ...Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, tipo: 'contador', nome: `C${i}`, dia: H })),
  ], H);
  assert.equal(l.length, 6);
  assert.equal(l[0].nome, 'Sem fumar');
  assert.deepEqual(l.slice(1, 3).map(w => w.tipo), ['semana', 'habito']);
  assert.equal(diaValido('1800-01-01', H), false);
});
