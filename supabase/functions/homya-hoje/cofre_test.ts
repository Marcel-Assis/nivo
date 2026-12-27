// deno test --allow-env homya-hoje/cofre_test.ts
import { assertEquals, assertNotEquals } from 'jsr:@std/assert@1';
Deno.env.set('HOMYA_HOJE_CHAVE', 'chave-de-teste-com-mais-de-vinte-letras');
const { cifrar, decifrar } = await import('./cofre.ts');

Deno.test('cofre: cifra e decifra; cada vez um texto diferente; texto mexido não abre', async () => {
  const g = { r: 'refresh', a: 'access', exp: 123 };
  const a = await cifrar(g), b = await cifrar(g);
  assertNotEquals(a, b);
  assertEquals(await decifrar(a), g);
  assertEquals(await decifrar(a.slice(0, -4) + 'AAAA'), null);
  assertEquals(await decifrar('lixo'), null);
});
