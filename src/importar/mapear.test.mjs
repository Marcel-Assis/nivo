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

/* 27/12/2026: cada tipo do Homya chega como a pessoa usava, para continuar de onde parou (formatos de src/dados/regras/habitos/ do homya-app) */
test('cada tipo do Homya: treino, estudo, sono, parar de, peso, leitura, ciclo e os que não viram hábito', () => {
  const p = {
    formato: 'homya.levar-para-nivo', versao: 1,
    itens: {
      habitos: [
        { id: U(101), title: 'Treino', kind: 'gym', target: 3, unit: 'treinos', period: 'week', status: 'active',
          cfg: { rest: 90, ex: [{ id: 'e1', n: 'Agachamento' }, { id: 'e2', n: 'Supino' }, { id: 'e3', n: 'Remada' }],
            plan: [{ id: 'p1', n: 'Pernas', wd: [1, 4], ex: ['e1'] }, { id: 'p2', n: 'Superiores', wd: [2], ex: ['e2', 'e3'] }] } },
        { id: U(102), title: 'Estudar', kind: 'study', target: 2, unit: 'h', period: 'day', status: 'active' },
        { id: U(103), title: 'Dormir', kind: 'sleep', target: 8, unit: 'h', period: 'week', status: 'active', sleep: { mode: 'hours', bed: '23:00', wake: '07:00', days: [1, 2, 3, 4, 5] } },
        { id: U(104), title: 'Parar de fumar', kind: 'quit', target: 30, unit: 'dias', period: null, status: 'active', cfg: { since: '2026-11-01' } },
        { id: U(105), title: 'Peso', kind: 'number', target: 75, unit: 'kg', period: 'week', status: 'active' },
        { id: U(106), title: 'Ler', kind: 'read', target: 20, unit: 'páginas', period: 'day', status: 'active', cfg: { cur: 'b1', books: [{ id: 'b1', t: 'Duna', n: 600, at: 120 }] } },
        { id: U(107), title: 'Ciclo', kind: 'cycle', target: 28, unit: 'dias', status: 'active' },
        { id: U(108), title: 'Humor', kind: 'mood', period: 'week', status: 'active' },
        { id: U(109), title: 'Rotina', kind: 'rotina', status: 'active' },
        { id: U(110), title: 'Correr', kind: 'run', target: 3, unit: 'dias', period: 'week', status: 'active' },
      ],
      registros: [
        { id: U(201), goal_id: U(101), on_day: '2026-12-21', amount: 40, note: 'e1|3|10' },
        { id: U(202), goal_id: U(101), on_day: '2026-12-24', amount: 45, note: 'e1|3|10', info: { s: [[40, 10], [45, 8], [45, 8]] } },
        { id: U(203), goal_id: U(101), on_day: '2026-12-23', amount: 0, note: '@p2' },
        { id: U(204), goal_id: U(102), on_day: '2026-12-20', amount: 50, note: 'm1' },
        { id: U(205), goal_id: U(102), on_day: '2026-12-20', amount: 80, note: 'm2' },
        { id: U(206), goal_id: U(103), on_day: '2026-12-22', amount: 7.5, note: '23:30|07:00' },
        { id: U(207), goal_id: U(104), on_day: '2026-11-13', amount: 1 },
        { id: U(208), goal_id: U(105), on_day: '2026-12-01', amount: 80 },
        { id: U(209), goal_id: U(105), on_day: '2026-12-15', amount: 78.5 },
        { id: U(210), goal_id: U(107), on_day: '2026-11-28', amount: 2 },
        { id: U(211), goal_id: U(107), on_day: '2026-11-29', amount: 1 },
        { id: U(212), goal_id: U(107), on_day: '2026-12-26', amount: 3 },
        { id: U(213), goal_id: U(108), on_day: '2026-12-20', amount: 4 },
        { id: U(214), goal_id: U(110), on_day: '2026-12-22', amount: 5, note: '30' },
      ],
    },
  };
  const { itens } = limparPacote(p);
  const t = mapear(itens, [], '2026-12-27', 1000);
  const hs = Object.fromEntries(t.planos.flatMap(pl => pl.habitos.map(h => [h.nome, { ...h, plano: pl.id }])));
  const k = (nome, d) => `h:${d}:${hs[nome].plano}:${hs[nome].id}`;
  /* humor, rotina e ciclo não viram hábito */
  assert.deepEqual(Object.keys(hs).sort(), ['Correr', 'Dormir', 'Estudar', 'Ler', 'Parar de fumar', 'Peso', 'Treino']);
  /* treino: os dias das fichas, o dia com peso 0 conta, e as fichas com a última carga numa anotação da área Saúde */
  assert.deepEqual(hs.Treino.dias, [1, 2, 4]);
  assert.equal(hs.Treino.alvo, '3 treinos por semana');
  assert.ok(k('Treino', '2026-12-23') in t.feitos && k('Treino', '2026-12-21') in t.feitos);
  /* as fichas e as séries chegam na página do treino */
  const tr = t.extras[`${hs.Treino.plano}:${hs.Treino.id}`];
  assert.equal(tr.tipo, 'gym');
  assert.equal(hs.Treino.tipo, 'gym');
  const treino = JSON.parse(tr.treino);
  assert.deepEqual(treino.fichas.map(f => [f.nome, f.dias, f.ex]), [['Pernas', [1, 4], ['e1']], ['Superiores', [2], ['e2', 'e3']]]);
  assert.equal(treino.descanso, 90);
  assert.deepEqual(JSON.parse(tr.series), [
    { dia: '2026-12-21', ex: 'e1', s: [{ kg: 40, r: 10 }, { kg: 40, r: 10 }, { kg: 40, r: 10 }] },
    { dia: '2026-12-24', ex: 'e1', s: [{ kg: 40, r: 10 }, { kg: 45, r: 8 }, { kg: 45, r: 8 }] },
  ]);
  assert.ok(!t.notas.length);
  /* estudo: o alvo em horas vira minutos, e os minutos do dia somam */
  assert.deepEqual(hs.Estudar.medida, { unidade: 'min', alvo: 120, passo: 25 });
  assert.equal(t.registros[k('Estudar', '2026-12-20')], 130);
  assert.ok(k('Estudar', '2026-12-20') in t.feitos);
  /* sono: horas por noite, os dias e o horário */
  assert.deepEqual(hs.Dormir.medida, { unidade: 'h', alvo: 8, passo: 0.5 });
  assert.equal(hs.Dormir.alvo, null);
  assert.deepEqual(hs.Dormir.dias, [1, 2, 3, 4, 5]);
  assert.equal(t.registros[k('Dormir', '2026-12-22')], 7.5);
  assert.deepEqual(t.extras[`${hs.Dormir.plano}:${hs.Dormir.id}`], { dormiu: '23:00', acordou: '07:00' });
  /* parar de: a recaída não é dia feito; os dias sem contam desde o dia em que parou */
  assert.equal(hs['Parar de fumar'].tipo, 'quit');
  assert.equal(hs['Parar de fumar'].alvo, 'meta de 30 dias');
  assert.ok(!(k('Parar de fumar', '2026-11-13') in t.feitos));
  const pq = t.extras[`${hs['Parar de fumar'].plano}:${hs['Parar de fumar'].id}`];
  assert.deepEqual(JSON.parse(pq.parar), { desde: '2026-11-01', vezes: ['2026-11-13'] });
  /* peso: os pesos anotados, sem dia feito */
  assert.equal(hs.Peso.tipo, 'numero');
  assert.equal(hs.Peso.medida, null);
  const pp = t.extras[`${hs.Peso.plano}:${hs.Peso.id}`];
  assert.deepEqual(JSON.parse(pp.pesos), [{ dia: '2026-12-01', valor: 80 }, { dia: '2026-12-15', valor: 78.5 }]);
  assert.ok(!Object.keys(t.feitos).some(x => x.endsWith(hs.Peso.id)));
  /* leitura: o livro de agora e onde parou */
  assert.deepEqual(t.extras[`${hs.Ler.plano}:${hs.Ler.id}`], { total: '600', lidas: '120' });
  /* ciclo: os começos e os fins (o de hoje ainda sem fim) */
  assert.deepEqual(JSON.parse(t.extras.ciclo.dados), { inicios: ['2026-11-28', '2026-12-26'], fins: { '2026-11-28': '2026-11-29' } });
  /* corrida por dias: marca o dia */
  assert.ok(k('Correr', '2026-12-22') in t.feitos);
  assert.equal(hs.Correr.alvo, '3 dias por semana');
});
