import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as N from './regras.ts';

test('itens, ordem, pastas e busca', () => {
  const s = N.separarItens('Mercado da semana\n- [ ] leite\n- [x] pão\n[ ] café');
  assert.equal(s.texto, 'Mercado da semana');
  assert.deepEqual(s.itens.map(i => [i.texto, i.feito]), [['leite', false], ['pão', true], ['café', false]]);
  const a = N.nova({ titulo: 'Ideias', pasta: 'Trabalho', atualizado: 1 });
  const b = N.nova({ texto: '\nReunião com a Bia\nlevar o relatório', pasta: 'Trabalho', atualizado: 3 });
  const c = N.fixar(N.nova({ titulo: 'Senha do wi-fi da casa da mãe', atualizado: 2 }));
  const d = N.arquivar(N.nova({ titulo: 'Velha', pasta: 'Arquivo' }));
  assert.equal(N.nome(b), 'Reunião com a Bia');
  assert.deepEqual(N.ordenar([a, b, c, d]).map(N.nome), ['Senha do wi-fi da casa da mãe', 'Reunião com a Bia', 'Ideias']);
  assert.deepEqual(N.ordenar([a, d], true).map(N.nome), ['Velha']);
  assert.deepEqual(N.pastas([a, b, c, d]), [{ nome: 'Trabalho', n: 2 }]);
  assert.deepEqual(N.buscar([a, b, c], 'REUNIAO').map(N.nome), ['Reunião com a Bia']);
  assert.deepEqual(N.buscar([a, b, c], 'trabalho').length, 2);
});

test('lembrete e Hoje', () => {
  let n = N.comItem(N.nova({ titulo: 'Levar na viagem' }), 'carregador');
  n = N.lembrar(n, '2026-12-26', '18:30');
  const h = N.noHoje([n], '2026-12-26');
  assert.equal(h[0].detalhe, '18h30 · 0 de 1');
  assert.equal(N.lembrar(n, 'ontem').lembrete, null);
  assert.equal(N.noHoje([N.arquivar(n)], '2026-12-26').length, 0);
});
