// As perguntas de cada área (Roda da Vida, parte 5). Rode com: node --import ./testes/ts.mjs --test src/dados/comoEsta.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRASES, ehDeSaude, notaDasRespostas, perguntasDa, respostasEmTexto, semSaude } from './comoEsta.ts';

test('toda área clássica tem a frase do começo e 3 ou 4 a mais; ids únicos', () => {
  for (const f of FRASES) {
    const ps = perguntasDa(f.area);
    assert.equal(ps[0].id, '0');
    assert.equal(ps[0].frase, f.frase);
    const gerais = ps.filter(p => !p.saude).length - 1;
    assert.ok(gerais >= 3 && gerais <= 4, `${f.area}: ${gerais}`);
    assert.equal(new Set(ps.map(p => p.id)).size, ps.length);
  }
  assert.ok(perguntasDa('estudo').length >= 3); // sem frase no começo, mas com perguntas
  assert.deepEqual(perguntasDa('Minha banda'), []); // área com outro nome: sem perguntas
});

test('as de saúde são só da Saúde e têm o s: no id', () => {
  for (const f of FRASES) for (const p of perguntasDa(f.area)) assert.equal(!!p.saude, ehDeSaude(p.id));
  assert.equal(perguntasDa('Saúde').filter(p => p.saude).length, 3);
  assert.equal(perguntasDa('Saúde mental').filter(p => p.saude).length, 0);
});

test('nota pela média; desligar a saúde tira só as respostas de saúde', () => {
  assert.equal(notaDasRespostas([1, 3, 4]), 7); // 3, 8, 10
  const notas = [{ dia: '2026-12-30', nota: 6, respostas: { '0': 2, sono: 1, 's:dor': 0 } }, { dia: '2026-12-01', nota: 5 }];
  const sem = semSaude(notas);
  assert.deepEqual(sem[0].respostas, { '0': 2, sono: 1 });
  assert.equal(sem[0].nota, 6);
  assert.equal(semSaude(sem), null);
});

test('respostas em texto para a IA, sem as de saúde', () => {
  assert.deepEqual(respostasEmTexto('Saúde', { '0': 3, 's:dor': 0 }), ['Tenho energia e disposição para o meu dia: Bastante']);
});
