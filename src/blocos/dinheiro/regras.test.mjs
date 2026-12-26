// Testes das regras do dinheiro (frente 04). Rodar:
// node --experimental-strip-types --import ./src/blocos/tarefas/carregar-ts.mjs --test src/blocos/dinheiro/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from './regras.ts';

const conta = (x = {}) => ({ ...D.novaConta('2026-10'), nome: 'Luz', valor: 10000, dia: 10, ...x });
const gasto = (x = {}) => ({ ...D.novoGasto('2026-12-05'), nome: 'Almoço', valor: 3000, tipo: 'restaurante', ...x });
const dados = (x = {}) => ({ ...D.VAZIO04(), ...x });

test('valores: ler e mostrar', () => {
  assert.equal(D.lerValor('1.234,56'), 123456);
  assert.equal(D.lerValor('80'), 8000);
  assert.equal(D.lerValor('R$ 12,5'), 1250);
  assert.equal(D.lerValor('4.000'), 400000);
  assert.equal(D.lerValor('12.50'), 1250);
  assert.equal(D.lerValor('abc'), null);
  assert.equal(D.reais(124000), 'R$\u00a01.240');
  assert.equal(D.reais(123456), 'R$\u00a01.234,56');
  assert.equal(D.noCampo(123456), '1234,56');
});

test('meses: somar e dia no mês curto', () => {
  assert.equal(D.somarMeses('2026-12', 1), '2027-01');
  assert.equal(D.somarMeses('2026-01', -1), '2025-12');
  assert.equal(D.diaNoMes('2027-02', 31), '2027-02-28');
  assert.equal(D.mesesEntre('2026-11', '2027-02'), 3);
});

test('contas: vale no mês, parcelas e troca de valor', () => {
  const c = conta({ repete: { parcelas: 3 }, inicio: '2026-11' });
  assert.ok(D.valeNoMes(c, '2027-01'));
  assert.ok(!D.valeNoMes(c, '2027-02'));
  assert.equal(D.parcelaDoMes(c, '2026-12'), '2/3');
  const t = D.mudarValor(conta(), 15000, '2026-12');
  assert.equal(D.valorNoMes(t, '2026-11'), 10000);
  assert.equal(D.valorNoMes(t, '2026-12'), 15000);
  assert.equal(D.valorNoMes(t, '2027-03'), 15000);
});

test('atrasadas seguem até pagar e deixar no mês para de seguir', () => {
  const c = conta();
  const d = dados({ contas: [c] });
  const atr = D.atrasadas(d, '2026-12-20');
  assert.deepEqual(atr.map(x => x.mes), ['2026-10', '2026-11', '2026-12']);
  const paga = D.pagar(D.deixarNoMes(c, '2026-10'), '2026-11', 10000, '2026-11-10');
  assert.deepEqual(D.atrasadas(dados({ contas: [paga] }), '2026-12-20').map(x => x.mes), ['2026-12']);
  assert.equal(D.faltaPagar(dados({ contas: [paga] }), '2026-12', '2026-12-20').total, 10000);
  assert.equal(D.estadoDaConta(D.contaNoMes(paga, '2026-12', []), '2026-12-09'), 'vence amanhã');
});

test('fatura do cartão: fecha 7 dias antes ou no dia escrito; não conta duas vezes', () => {
  const cartao = conta({ nome: 'Cartão', tipo: 'cartao', valor: null, dia: 15 });
  assert.equal(D.mesDaFatura(cartao, '2026-12-08'), '2026-12');
  assert.equal(D.mesDaFatura(cartao, '2026-12-09'), '2027-01');
  const comFecha = { ...cartao, fecha: 5 };
  assert.equal(D.mesDaFatura(comFecha, '2026-12-05'), '2026-12');
  assert.equal(D.mesDaFatura(comFecha, '2026-12-06'), '2027-01');
  const g = gasto({ forma: 'cartao', cartao: cartao.id, dia: '2026-12-02', valor: 20000 });
  const d = dados({ contas: [D.pagar(cartao, '2026-12', 20000, '2026-12-15')], gastos: [g] });
  assert.equal(D.contaNoMes(cartao, '2026-12', [g]).valor, 20000);
  assert.equal(D.soma(D.saiuPorTipo(d, '2026-12')), 20000); // o gasto conta pelo tipo; a fatura não soma de novo
});

test('parcelar: centavos na primeira e o último dia no mês curto', () => {
  const ps = D.parcelar(gasto({ nome: 'Tênis', valor: 10000, dia: '2027-01-31' }), 3);
  assert.deepEqual(ps.map(p => p.valor), [3334, 3333, 3333]);
  assert.deepEqual(ps.map(p => p.dia), ['2027-01-31', '2027-02-28', '2027-03-31']);
  assert.equal(ps[1].nome, 'Tênis (2/3)');
  const c = D.comprasParceladas(ps, '2027-02-10');
  assert.equal(c[0].pagas, 1);
  assert.equal(c[0].falta, 6666);
});

test('renda: certa mais o que caiu; prevista pela média das que variam', () => {
  const sal = { id: 's', nome: 'Salário', valor: 500000, dia: 5, inicio: '2026-01', fim: null, atualizado: 0 };
  const freela = { id: 'f', nome: 'Freela', valor: null, dia: null, inicio: '2026-01', fim: null, atualizado: 0 };
  const e = (dia, valor) => ({ id: dia, nome: 'Freela', valor, dia, fonte: 'f', atualizado: 0 });
  const d = dados({ fontes: [sal, freela], entradas: [e('2026-10-10', 100000), e('2026-11-10', 200000)] });
  assert.equal(D.rendaDoMes(d, '2026-11'), 700000);
  assert.equal(D.rendaPrevista(d, '2026-12'), 650000);
});

