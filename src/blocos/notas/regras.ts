/* Anotações da frente 03: pasta, fixar, arquivar, itens que se marcam, lembrete e data.
   Abre na leitura; o Editar fica no alto. Texto livre, e as linhas "- [ ] leite" viram itens marcáveis. */
import { novoId } from '../../dados/datas';
import { diaValido, horaCurta, horaValida, type ItemHoje } from '../tarefas/comum';

export type ItemNota = { id: string; texto: string; feito: boolean };
export type Nota = {
  id: string;
  area: string | null;
  titulo: string;
  texto: string;
  itens: ItemNota[];
  pasta: string | null;
  fixada: boolean;
  arquivada: boolean;
  data: string | null; // "para quando" (aparece na data, no Hoje)
  lembrete: { dia: string; hora: string } | null;
  atualizado: number;
};

export const nova = (o: Partial<Nota> = {}): Nota => ({
  id: novoId(), area: null, titulo: '', texto: '', itens: [], pasta: null, fixada: false, arquivada: false, data: null, lembrete: null, atualizado: Date.now(), ...o,
});
const mudou = (n: Nota, m: Partial<Nota>): Nota => ({ ...n, ...m, atualizado: Date.now() });

/* o nome que aparece na lista: o título, ou a primeira linha do texto, ou o primeiro item */
export function nome(n: Nota): string {
  const t = n.titulo.trim() || n.texto.split('\n').map(l => l.trim()).find(Boolean) || n.itens[0]?.texto || 'Anotação sem nome';
  return t.length > 80 ? t.slice(0, 79) + '…' : t;
}

/* o que separa "- [ ] leite" e "- [x] pão" do resto do texto (como no Markdown e nas Notas do iPhone) */
const ITEM = /^\s*[-*•]?\s*\[( |x|X)\]\s+(.+)$/;
export function separarItens(texto: string): { texto: string; itens: ItemNota[] } {
  const itens: ItemNota[] = [], resto: string[] = [];
  for (const l of texto.split('\n')) {
    const m = l.match(ITEM);
    if (m) itens.push({ id: novoId(), texto: m[2].trim(), feito: m[1] !== ' ' });
    else resto.push(l);
  }
  return { texto: resto.join('\n').trim(), itens };
}

export const marcarItem = (n: Nota, id: string) => mudou(n, { itens: n.itens.map(i => (i.id === id ? { ...i, feito: !i.feito } : i)) });
export const comItem = (n: Nota, texto: string) => (texto.trim() ? mudou(n, { itens: [...n.itens, { id: novoId(), texto: texto.trim(), feito: false }] }) : n);
export const fixar = (n: Nota) => mudou(n, { fixada: !n.fixada });
export const arquivar = (n: Nota) => mudou(n, { arquivada: !n.arquivada, fixada: false });
export const naPasta = (n: Nota, pasta: string | null) => mudou(n, { pasta: pasta?.trim() || null });
export const lembrar = (n: Nota, dia: string | null, hora = '09:00') =>
  mudou(n, { lembrete: dia && diaValido(dia) ? { dia, hora: horaValida(hora) ? hora : '09:00' } : null });
export const itensFeitos = (n: Nota) => (n.itens.length ? `${n.itens.filter(i => i.feito).length} de ${n.itens.length}` : null);

/* a lista: fixadas primeiro, depois a mais recente; as arquivadas só com arquivadas = true */
export const ordenar = (lista: Nota[], arquivadas = false) =>
  lista.filter(n => n.arquivada === arquivadas).sort((a, b) => Number(b.fixada) - Number(a.fixada) || b.atualizado - a.atualizado);

/* pastas em uso, com quantas notas (sem as arquivadas), em ordem alfabética */
export function pastas(lista: Nota[]): { nome: string; n: number }[] {
  const c = new Map<string, number>();
  for (const n of lista) if (n.pasta && !n.arquivada) c.set(n.pasta, (c.get(n.pasta) ?? 0) + 1);
  return [...c].map(([nome, n]) => ({ nome, n })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/* busca sem acento e sem diferença de maiúscula, no título, no texto, nos itens e na pasta */
const simples = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function buscar(lista: Nota[], termo: string): Nota[] {
  const q = simples(termo.trim());
  if (!q) return ordenar(lista);
  return ordenar(lista).filter(n => simples([n.titulo, n.texto, n.pasta ?? '', ...n.itens.map(i => i.texto)].join(' ')).includes(q));
}

/* no Hoje: a nota com data de hoje, ou com lembrete hoje (não se marca; abre a nota) */
export const noHoje = (lista: Nota[], hoje: string): ItemHoje[] =>
  lista.filter(n => !n.arquivada && (n.data === hoje || n.lembrete?.dia === hoje)).map(n => ({
    id: 'nota:' + n.id, origem: 'nota', area: n.area, titulo: nome(n),
    detalhe: [n.lembrete?.dia === hoje ? horaCurta(n.lembrete.hora) : null, itensFeitos(n)].filter(Boolean).join(' · ') || 'Anotação',
    hora: n.lembrete?.dia === hoje ? n.lembrete.hora : null, feito: false, marcavel: false,
  }));
