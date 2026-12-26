import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './regras.ts';

test('preço, link e total', () => {
  assert.equal(L.lerPreco('R$ 1.234,50'), 1234.5);
  assert.equal(L.lerPreco('12.9'), 12.9);
  assert.equal(L.lerPreco('abc'), null);
  assert.equal(L.reais(1234.5), 'R$ 1.234,50');
  assert.equal(L.lerLink('loja.com/fone'), 'https://loja.com/fone');
  assert.equal(L.lerLink('javascript:alert(1)'), null);
  let l = L.nova('Desejos', 'desejos');
  l = L.comItem(l, 'Fone', { preco: 199.9 });
  l = L.comItem(l, 'Livro', { preco: 49.9 });
  l = L.comItem(l, 'fone');
  assert.equal(l.itens.length, 2);
  assert.equal(L.resumo(l, '2026-12-26'), '2 itens · R$ 249,80');
  l = L.marcar(l, l.itens[0].id, '2026-12-26');
  assert.equal(L.total(l, '2026-12-26'), 49.9);
  assert.equal(L.limparFeitos(l).itens.length, 1);
});

test('repetir a cada X dias: volta sozinho', () => {
  let l = L.comItem(L.nova('Mercado só meu', 'compras'), 'Ração', { repetir: 10 });
  l = L.marcar(l, l.itens[0].id, '2026-12-16');
  assert.equal(L.divididos(l, '2026-12-25').falta.length, 0);
  assert.equal(L.divididos(l, '2026-12-26').falta.length, 1);
  assert.deepEqual(L.noHoje([l], '2026-12-26').map(i => i.titulo), ['Ração']);
  assert.equal(L.noHoje([l], '2026-12-27').length, 0);
  l = L.marcar(l, l.itens[0].id, '2026-12-26');
  assert.equal(l.itens[0].feito, '2026-12-26');
  assert.equal(L.limparFeitos(l).itens.length, 1);
});
