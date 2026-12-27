/* A conversa mostra texto simples: a IA às vezes responde em Markdown (**negrito**, # título, "- " em lista), e os asteriscos
   apareciam crus na tela (teste com conta real, 27/12/2026). Aqui o negrito e o título viram texto, e a lista vira "• ". */
export function semMarkdown(t: string): string {
  return t
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^(\s*)[-*]\s+/gm, '$1• ')
    .replace(/\*\*/g, '');
}
