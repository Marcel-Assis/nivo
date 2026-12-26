import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosDoDia } from './lembretes.ts';
import * as T from './regras.ts';
import * as A from '../agenda/regras.ts';
import * as R from '../remedios/regras.ts';
import * as N from '../notas/regras.ts';

test('avisos do dia em ordem, com limite e remédio sempre', () => {
  const dia = '2026-12-26';
  const tarefas = [T.nova('Sem hora', { dia }), T.nova('Ligar', { dia, hora: '10:00' }), T.nova('Outro dia', { dia: '2026-12-27', hora: '10:00' })];
  const compromissos = [A.novo('Dentista', dia, { hora: '15:00', aviso: 30 }), A.novo('Exame', '2026-12-27', { hora: '08:00', aviso: 1440 })];
  const remedios = [R.novo('Vitamina D', ['07:00'], '2026-12-01')];
  const notas = [N.lembrar(N.nova({ titulo: 'Comprar presente' }), dia, '12:00')];
  const av = avisosDoDia(dia, { tarefas, compromissos, remedios, notas });
  assert.deepEqual(av.map(a => [a.hora, a.titulo]), [['07:00', 'Vitamina D'], ['08:00', 'Exame'], ['10:00', 'Ligar'], ['12:00', 'Comprar presente'], ['14:30', 'Dentista']]);
  assert.equal(av[1].texto, 'Amanhã às 8h');
  const pouco = avisosDoDia(dia, { tarefas, compromissos, remedios, notas }, 1);
  assert.deepEqual(pouco.map(a => a.titulo), ['Vitamina D', 'Exame']);
});
