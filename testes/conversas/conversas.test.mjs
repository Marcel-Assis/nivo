// Conversas como threads e a lista de planos (src/assistente/conversas.ts, src/dados/planos.ts).
// Rode: node --import ./testes/frente-02/ts.mjs --test testes/conversas/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aoApagar, comConversas, conversaDe, conversaDoPlano, lista, nomeCurto, resumoDoPlano, textoApagarConversa, versaoNova } from '../../src/assistente/conversas.ts';
import { estadoNaLista, porGrupo, textoApagarPlano } from '../../src/dados/planos.ts';

const plano = (o = {}) => ({ id: 'p1', nome: 'Correr 5 km', objetivo: '', semanas: 4, inicio: '2026-12-20', status: 'ativo', habitos: [], tarefas: [], rotina: [], dicas: [], atualizado: 0, ...o });

test('as conversas de antes viram conversas da lista, sem perder mensagem', () => {
  const d = {
    areas: [{ id: 'a1', nome: 'Saúde' }],
    conversa: [
      { id: '1', quem: 'eu', texto: 'oi' },
      { id: '2', quem: 'eu', texto: 'quero correr', area: 'a1' },
      { id: '3', quem: 'ia', texto: 'bora', area: 'a1' },
    ],
  };
  const r = comConversas(d);
  assert.equal(r.conversa.length, 3);
  assert.deepEqual(r.conversa.map(m => m.conversa), ['geral', 'area:a1', 'area:a1']);
  assert.deepEqual(r.conversas.map(c => c.nome).sort(), ['Conversa de Saúde', 'Conversa geral']);
  /* a falada por último fica em cima */
  assert.equal(lista(r.conversas, r.conversa)[0].nome, 'Conversa de Saúde');
  /* rodar de novo não muda nada */
  assert.equal(comConversas(r), r);
});

test('o nome curto sai do começo da frase', () => {
  assert.equal(nomeCurto('quero voltar a correr.'), 'Quero voltar a correr');
  assert.equal(nomeCurto('Preciso estudar para a prova de direito constitucional em março'), 'Preciso estudar para a prova de…');
  assert.equal(nomeCurto('   '), 'Conversa');
});

test('a conversa do plano e a lista só com as que têm mensagem', () => {
  const cs = [
    { id: 'c1', nome: 'a', plano: 'p1', criada: 1, atualizada: 1 },
    { id: 'c2', nome: 'b', plano: 'p1', criada: 2, atualizada: 5 },
    { id: 'c3', nome: 'c', criada: 3, atualizada: 9 },
  ];
  assert.equal(conversaDoPlano(cs, 'p1').id, 'c2');
  const ms = [{ id: 'm', quem: 'eu', texto: 'x', conversa: 'c2' }];
  assert.deepEqual(lista(cs, ms).map(c => c.id), ['c2']);
  assert.equal(conversaDe({ conversa: 'c9', area: 'a1' }), 'c9');
});

test('apagar uma conversa: somem as mensagens e as propostas; os planos começados ficam', () => {
  const ms = [
    { id: '1', quem: 'eu', texto: 'x', conversa: 'c1' },
    { id: '2', quem: 'ia', texto: 'y', conversa: 'c1', plano: 'pp' },
    { id: '3', quem: 'ia', texto: 'z', conversa: 'c1', plano: 'p1' },
    { id: '4', quem: 'eu', texto: 'w', conversa: 'c2' },
  ];
  const o = aoApagar('c1', ms, [plano(), plano({ id: 'pp', status: 'proposta' })]);
  assert.deepEqual(o, { mensagens: 3, propostas: ['pp'], comecados: 1 });
  assert.equal(
    textoApagarConversa(o),
    'Somem 3 mensagens e 1 objetivo proposto que você não começou. Ficam o objetivo que você começou nela, o que você criou por ela e o que o Nivo sabe de você.',
  );
});

test('a versão nova entra no lugar: mesmo id, área e o que já foi marcado', () => {
  const velho = plano({ area: 'a1', status: 'pausado', habitos: [{ id: 'h1', nome: 'Correr', dias: [1], alvo: null }], tarefas: [{ id: 't1', nome: 'Comprar tênis', dia: 0 }], juntar: undefined });
  const novo = plano({ id: 'pp', status: 'proposta', area: undefined, habitos: [{ id: 'hn', nome: 'correr ', dias: [1, 3], alvo: null }, { id: 'h2', nome: 'Alongar', dias: [2], alvo: null }], tarefas: [{ id: 'tn', nome: 'Outra', dia: 2 }] });
  const p = versaoNova(velho, novo, '2026-12-27');
  assert.equal(p.id, 'p1');
  assert.equal(p.area, 'a1');
  assert.equal(p.status, 'ativo');
  assert.equal(p.inicio, '2026-12-27');
  assert.deepEqual(p.habitos.map(h => h.id), ['h1', 'h2']);
  assert.deepEqual(p.tarefas.map(t => t.id), ['tn']);
});

test('o resumo do plano para o Nivo é curto', () => {
  const r = resumoDoPlano(plano({ habitos: Array.from({ length: 200 }, (_, i) => ({ id: String(i), nome: `Hábito ${i}`, dias: [1], alvo: null })) }), '2026-12-27');
  assert.ok(r.length <= 2500);
  assert.match(resumoDoPlano(plano(), '2026-12-27'), /"semanaAgora":2/);
});

test('todos os planos em grupos, sem propostas nem os avulsos', () => {
  const g = porGrupo([plano(), plano({ id: 'p2', status: 'concluido' }), plano({ id: 'x', status: 'proposta' }), plano({ id: 'avulsos' })], 'avulsos');
  assert.deepEqual(g.map(x => [x.titulo, x.planos.map(p => p.id)]), [['Andando', ['p1']], ['Terminados', ['p2']]]);
  assert.equal(estadoNaLista(plano(), '2026-12-27'), 'semana 2 de 4');
  assert.equal(estadoNaLista(plano({ status: 'pausado' }), '2026-12-27', 'Saúde'), 'Saúde');
});

test('apagar um plano diz o que some e o que fica', () => {
  const p = plano({ habitos: [{ id: 'h', nome: 'a', dias: [], alvo: null }], tarefas: [{ id: 't', nome: 'b', dia: 0 }, { id: 'u', nome: 'c', dia: 1 }], listas: [{ nome: 'L', itens: [] }] });
  assert.equal(
    textoApagarPlano(p, 5),
    'Somem o objetivo, 1 hábito, 2 tarefas e as 5 marcações que você fez nele, que saem da sua constância. Ficam as listas, anotações e compromissos que ele criou, a conversa dele e o que o Nivo sabe de você. Para guardar o que você fez, toque em Terminar.',
  );
});
