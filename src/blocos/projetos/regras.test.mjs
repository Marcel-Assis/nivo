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
