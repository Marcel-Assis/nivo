import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doHomya, juntarLista, semTirados } from './tirados.ts';
import { jeitoNoHoje } from '../blocos/habitos/agora.ts';

const U = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const plano = (id, area, habitos, tarefas = []) => ({ id, nome: 'P', objetivo: '', semanas: 4, inicio: '2026-12-01', status: 'ativo', area, habitos, tarefas, rotina: [], dicas: [], atualizado: 0 });
const hab = id => ({ id, nome: 'H', alvo: null, dias: [0, 1, 2, 3, 4, 5, 6], hora: null });
const vazio = { areas: [], planos: [], feitos: {}, registros: {}, tarefas: [], notas: [], listas: [], compromissos: [], extras: {} };

test('só os ids do Homya entram na lista, sem repetir; o Desfazer esquece', () => {
  assert.equal(doHomya(U(1)), true);
  assert.equal(doHomya('homya-saude'), true);
  assert.equal(doHomya('k3j2h1g0f9e8'), false);
  const l = juntarLista([U(1)], [U(1), U(2), 'k3j2h1g0f9e8']);
  assert.deepEqual(l, [U(1), U(2)]);
  assert.deepEqual(juntarLista(l, [], [U(1)]), [U(2)]);
});

test('trazer de novo não traz o hábito, a tarefa nem o plano apagados', () => {
  const t = {
    ...vazio,
    areas: [{ id: 'homya-saude', nome: 'Saúde', cor: 'a3', criada: 0, atualizado: 0 }],
    planos: [plano('homya-saude-plano', 'homya-saude', [hab(U(1)), hab(U(2))]), plano('homya-estudo-plano', 'homya-estudo', [hab(U(3))])],
    feitos: { [`h:2026-12-20:homya-saude-plano:${U(1)}`]: 1, [`h:2026-12-20:homya-saude-plano:${U(2)}`]: 1 },
    registros: { [`h:2026-12-20:homya-saude-plano:${U(1)}`]: 3 },
    tarefas: [{ id: U(9) }, { id: U(8) }],
    extras: { [`homya-saude-plano:${U(1)}`]: { tipo: 'quit' }, ciclo: { dados: '{}' } },
  };
  const r = semTirados(t, new Set([U(1), U(9), 'homya-estudo-plano']), ['homya-saude-plano']);
  assert.deepEqual(r.planos.map(p => p.id), ['homya-saude-plano']);
  assert.deepEqual(r.planos[0].habitos.map(h => h.id), [U(2)]);
  assert.deepEqual(Object.keys(r.feitos), [`h:2026-12-20:homya-saude-plano:${U(2)}`]);
  assert.deepEqual(r.registros, {});
  assert.deepEqual(r.tarefas.map(x => x.id), [U(8)]);
  assert.deepEqual(Object.keys(r.extras), ['ciclo']);
});

test('a área apagada só volta quando um plano novo precisa dela', () => {
  const t = { ...vazio, areas: [{ id: 'homya-saude', nome: 'Saúde', cor: 'a3', criada: 0, atualizado: 0 }], planos: [plano('homya-saude-plano', 'homya-saude', [hab(U(1))])] };
  assert.equal(semTirados(t, new Set(['homya-saude']), ['homya-saude-plano']).areas.length, 0);
  assert.equal(semTirados(t, new Set(['homya-saude']), []).areas.length, 1);
});

test('no Hoje: Parar de e Peso sem círculo, o sono se anota, o resto se marca', () => {
  assert.equal(jeitoNoHoje({ ...hab('a'), tipo: 'quit' }), 'sem');
  assert.equal(jeitoNoHoje(hab('a'), { tipo: 'numero' }), 'sem');
  assert.equal(jeitoNoHoje({ ...hab('a'), nome: 'Sono', medida: { unidade: 'h', alvo: 8, passo: 0.5 } }), 'sono');
  assert.equal(jeitoNoHoje({ ...hab('a'), nome: 'Descanso', medida: { unidade: 'h', alvo: 8, passo: 0.5 } }, { dormiu: '23:00' }), 'sono');
  assert.equal(jeitoNoHoje({ ...hab('a'), nome: 'Jejum', medida: { unidade: 'h', alvo: 16, passo: 1 } }), 'marcar');
  assert.equal(jeitoNoHoje({ ...hab('a'), tipo: 'gym' }), 'marcar');
  assert.equal(jeitoNoHoje(hab('a')), 'marcar');
});
