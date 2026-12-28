import { assertEquals } from 'jsr:@std/assert@1';
import { desdeDoTexto, desdeQuando } from './datas.ts';

Deno.test('desde quando: o começo de um contador no código, sempre até hoje', () => {
  const h = '2026-12-28';
  assertEquals(desdeQuando(h, { dia: 10, mes: 3, ano: null, dias_atras: null }), '2026-03-10');
  assertEquals(desdeQuando(h, { dia: 30, mes: 12, ano: null, dias_atras: null }), '2025-12-30'); // ainda não chegou este ano
  assertEquals(desdeQuando(h, { dia: 10, mes: 3, ano: 2019, dias_atras: null }), '2019-03-10');
  assertEquals(desdeQuando(h, { dia: null, mes: null, ano: null, dias_atras: 20 }), '2026-12-08');
  assertEquals(desdeQuando(h, { dia: 29, mes: 2, ano: null, dias_atras: null }), '2024-02-29');
  assertEquals(desdeQuando(h, { dia: 31, mes: 4, ano: null, dias_atras: null }), null);
  assertEquals(desdeQuando(h, { dia: 10, mes: 3, ano: 2027, dias_atras: null }), null); // depois de hoje
  assertEquals(desdeQuando(h, null), null);
});

Deno.test('desde no plano: em texto, para caber no limite da ferramenta strict', () => {
  const h = '2026-12-28';
  assertEquals(desdeDoTexto(h, '10/03'), '2026-03-10');
  assertEquals(desdeDoTexto(h, '10/03/2025'), '2025-03-10');
  assertEquals(desdeDoTexto(h, '20d'), '2026-12-08');
  assertEquals(desdeDoTexto(h, ''), null);
  assertEquals(desdeDoTexto(h, '30/12/2027'), null);
});
