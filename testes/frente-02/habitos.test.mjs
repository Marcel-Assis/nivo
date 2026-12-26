import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../../src/blocos/habitos/tipos.ts';

test('os tipos têm os nomes do Homya e o desconhecido vira hábito', () => {
  for (const t of ['water', 'sleep', 'read', 'gym', 'run', 'study', 'steps', 'quit', 'cycle', 'habit', 'rotina']) assert.equal(H.tipoValido(t), t);
  assert.equal(H.tipoValido('mood'), 'habit');
  assert.equal(H.tipoValido('fast'), 'fast');
  assert.equal(H.fimDoJejum('20:00', 16), '12:00');
  assert.equal(H.horasDeJejum('20:00', '08:30'), 12.5);
});
test('água pelo peso', () => {
  assert.equal(H.aguaPeloPeso(70), 2500);
  assert.equal(H.aguaPeloPeso(200), 6000);
  assert.equal(H.aguaPeloPeso(10), null);
  assert.equal(H.coposQueFaltam(1500, 2500), 4);
});
test('sono passa da meia-noite', () => {
  assert.equal(H.horasDeSono('23:30', '07:00'), 7.5);
  assert.equal(H.horaDeDeitar('06:00', 8), '22:00');
});
test('corrida: tempo e ritmo', () => {
  assert.equal(H.lerTempo('1h05'), 65);
  assert.equal(H.lerTempo('32:30'), 32.5);
  assert.equal(H.ritmoTexto(27.5, 5), '5:30 por km');
  assert.equal(H.tempoTexto(65), '1:05:00');
});
test('leitura, pomodoro e treino', () => {
  assert.equal(H.paginasPorDia(300, 100, 10), 20);
  assert.deepEqual(H.pomodoro(4).map(f => f.tipo), ['foco', 'pausa', 'foco', 'pausa', 'foco', 'pausa', 'foco']);
  assert.equal(H.pomodoro(5)[7].tipo, 'pausa longa');
  assert.equal(H.seriesTexto([[40, 10], [40, 10], [40, 10]]), '3×10 · 40 kg');
  assert.equal(H.seriesTexto([[40, 10], [40, 10], [40, 8]]), '10, 10, 8 · 40 kg');
  assert.equal(H.seriesTexto([[40, 10], [42.5, 8]]), '2 séries · até 42,5 kg');
});
test('parar de: dias sem, melhor marca guardada', () => {
  const p = H.registrarVez({ desde: '2026-12-01', vezes: [] }, '2026-12-11');
  const r = H.diasSem(p, '2026-12-14');
  assert.equal(r.agora, 3);
  assert.equal(r.melhor, 10);
});
test('peso pela média de 7 dias e ciclo', () => {
  const l = [{ dia: '2026-12-01', valor: 80 }, { dia: '2026-12-10', valor: 79 }, { dia: '2026-12-12', valor: 78 }];
  assert.equal(H.mediaDe7(l, '2026-12-12'), 78.5);
  assert.equal(H.variacao(l, '2026-12-12').desdeOComeco, -1.5);
  const c = H.previsaoDoCiclo(['2026-10-01', '2026-10-29', '2026-11-28']);
  assert.equal(c.ciclo, 29);
  assert.equal(c.proximo, '2026-12-27');
});
