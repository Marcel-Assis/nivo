import { test } from 'node:test';
import assert from 'node:assert/strict';
import { semMarkdown } from './semMarkdown.ts';

test('sem Markdown: negrito, título e lista viram texto simples', () => {
  assert.equal(semMarkdown('- **Dentista** na agenda\n- **Lista Viagem** com 2 itens'), '• Dentista na agenda\n• Lista Viagem com 2 itens');
  assert.equal(semMarkdown('## Seu plano\nCorra 3 vezes'), 'Seu plano\nCorra 3 vezes');
  /* o texto que ainda está chegando pode ter o ** sem fechar */
  assert.equal(semMarkdown('Preparei o **Dent'), 'Preparei o Dent');
  assert.equal(semMarkdown('5 * 3 = 15 e 2-1'), '5 * 3 = 15 e 2-1');
});
