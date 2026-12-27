import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from './regras.ts';
import { caiEm, proxima, textoRepetir, repetirValido } from './repetir.ts';

test('repetir: semana, mês, ano e a cada N dias', () => {
  const seg = '2026-12-28'; // segunda
  assert.equal(proxima({ tipo: 'semana', dias: [1, 3, 5], cada: 1 }, seg, seg), '2026-12-30');
  assert.equal(proxima({ tipo: 'semana', dias: [1], cada: 2 }, seg, seg), '2027-01-11');
  assert.equal(proxima({ tipo: 'mes', dia: 31 }, '2027-01-31', '2027-01-31'), '2027-02-28');
  assert.equal(proxima({ tipo: 'mes', dia: -1 }, '2027-01-31', '2027-02-28'), '2027-03-31');
  assert.equal(proxima({ tipo: 'ano' }, '2024-02-29', '2024-02-29'), '2025-02-28');
  assert.equal(proxima({ tipo: 'dias', cada: 3 }, '2026-12-01', '2026-12-05'), '2026-12-07');
  assert.equal(proxima({ tipo: 'depois', cada: 3 }, '2026-12-01', '2026-12-05'), '2026-12-08');
  assert.ok(caiEm({ tipo: 'dias', cada: 3 }, '2026-12-01', '2026-12-04'));
  assert.ok(!caiEm({ tipo: 'dias', cada: 3 }, '2026-12-01', '2026-11-28'));
});

test('repetir: textos', () => {
  assert.equal(textoRepetir({ tipo: 'semana', dias: [5, 1, 3], cada: 1 }), 'Seg, qua e sex');
  assert.equal(textoRepetir({ tipo: 'semana', dias: [1, 2, 3, 4, 5], cada: 1 }), 'Dias úteis');
  assert.equal(textoRepetir({ tipo: 'semana', dias: [0], cada: 1 }), 'Todo domingo');
  assert.equal(textoRepetir({ tipo: 'semana', dias: [2], cada: 2 }), 'A cada 2 semanas: toda terça');
  assert.equal(textoRepetir({ tipo: 'ano' }, '2026-03-12'), 'Todo ano, 12 de março');
  assert.equal(textoRepetir({ tipo: 'depois', cada: 1 }), '1 dia depois de feita');
  assert.equal(textoRepetir(null), 'Não repete');
  assert.equal(repetirValido({ tipo: 'semana', dias: [9], cada: 1 }), null);
  assert.deepEqual(repetirValido({ tipo: 'semana', dias: [3, 1, 1] }), { tipo: 'semana', dias: [1, 3], cada: 1 });
});

test('concluir: a avulsa termina; a que repete vai para a próxima e reabre os passos', () => {
  const a = T.nova('Ligar para o banco', { dia: '2026-12-26' });
  assert.equal(T.concluir(a, '2026-12-26').feita, '2026-12-26');
  let r = T.comPasso(T.nova('Treino', { dia: '2026-12-28', repetir: { tipo: 'semana', dias: [1, 3], cada: 1 } }), 'Aquecer');
  r = T.marcarPasso(r, r.passos[0].id);
  const r2 = T.concluir(r, '2026-12-28');
  assert.equal(r2.dia, '2026-12-30');
  assert.equal(r2.feita, null);
  assert.equal(r2.passos[0].feito, false);
  assert.deepEqual(r2.feitas, ['2026-12-28']);
  // adiantada: feita no domingo antes da segunda marcada conta da data marcada
  assert.equal(T.concluir(r, '2026-12-27').dia, '2026-12-30');
});

test('até quando: passou do último dia, termina', () => {
  const t = T.nova('Curso', { dia: '2026-12-28', repetir: { tipo: 'dias', cada: 1 }, ate: '2026-12-29' });
  const t2 = T.concluir(t, '2026-12-28');
  assert.equal(t2.dia, '2026-12-29');
  assert.equal(T.concluir(t2, '2026-12-29').feita, '2026-12-29');
});

