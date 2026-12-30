// A conta da Roda da Vida (src/dados/roda.ts): os casos que podem errar (Marcel, 30/12/2026: "minha preocupação é o sistema
// mapear errado as pontuações e evolução das áreas"). Rode com: node --import ./testes/ts.mjs --test src/dados/roda.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roda, numero, faltam, deOndeVeio, PONTOS_POR_UM } from './roda.ts';

const area = (id, notas) => ({ id, nome: id, cor: 'a1', criada: 0, atualizado: 0, ...(notas ? { notas } : {}) });
const plano = (id, areaId, habitos = 1, extra = {}) => ({
  id, nome: id, objetivo: id, semanas: 8, inicio: '2026-10-01', status: 'ativo', area: areaId,
  habitos: Array.from({ length: habitos }, (_, i) => ({ id: 'h' + i, nome: 'h' + i, alvo: null, dias: [0, 1, 2, 3, 4, 5, 6], hora: null })),
  tarefas: [], rotina: [], dicas: [], atualizado: 0, ...extra,
});
const dia = (n) => { const d = new Date('2026-10-01T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// marca os hábitos de um plano por N dias seguidos
const marcar = (feitos, p, dias, habitos = 1) => { for (let i = 0; i < dias; i++) for (let h = 0; h < habitos; h++) feitos[`h:${dia(i)}:${p}:h${h}`] = Date.parse(dia(i)); return feitos; };
const HOJE = dia(70);

test('sem nota, começa em 0 e sobe 1 a cada 30 passos', () => {
  const f = marcar({}, 'p', 30);
  const [x] = roda([area('a')], [plano('p', 'a')], f, HOJE);
  assert.equal(x.base, 0);
  assert.equal(numero(x), 1);
  assert.equal(faltam(x), PONTOS_POR_UM);
});

test('com nota, a nota é a base e só o que vem depois dela soma', () => {
  const f = marcar({}, 'p', 60); // 30 antes da nota, 30 depois
  const [x] = roda([area('a', [{ dia: dia(29), nota: 4 }])], [plano('p', 'a')], f, HOJE);
  assert.equal(x.base, 4);
  assert.equal(numero(x), 5);
});

test('nota nova substitui a base: a pessoa corrige quando faz muito e a vida não melhora', () => {
  const f = marcar({}, 'p', 60);
  const [x] = roda([area('a', [{ dia: dia(0), nota: 4 }, { dia: dia(59), nota: 3 }])], [plano('p', 'a')], f, HOJE);
  assert.equal(numero(x), 3);
});

test('dez hábitos fáceis não valem mais que três: teto de 3 por objetivo por dia', () => {
  const f = marcar({}, 'p', 10, 10);
  const [x] = roda([area('a')], [plano('p', 'a', 10)], f, HOJE);
  assert.equal(x.valor, (10 * 3) / PONTOS_POR_UM);
});

test('o mesmo passo conta numa área só, a do objetivo', () => {
  const f = marcar({}, 'p', 30);
  const [a, b] = roda([area('a'), area('b')], [plano('p', 'a')], f, HOJE);
  assert.equal(numero(a), 1);
  assert.equal(b.valor, 0);
});

test('mudar o objetivo de área leva os pontos junto', () => {
  const f = marcar({}, 'p', 30);
  const [a, b] = roda([area('a'), area('b')], [plano('p', 'b')], f, HOJE);
  assert.equal(a.valor, 0);
  assert.equal(numero(b), 1);
});

test('desmarcar ou apagar o objetivo tira o que ele somou', () => {
  const f = marcar({}, 'p', 30);
  delete f[`h:${dia(0)}:p:h0`];
  const [x] = roda([area('a')], [plano('p', 'a')], f, HOJE);
  assert.equal(numero(x), 0);
  const [y] = roda([area('a')], [], marcar({}, 'p', 30), HOJE);
  assert.equal(y.valor, 0);
});

test('a proposta que a pessoa não começou não conta', () => {
  const [x] = roda([area('a')], [plano('p', 'a', 1, { status: 'proposta' })], marcar({}, 'p', 30), HOJE);
  assert.equal(x.valor, 0);
});

test('parar não faz descer: dias sem passo não tiram nada', () => {
  const f = marcar({}, 'p', 30);
  const [x] = roda([area('a')], [plano('p', 'a')], f, dia(400));
  assert.equal(numero(x), 1);
});

test('etapa com "cheguei" vale 5 e plano terminado vale 10, fora do teto', () => {
  const p = plano('p', 'a', 0, { status: 'concluido', atualizado: Date.parse(dia(20)), etapas: [{ nome: 'e', cheguei: 'x', semanas: 2, chegou: dia(10) }] });
  const [x] = roda([area('a')], [p], {}, HOJE);
  assert.equal(x.valor, 15 / PONTOS_POR_UM);
});

test('nunca passa de 10', () => {
  const [x] = roda([area('a', [{ dia: dia(-1), nota: 9 }])], [plano('p', 'a', 3)], marcar({}, 'p', 60, 3), HOJE);
  assert.equal(x.valor, 10);
});

test('de onde veio: o total de cada objetivo, do maior para o menor', () => {
  const f = { ...marcar({}, 'p', 20), ...marcar({}, 'q', 5) };
  const v = deOndeVeio(area('a'), [plano('p', 'a'), plano('q', 'a')], f);
  assert.deepEqual(v.map(x => [x.plano.id, x.pontos]), [['p', 20], ['q', 5]]);
});

test('subiu: só quando passou de número nos últimos 7 dias', () => {
  const f = marcar({}, 'p', 31); // o 30º passo cai no dia 29
  assert.equal(roda([area('a')], [plano('p', 'a')], f, dia(31))[0].subiu, true);
  assert.equal(roda([area('a')], [plano('p', 'a')], f, dia(45))[0].subiu, false);
});

test('projeto antigo que virou objetivo já terminado não soma no dia da conversão', async () => {
  const P = await import('../blocos/projetos/regras.ts');
  let pr = P.novo('Pintar o quarto', ['Comprar tinta', 'Pintar'], { area: 'casa' });
  for (const e of pr.etapas) pr = P.marcarEtapa(pr, e.id, '2026-12-01');
  const o = P.paraObjetivo(pr, '2026-12-30');
  const area = { id: 'casa', nome: 'Casa', cor: 'a1', criada: 0, atualizado: 0, notas: [{ dia: '2026-12-20', nota: 6 }] };
  const [x] = roda([area], [o], {}, '2026-12-30');
  assert.equal(x.valor, 6); // as etapas e o "terminado" são de 01/12, antes da nota
});
