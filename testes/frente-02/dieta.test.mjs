import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../../src/blocos/habitos/dieta.ts';

const arroz = { id: 'arroz', nome: 'Arroz cozido', kcal: 128, proteina: 2.5, carbo: 28.1, gordura: 0.2, medidas: [{ nome: 'colher de servir', gramas: 45 }], preco: { valor: 6, gramas: 1000 } };
const ovo = { id: 'ovo', nome: 'Ovo cozido', kcal: 146, proteina: 13.3, carbo: 0.6, gordura: 9.5 };
const base = [arroz, ovo];

test('Comi isto: gramas, medida caseira e soma do dia', () => {
  assert.equal(D.gramasDaMedida(arroz, 'colher de servir', 2), 90);
  assert.equal(D.deGramas(arroz, 200).kcal, 256);
  const itens = [{ alimento: 'arroz', gramas: 200, refeicao: 'almoco', dia: 'd1' }, { alimento: 'ovo', gramas: 100, refeicao: 'cafe', dia: 'd1' }, { alimento: 'sumiu', gramas: 50, refeicao: 'extra', dia: 'd1' }];
  assert.equal(D.somar(itens, base).kcal, 402);
  assert.equal(D.somar(itens, base, c => c.refeicao === 'cafe').proteina, 13.3);
});
test('calorias do dia, meta e custo', () => {
  assert.deepEqual(D.caloriasDoDia(2000, 1800, 300), { meta: 2000, comeu: 1800, gastou: 300, resta: 500, passou: 0 });
  assert.equal(D.caloriasDoDia(2000, 2100).passou, 100);
  assert.equal(D.metaDeCalorias({ kg: 70, cm: 175, idade: 30, sexo: 'm', atividade: 'moderado', objetivo: 'manter' }), 2550);
  assert.equal(D.metaDeCalorias({ kg: 10, cm: 175, idade: 30, sexo: 'm', atividade: 'leve', objetivo: 'manter' }), null);
  assert.deepEqual(D.custo([{ alimento: 'arroz', gramas: 500, refeicao: 'almoco', dia: 'd1' }, { alimento: 'ovo', gramas: 50, refeicao: 'cafe', dia: 'd1' }], base), { valor: 3, semPreco: 1 });
  assert.equal(D.repetir([{ alimento: 'ovo', gramas: 50, refeicao: 'cafe', dia: 'd1' }], 'd1', 'd2')[0].dia, 'd2');
});

test('base TACO e busca sem acento', async () => {
  const { TACO } = await import('../../src/blocos/habitos/taco.ts');
  const base = D.deTaco(TACO);
  assert.ok(base.length > 500);
  const [b] = D.buscarAlimento(base, 'banana prata');
  assert.equal(b.nome, 'Banana, prata, crua');
  assert.equal(b.kcal, 98);
  assert.equal(D.buscarAlimento(base, 'feijao carioca cozido')[0].kcal, 76);
});