test('sem bronca: a que repete não amontoa; a avulsa fica para trás numa linha só', () => {
  const rep = T.nova('Regar', { dia: '2026-12-20', repetir: { tipo: 'dias', cada: 2 } });
  assert.equal(T.emDia(rep, '2026-12-26').dia, '2026-12-26');
  assert.equal(T.emDia(rep, '2026-12-27').dia, '2026-12-28');
  const dep = T.nova('Trocar o filtro', { dia: '2026-12-20', repetir: { tipo: 'depois', cada: 30 } });
  assert.equal(T.emDia(dep, '2026-12-26').dia, '2026-12-26');
  const av = [T.nova('A', { dia: '2026-12-22' }), T.nova('B', { dia: '2026-12-24' }), T.nova('C', { dia: '2026-12-25' })];
  const fic = T.ficouParaTras([...av, rep], '2026-12-26');
  assert.deepEqual(fic.map(t => t.nome), ['A', 'B', 'C']);
  assert.equal(T.textoFicou(fic.length), '3 coisas ficaram para trás');
  const esp = T.espalhar(fic, '2026-12-26', 2, { '2026-12-26': 1 });
  assert.deepEqual(esp.map(t => t.dia), ['2026-12-26', '2026-12-27', '2026-12-27']);
});

test('pular e adiar', () => {
  const r = T.nova('Inglês', { dia: '2026-12-28', repetir: { tipo: 'semana', dias: [1, 3], cada: 1 } });
  assert.equal(T.pular(r, '2026-12-28').dia, '2026-12-30');
  assert.equal(T.pular(T.nova('Pagar', { dia: '2026-12-26' }), '2026-12-26').dia, '2026-12-27');
  assert.equal(T.adiar(r, '2027-01-04').dia, '2027-01-04');
  assert.equal(T.adiar(r, 'amanhã').dia, '2026-12-28');
});

test('Hoje: o que cai hoje, a feita hoje no fim, sem a de outro dia', () => {
  const a = T.nova('Sem hora', { dia: '2026-12-26' });
  const b = T.nova('Reunião', { dia: '2026-12-26', hora: '14:30' });
  const c = T.concluir(T.nova('Correr', { dia: '2026-12-26', repetir: { tipo: 'dias', cada: 1 } }), '2026-12-26');
  const d = T.nova('Amanhã', { dia: '2026-12-27' });
  const itens = T.noHoje([a, b, c, d], '2026-12-26');
  assert.deepEqual(itens.map(i => [i.titulo, i.feito]), [['Sem hora', false], ['Reunião', false], ['Correr', true]]);
  assert.equal(itens[1].detalhe, '14h30');
});

test('cronômetro e tempo', () => {
  let t = T.ligar(T.nova('Ler'), 0);
  t = T.desligar(t, 25 * 60000);
  assert.equal(t.minutos, 25);
  assert.equal(T.textoTempo(T.somarTempo(t, 70).minutos), '1h35');
});

test('Amanhã depois das 20h e quando', () => {
  assert.equal(T.mostrarAmanha(new Date(2026, 11, 26, 19, 59)), false);
  assert.equal(T.mostrarAmanha(new Date(2026, 11, 26, 20, 0)), true);
  assert.equal(T.quando(T.nova('x', { dia: '2026-12-27', hora: '09:00' }), '2026-12-26'), 'amanhã às 9h');
  assert.equal(T.quando(T.nova('x', { dia: '2027-03-12' }), '2026-12-26'), '12 mar');
});

test('de fora (Nivo ou Homya): confere os campos', () => {
  assert.equal(T.deFora({ nome: '  ' }, null), null);
  const t = T.deFora({ nome: 'Estudar', dia: '2026-12-28', hora: '25:00', repetir: { tipo: 'semana', dias: [1] }, passos: ['a', 3, ''] }, 'area1', { plano: 'p1', etapa: 'e1' });
  assert.equal(t.hora, null);
  assert.deepEqual(t.repetir, { tipo: 'semana', dias: [1], cada: 1 });
  assert.equal(t.passos.length, 1);
  assert.equal(t.plano, 'p1');
  assert.equal(T.deFora({ nome: 'x', repetir: { tipo: 'ano' } }, null).repetir, null); // sem data não repete
});

import { lerDia, lerHora, mostrarDia } from './campos.ts';
test('campos: data e hora como a pessoa escreve', () => {
  assert.equal(lerDia('12/3', '2026-12-26'), '2027-03-12');
  assert.equal(lerDia('28/12', '2026-12-26'), '2026-12-28');
  assert.equal(lerDia('31/02/2027', '2026-12-26'), null);
  assert.equal(lerDia('1/1/27', '2026-12-26'), '2027-01-01');
  assert.equal(mostrarDia('2027-03-12'), '12/03/2027');
  assert.equal(lerHora('9'), '09:00');
  assert.equal(lerHora('9h30'), '09:30');
  assert.equal(lerHora('25:00'), null);
});
