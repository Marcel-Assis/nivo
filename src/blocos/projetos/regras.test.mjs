import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from './regras.ts';

test('etapas em ordem, progresso e Hoje', () => {
  let p = P.novo('Mudar de emprego', ['Atualizar o currículo', 'Mandar 5 currículos', ' ']);
  assert.equal(p.etapas.length, 2);
  assert.equal(P.textoProgresso(p), 'Etapa 1 de 2');
  p = P.comEtapa(p, 'Pedir indicação', p.etapas[0].id);
  assert.deepEqual(p.etapas.map(e => e.nome), ['Atualizar o currículo', 'Pedir indicação', 'Mandar 5 currículos']);
  p = P.moverEtapa(p, p.etapas[2].id, -1);
  assert.equal(p.etapas[1].nome, 'Mandar 5 currículos');
  p = P.mudarEtapa(p, p.etapas[0].id, { prazo: '2026-12-26' });
  assert.equal(P.noHoje([p], '2026-12-26').length, 1);
  assert.equal(P.noHoje([p], '2026-12-25').length, 0);
  for (const e of p.etapas) p = P.marcarEtapa(p, e.id, '2026-12-26');
  assert.ok(P.pronto(p));
  assert.equal(P.textoProgresso(p), 'Pronto');
  assert.equal(P.noHoje([p], '2026-12-26').length, 0);
});

test('projeto vira objetivo com as mesmas etapas, sem perder o que foi feito', async () => {
  const { etapaAtual, etapasDe } = await import('../../dados/etapas.ts');
  let p = P.novo('Mudar de emprego', ['Atualizar o currículo', 'Mandar 5 currículos', 'Fazer entrevistas'], { area: 'a1' });
  p = P.marcarEtapa(p, p.etapas[0].id, '2026-12-20');
  p = P.mudarEtapa(p, p.etapas[1].id, { prazo: '2027-01-10', cheguei: '5 enviados' });
  const o = P.paraObjetivo(p, '2026-12-30');
  assert.equal(o.id, p.id); // mesmo id: dois aparelhos gravam o mesmo objetivo
  assert.equal(o.area, 'a1');
  assert.equal(o.status, 'ativo');
  assert.equal(o.inicio, '2026-12-20');
  const es = etapasDe(o);
  assert.deepEqual(es.map(e => e.nome), ['Atualizar o currículo', 'Mandar 5 currículos', 'Fazer entrevistas']);
  assert.equal(es[0].chegou, '2026-12-20');
  assert.equal(es[1].fim, '2027-01-10');
  assert.equal(es[1].cheguei, '5 enviados');
  assert.equal(es[2].inicio, '2027-01-11');
  assert.equal(es[2].fim, '2027-01-24'); // sem prazo: 2 semanas
  assert.equal(etapaAtual(o, '2026-12-30').nome, 'Mandar 5 currículos');
  assert.deepEqual([o.habitos, o.tarefas, o.rotina], [[], [], []]);
});

test('projeto pronto vira terminado; arquivado sem terminar vira pausado; sem etapas também vira', () => {
  let p = P.novo('Pintar o quarto', ['Comprar tinta', 'Pintar']);
  for (const e of p.etapas) p = P.marcarEtapa(p, e.id, '2026-12-01');
  assert.equal(P.paraObjetivo(p, '2026-12-30').status, 'concluido');
  assert.equal(P.paraObjetivo({ ...P.novo('Viagem', ['Ver passagens']), arquivado: true }, '2026-12-30').status, 'pausado');
  const vazio = P.paraObjetivo(P.novo('Ideia solta'), '2026-12-30');
  assert.equal(vazio.status, 'ativo');
  assert.equal(vazio.etapas.length, 0);
  assert.ok(P.precisaVirar(p));
  assert.ok(!P.precisaVirar({ ...p, virou: p.id }));
});
