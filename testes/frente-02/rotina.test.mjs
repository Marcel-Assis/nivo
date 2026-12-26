import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRONTAS, diaDeTrabalho, trocarEscala, escalaNoDia, trocarDias, desfazerDia, proximasFolgas, horasNoPeriodo, turnosQueGiram, frase } from '../../src/blocos/rotina/escala.ts';
import { rotinaDoDia, janelasLivres, ROTINA_INICIAL } from '../../src/blocos/rotina/dias.ts';

const noite = { id: 'n', nome: 'Plantão', inicio: '19:00', fim: '07:00' };
const dia = { id: 'd', nome: 'Plantão', inicio: '07:00', fim: '19:00' };
const pronta = id => PRONTAS.find(p => p.id === id);

test('12x36: um dia sim, um dia não, e para trás também', () => {
  const h = [{ desde: '2026-01-01', escala: pronta('12x36').montar('2026-12-01', dia) }];
  const t = d => !!diaDeTrabalho(h, {}, d).turno;
  assert.deepEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-31', '2026-11-30'].map(t), [true, false, true, true, false]);
});

test('plantão noturno vira a noite e o dia seguinte é saída do plantão', () => {
  const h = [{ desde: '2026-01-01', escala: pronta('12x36').montar('2026-12-01', noite) }];
  const a = diaDeTrabalho(h, {}, '2026-12-01'), b = diaDeTrabalho(h, {}, '2026-12-02');
  assert.equal(a.vira, true);
  assert.equal(b.turno, null);
  assert.equal(b.saidaDaNoite, true);
  assert.equal(frase(b), 'Folga, saindo do plantão');
  assert.equal(frase(a), 'Plantão, das 19:00 às 07:00 do dia seguinte');
});

test('6x1 e semana fixa', () => {
  const h = [{ desde: '2026-01-01', escala: pronta('6x1').montar('2026-12-07', dia) }];
  assert.equal(diaDeTrabalho(h, {}, '2026-12-13').turno, null); // 7º dia
  assert.ok(diaDeTrabalho(h, {}, '2026-12-14').turno);
  const s = [{ desde: '2026-01-01', escala: pronta('5x2').montar('', dia) }];
  assert.equal(diaDeTrabalho(s, {}, '2026-12-26').turno, null); // sábado
  assert.ok(diaDeTrabalho(s, {}, '2026-12-28').turno); // segunda
});

test('trocar a escala não muda o passado', () => {
  let h = [{ desde: '2026-01-01', escala: pronta('5x2').montar('', dia) }];
  h = trocarEscala(h, '2026-12-20', pronta('12x36').montar('2026-12-20', dia));
  assert.equal(escalaNoDia(h, '2026-12-19').tipo, 'semana');
  assert.equal(escalaNoDia(h, '2026-12-20').tipo, 'ciclo');
  assert.equal(diaDeTrabalho(h, {}, '2026-12-18').turno?.id, 'd'); // sexta antiga continua dia de trabalho
  assert.equal(escalaNoDia(h, '2025-12-31'), null);
});

test('mudar um dia: folga extra, trocar dois dias, atrasar e desfazer', () => {
  const h = [{ desde: '2026-01-01', escala: pronta('12x36').montar('2026-12-01', dia) }];
  assert.equal(diaDeTrabalho(h, { '2026-12-01': { tipo: 'folga' } }, '2026-12-01').turno, null);
  let m = trocarDias({}, '2026-12-01', '2026-12-02');
  assert.equal(diaDeTrabalho(h, m, '2026-12-01').turno, null);
  assert.ok(diaDeTrabalho(h, m, '2026-12-02').turno);
  m = desfazerDia(m, '2026-12-02');
  assert.deepEqual(m, {});
  const at = diaDeTrabalho(h, { '2026-12-03': { tipo: 'atrasar', minutos: 90 } }, '2026-12-03').turno;
  assert.deepEqual([at.inicio, at.fim], ['08:30', '20:30']);
});

test('próximas folgas e horas da semana', () => {
  const h = [{ desde: '2026-01-01', escala: pronta('12x36').montar('2026-12-01', dia) }];
  assert.deepEqual(proximasFolgas(h, {}, '2026-12-01', 2), ['2026-12-02', '2026-12-04']);
  assert.equal(horasNoPeriodo(h, {}, '2026-12-01', 7), 48);
});

test('turnos que giram: 2 manhãs, 2 noites, 2 folgas', () => {
  const m = { id: 'm', nome: 'Manhã', inicio: '06:00', fim: '14:00' };
  const e = turnosQueGiram('Giro', '2026-12-01', [{ turno: m, dias: 2 }, { turno: noite, dias: 2 }, { turno: null, dias: 2 }]);
  const h = [{ desde: '2026-01-01', escala: e }];
  const ids = [0, 1, 2, 3, 4, 5, 6].map(i => diaDeTrabalho(h, {}, `2026-12-0${i + 1}`).turno?.id ?? '-');
  assert.deepEqual(ids, ['m', 'm', 'n', 'n', '-', '-', 'm']);
});

test('rotina do dia segue a escala e acha os buracos livres', () => {
  const c = { tipos: ROTINA_INICIAL, escalas: [{ desde: '2026-01-01', escala: pronta('5x2').montar('', dia) }], mudancas: {}, trabalho: 'util', folga: 'folga', saidaDaNoite: 'descanso' };
  const r = rotinaDoDia(c, '2026-12-28');
  assert.equal(r.tipo.id, 'util');
  assert.deepEqual(r.blocos.map(b => [b.hora, b.fim]), [['07:00', '19:00']]); // o turno do dia manda no bloco do trabalho
  assert.deepEqual(janelasLivres(r, 45), [{ inicio: '19:00', fim: '23:00', minutos: 240 }]); // 06:30 → 07:00 tem só 30 min
  assert.equal(janelasLivres(r).length, 2);
  assert.equal(rotinaDoDia(c, '2026-12-27').tipo.id, 'folga');
  assert.equal(rotinaDoDia({ ...c, porDia: { '2026-12-27': 'util' } }, '2026-12-27').tipo.id, 'util');
});

test('buraco livre não passa da hora de dormir', () => {
  const tipos = [{ id: 'p', nome: 'Plantão', acordar: '09:00', dormir: '17:00', blocos: [] }];
  const noite = { id: 'n', nome: 'Plantão', inicio: '19:00', fim: '07:00' };
  const c = { tipos, escalas: [{ desde: '2026-01-01', escala: { tipo: 'semana', dias: [0, 1, 2, 3, 4, 5, 6], turno: noite } }], mudancas: {}, trabalho: 'p' };
  assert.deepEqual(janelasLivres(rotinaDoDia(c, '2026-12-28')), [{ inicio: '09:00', fim: '17:00', minutos: 480 }]);
});
