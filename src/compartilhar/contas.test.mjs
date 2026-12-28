import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chegadaDe, fimDoRecap, marcoDoDia, medidaDoMes, periodo, recapDaSemana, recapNoHoje } from './contas.ts';

const areas = [{ id: 'a', nome: 'Saúde', cor: 'a3', criada: 0, atualizado: 0 }];
const plano = (extra = {}) => ({
  id: 'p', nome: 'Correr 5 km', objetivo: '', semanas: 8, inicio: '2026-11-01', status: 'ativo', area: 'a',
  habitos: [
    { id: 'c', nome: 'Correr', alvo: '3 km', dias: [1, 3, 5], hora: null, medida: { unidade: 'km', alvo: 3, passo: 1 } },
    { id: 'm', nome: 'Meditar', alvo: null, dias: [0, 1, 2, 3, 4, 5, 6], hora: null },
    { id: 'k', nome: 'Peso', alvo: null, dias: [1], hora: null, tipo: 'numero' },
  ],
  tarefas: [], rotina: [], dicas: [], atualizado: 0, ...extra,
});

test('recap: a semana vai de segunda a domingo e fica pronta no domingo às 18h', () => {
  assert.equal(fimDoRecap('2026-12-27', 19), '2026-12-27'); // domingo à noite: esta semana
  assert.equal(fimDoRecap('2026-12-27', 10), '2026-12-20'); // domingo de manhã: a anterior
  assert.equal(fimDoRecap('2026-12-28', 8), '2026-12-27'); // segunda
  assert.equal(recapNoHoje('2026-12-27', 19), true);
  assert.equal(recapNoHoje('2026-12-28', 23), true);
  assert.equal(recapNoHoje('2026-12-29', 9), false);
  assert.equal(periodo('2026-12-21', '2026-12-27'), '21 a 27 de dez');
  assert.equal(periodo('2026-12-28', '2027-01-03'), '28 de dez a 3 de jan');
});

test('recap: conta feitos, dias, áreas e destaques, sem o peso', () => {
  const feitos = { 'h:2026-12-21:p:m': 1, 'h:2026-12-23:p:m': 1, 'h:2026-12-14:p:m': 1, 'h:2026-12-21:p:k': 1 };
  const registros = { 'h:2026-12-21:p:c': 3, 'h:2026-12-23:p:c': 4.2, 'h:2026-12-21:p:k': 80 };
  const r = recapDaSemana([plano()], areas, feitos, registros, '2026-12-27');
  assert.equal(r.de, '2026-12-21');
  assert.equal(r.feitos, 5); // 2 corridas, 2 meditações e o peso conta como passo feito (o número dele não aparece)
  assert.equal(r.comFeito, 2);
  assert.equal(r.melhor, '2026-12-21');
  assert.equal(r.antes, 1);
  assert.deepEqual(r.areas.map(a => [a.nome, a.feitos]), [['Saúde', 5]]);
  assert.equal(r.destaques.length, 1);
  assert.equal(r.destaques[0].habito, 'Correr');
  assert.equal(r.destaques[0].total, '7,2 km');
  assert.ok(!JSON.stringify(r).includes('80'));
});

test('recap: proposta e objetivo de dinheiro não contam', () => {
  const feitos = { 'h:2026-12-21:p:m': 1 };
  assert.equal(recapDaSemana([plano({ status: 'proposta' })], areas, feitos, {}, '2026-12-27').feitos, 0);
  assert.equal(recapDaSemana([plano({ juntar: { alvo: 1, ate: null, lancamentos: [] } })], areas, feitos, {}, '2026-12-27').feitos, 0);
});

test('marco: pelo total de vezes, só no dia em que bate', () => {
  const p = plano();
  const feitos = {};
  for (let i = 1; i <= 10; i++) feitos[`h:2026-12-${String(i).padStart(2, '0')}:p:m`] = 1;
  const m = marcoDoDia(p, p.habitos[1], areas, feitos, {}, '2026-12-10');
  assert.equal(m?.n, 10);
  assert.equal(m?.desde, '2026-12-01');
  assert.equal(marcoDoDia(p, p.habitos[1], areas, feitos, {}, '2026-12-11'), null);
  assert.equal(marcoDoDia(p, p.habitos[1], areas, feitos, {}, '2026-12-09'), null);
  assert.equal(marcoDoDia(p, p.habitos[2], areas, feitos, {}, '2026-12-10'), null); // peso nunca
});

test('etapa e medida do mês', () => {
  const p = plano({ etapas: [
    { id: 'e1', nome: 'Trotar', cheguei: '', semanas: 3, chegou: '2026-12-26' },
    { id: 'e2', nome: '20 min', cheguei: '', semanas: 3, chegou: null },
    { id: 'e3', nome: '5 km', cheguei: '', semanas: 2, chegou: null },
  ] });
  const c = chegadaDe(p, '2026-12-27');
  assert.equal(c?.n, 1);
  assert.equal(c?.total, 3);
  assert.equal(chegadaDe(p, '2026-12-30'), null);
  assert.equal(chegadaDe(p, '2026-12-30', false)?.n, 1);
  const mes = medidaDoMes(p, p.habitos[0], { 'h:2026-12-02:p:c': 5, 'h:2026-12-20:p:c': 7.4 }, '2026-12-27');
  assert.equal(mes?.total, '12 km');
  assert.equal(mes?.numero, '12');
  assert.equal(mes?.unidade, 'km');
  assert.equal(mes?.dias, 2);
  assert.equal(mes?.maior, '7,4 km');
  assert.equal(medidaDoMes(p, p.habitos[2], { 'h:2026-12-02:p:k': 80 }, '2026-12-27'), null);
});