test('dívidas: ordem, mínima de 3% e data de ficar livre', () => {
  const a = { id: 'a', nome: 'Cartão', saldo: 100000, desde: '2026-12-01', juros: 10, minima: 15000, dia: 10, pagamentos: [], atualizado: 0 };
  const b = { id: 'b', nome: 'Loja', saldo: 50000, desde: '2026-12-01', juros: 2, minima: null, dia: 10, pagamentos: [], atualizado: 0 };
  assert.equal(D.minimaDa(b), 2000);
  assert.deepEqual(D.ordenar([a, b], 'juros').map(x => x.id), ['a', 'b']);
  assert.deepEqual(D.ordenar([a, b], 'menor').map(x => x.id), ['b', 'a']);
  const s = D.simular([a, b], 30000, 'juros');
  assert.ok(s.meses > 0 && s.meses < 12);
  assert.ok(s.quando.a < s.quando.b);
  assert.equal(D.simular([{ ...a, minima: 5000 }], 5000, 'juros').meses, null);
  assert.ok(D.nuncaAcaba({ ...a, minima: 9000 }));
  const pausada = D.simular([a, b], 30000, 'juros', true);
  assert.ok(pausada.meses >= s.meses);
});

test('quitei só para a dívida vista com saldo', () => {
  const x = { id: 'a', nome: 'Cartão', saldo: 1000, desde: '2026-12-01', juros: null, minima: null, dia: null, pagamentos: [{ dia: '2026-12-02', valor: 1000 }], atualizado: 0 };
  assert.equal(D.paraQuitei(dados({ dividas: [x] })).length, 0);
  assert.equal(D.paraQuitei(dados({ dividas: [x], plano: { ...D.planoVazio(), abertas: ['a'] } })).length, 1);
});

test('imprevisto: metade do que sobra nos desejos, depois a reserva', () => {
  const plano = { ...D.planoVazio(), limites: { lazer: 40000, restaurante: 20000, mercado: 80000 } };
  const reserva = { id: 'r', nome: 'Reserva', alvo: 600000, prazo: null, reserva: true, lancamentos: [{ dia: '2026-11-01', valor: 50000 }], criado: '2026-11-01', atualizado: 0 };
  const d = dados({ plano, objetivos: [reserva] });
  const r = D.deOndeTirar(d, 60000, '2026-12');
  assert.deepEqual(r.fontes, [{ tipo: 'limite', k: 'lazer', valor: 20000 }, { tipo: 'limite', k: 'restaurante', valor: 10000 }, { tipo: 'reserva', valor: 30000 }]);
  assert.equal(r.cobre, 60000);
});

test('virada: o que passou sobe e o que sobrou cobre; o total não muda', () => {
  const plano = { ...D.planoVazio(), limites: { lazer: 20000, restaurante: 40000 } };
  const d = dados({ plano, gastos: [gasto({ tipo: 'lazer', valor: 28000, dia: '2026-11-03' }), gasto({ tipo: 'restaurante', valor: 10000, dia: '2026-11-04' })] });
  const n = D.virada(d, '2026-11');
  assert.equal(n.lazer, 30000);
  assert.equal(n.restaurante, 30000);
  assert.equal(n.lazer + n.restaurante, 60000);
});

test('próximo passo: dívida, depois reserva, depois limites', () => {
  const c = conta({ inicio: '2026-12' });
  const x = { id: 'a', nome: 'Cartão', saldo: 1000, desde: '2026-12-01', juros: null, minima: null, dia: null, pagamentos: [], atualizado: 0 };
  assert.equal(D.proximoPasso(dados({ contas: [c], dividas: [x] }), '2026-12-05').etapa, 1);
  assert.equal(D.proximoPasso(dados({ contas: [c] }), '2026-12-05').etapa, 2);
});

test('Hoje: a conta que vence hoje e uma linha só para as atrasadas', () => {
  const d = dados({ contas: [conta({ dia: 20 }), conta({ nome: 'Água', dia: 5, inicio: '2026-12' })] });
  const h = D.noHoje(d, '2026-12-20');
  assert.equal(h[0].titulo, 'Pagar Luz');
  assert.ok(h[0].marcavel);
  assert.equal(h.at(-1).titulo, '3 contas atrasadas');
});

test('tipo pelo nome', () => {
  assert.equal(D.tipoPeloNome('Uber pro trabalho'), 'transporte');
  assert.equal(D.tipoPeloNome('Conta de luz'), 'contas');
  assert.equal(D.tipoPeloNome('Netflix'), 'assinaturas');
  assert.equal(D.tipoPeloNome('Presente da Ana'), 'compras');
});

test('virada não tira mais do que a folga real; a sobra desconta o pago de dívida', () => {
  const plano = { ...D.planoVazio(), limites: { lazer: 10000, restaurante: 3000 } };
  const n = D.virada(dados({ plano, gastos: [gasto({ tipo: 'lazer', valor: 15000, dia: '2026-11-03' })] }), '2026-11');
  assert.ok(n.restaurante >= 0);
  assert.equal(n.lazer + n.restaurante, 13000);
  const sal = { id: 's', nome: 'Salário', valor: 500000, dia: 5, inicio: '2026-01', fim: null, atualizado: 0 };
  const x = { id: 'a', nome: 'Cartão', saldo: 100000, desde: '2026-12-01', juros: null, minima: null, dia: null, pagamentos: [{ dia: '2026-12-02', valor: 50000 }], atualizado: 0 };
  assert.equal(D.resumoDoMes(dados({ fontes: [sal], dividas: [x] }), '2026-12', '2026-12-10').sobra, 450000);
});
