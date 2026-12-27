import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapear, resumo, habitoDe } from './mapear.ts';
import { limparPacote, linhasDoHomya } from '../../supabase/functions/homya-levar/limpar.ts';

const U = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const pacote = {
  formato: 'homya.levar-para-nivo', versao: 1, gerado_em: '2026-12-26T12:00:00Z',
  itens: {
    habitos: [
      { id: U(1), title: 'Beber água', kind: 'water', target: 2000, unit: 'ml', period: 'day', status: 'active', created_at: '2026-12-01T10:00:00Z', household_id: 'casa', created_by: 'x' },
      { id: U(2), title: 'Ler', kind: 'read', target: 10, unit: 'páginas', period: 'day', status: 'active', cfg: { wd: [1, 3, 5] }, created_at: '2026-12-10T10:00:00Z' },
      { id: U(3), title: 'Meditar', kind: 'habit', target: 3, period: 'week', status: 'active', created_at: '2026-12-10T10:00:00Z' },
      { id: U(4), title: 'Antigo', kind: 'habit', target: 1, period: 'day', status: 'done' },
    ],
    guardar: [{ id: U(9), title: 'Viagem', target: 3000, due: '2027-06-30', created_at: '2026-11-01T10:00:00Z' }],
    registros: [
      { id: U(20), goal_id: U(1), on_day: '2026-12-20', amount: 1500 },
      { id: U(21), goal_id: U(1), on_day: '2026-12-20', amount: 500 },
      { id: U(22), goal_id: U(3), on_day: '2026-12-21', amount: 1 },
      { id: U(23), goal_id: U(99), on_day: '2026-12-21', amount: 1 },
      { id: U(24), goal_id: U(9), on_day: '2026-12-05', amount: 250.5 },
    ],
    tarefas: [
      { id: U(30), title: 'Dentista', due_date: '2026-12-28', due_time: '14:30:00', status: 'open', subtasks: [{ t: 'ligar', d: true }, 'levar exame'] },
      { id: U(31), title: 'Correr', due_date: '2026-12-27', recurrence_days: [1, 3], status: 'open' },
      { id: U(32), title: '', status: 'open' },
    ],
    anotacoes: [{ id: U(40), body: 'Ideias\n- uma', folder: 'Casa', pinned: true, items: [{ t: 'pão' }] }],
    listas: [
      { id: U(50), list: 'Desejos', title: 'Fone', price: 199.9, link: 'https://x.com/fone' },
      { id: U(51), list: 'Desejos', title: 'Livro', link: 'javascript:alert(1)', done: true, done_at: '2026-12-02T12:00:00Z' },
    ],
    compromissos: [{ id: U(60), title: 'Aniversário', on_day: '2026-03-10', yearly: true, at_time: '19:00', alert: 60 }],
    contas: [{ id: U(70), title: 'Celular', amount: 50, household_id: 'casa' }],
    lista_de_compras_da_casa: [{ id: 'nunca' }],
  },
};

test('limpar: só as partes e os campos da seção 4, sem household_id', () => {
  const l = limparPacote(pacote);
  assert.equal(l.itens.habitos.length, 4);
  assert.ok(!('household_id' in l.itens.habitos[0]) && !('created_by' in l.itens.habitos[0]));
  assert.ok(!('household_id' in l.itens.contas[0]));
  assert.ok(!('lista_de_compras_da_casa' in l.itens));
  assert.equal(l.itens.registros.length, 4); // o registro de meta que não veio sai
  assert.throws(() => limparPacote({ formato: 'outro', versao: 1, itens: {} }));
  const linhas = linhasDoHomya(l, 'eu', 'agora');
  assert.ok(linhas.every(x => x.owner_id === 'eu' && x.id_origem));
});

test('mapear: hábitos em áreas, registros, itens da 03', () => {
  const { itens } = limparPacote(pacote);
  const estudo = { id: 'minha', nome: 'estudo', cor: 'a2', criada: 1, atualizado: 1 };
  const t = mapear(itens, [estudo], '2026-12-26', 1000);
  assert.deepEqual(t.areas.map(a => a.nome), ['Saúde', 'Hábitos', 'Dinheiro']); // Estudo já existia
  const ler = t.planos.find(p => p.area === 'minha');
  assert.equal(ler.habitos[0].nome, 'Ler');
  assert.deepEqual(ler.habitos[0].dias, [1, 3, 5]);
  const saude = t.planos.find(p => p.id === 'homya-saude-plano');
  assert.deepEqual(saude.habitos[0].medida, { unidade: 'ml', alvo: 2000, passo: 250 });
  assert.equal(saude.inicio, '2026-12-01');
  assert.equal(t.registros[`h:2026-12-20:homya-saude-plano:${U(1)}`], 2000);
  assert.ok(`h:2026-12-20:homya-saude-plano:${U(1)}` in t.feitos);
  assert.ok(`h:2026-12-21:homya-habitos-plano:${U(3)}` in t.feitos);
  assert.equal(t.planos.find(p => p.id === 'homya-habitos-plano').habitos[0].alvo, '3 vezes por semana');
  assert.ok(!t.planos.some(p => p.habitos.some(h => h.nome === 'Antigo')));
  assert.equal(t.tarefas.length, 2);
  assert.equal(t.tarefas[0].hora, '14:30');
  assert.deepEqual(t.tarefas[0].passos.map(p => [p.nome, p.feito]), [['ligar', true], ['levar exame', false]]);
  assert.deepEqual(t.tarefas[1].repetir, { tipo: 'semana', dias: [1, 3], cada: 1 });
  assert.equal(t.notas[0].pasta, 'Casa');
  assert.equal(t.listas.length, 1);
  assert.equal(t.listas[0].tipo, 'desejos');
  assert.equal(t.listas[0].itens[1].link, null);
  assert.ok(t.listas[0].id.length <= 40);
  assert.equal(t.compromissos[0].todoAno, true);
  assert.equal(t.compromissos[0].aviso, 60);
  const r = resumo(t, { contas: 1, guardar: 1 });
  assert.deepEqual(r.veio, ['3 hábitos', '2 tarefas', '1 anotação', '1 lista', '1 compromisso', '1 objetivo de juntar dinheiro']);
  assert.equal(r.dinheiro, 1);
  /* o objetivo de juntar vira plano na área Dinheiro, com o que foi guardado em centavos */
  const v = t.planos.find(p => p.juntar);
  assert.deepEqual(v.juntar, { alvo: 300000, ate: '2027-06', lancamentos: [{ dia: '2026-12-05', valor: 25050 }] });
  assert.equal(v.area, 'homya-dinheiro');
  assert.ok(t.areas.some(a => a.id === 'homya-dinheiro' && a.nome === 'Dinheiro'));
});

test('mapear de novo dá os mesmos ids (não duplica)', () => {
  const { itens } = limparPacote(pacote);
  const a = mapear(itens, [], '2026-12-26');
  const b = mapear(itens, a.areas, '2026-12-26');
  assert.deepEqual(a.planos.map(p => p.id), b.planos.map(p => p.id));
  assert.equal(b.areas.length, 0);
  assert.deepEqual(a.tarefas.map(x => x.id), b.tarefas.map(x => x.id));
});

test('hábito sem medida (treino) fica só de marcar', () => {
  assert.equal(habitoDe({ id: 'g', title: 'Treino', kind: 'gym', target: 3, period: 'week' }).medida, null);
});
