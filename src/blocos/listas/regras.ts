/* Listas pessoais da frente 03: compras só suas, desejos, filmes e séries, livros, o que quiser.
   Cada item pode ter preço, link, feito e "repetir a cada X dias" (volta sozinho para a lista, como o remédio de uso
   contínuo ou a ração nas outras listas do Homya). */
import { novoId, somarDias } from '../../dados/datas';
import type { ItemHoje } from '../tarefas/comum';

export type TipoLista = 'compras' | 'desejos' | 'assistir' | 'ler' | 'outra';
export type ItemLista = {
  id: string;
  nome: string;
  preco: number | null; // em reais
  link: string | null;
  feito: string | null; // dia em que foi marcado
  repetir: number | null; // volta para a lista N dias depois de marcado
  nota: string | null;
};
export type Lista = { id: string; area: string | null; nome: string; tipo: TipoLista; itens: ItemLista[]; arquivada: boolean; atualizado: number };

export const TIPOS: [TipoLista, string][] = [['compras', 'Compras'], ['desejos', 'Desejos'], ['assistir', 'Para assistir'], ['ler', 'Para ler'], ['outra', 'Outra']];

export const nova = (nome: string, tipo: TipoLista = 'outra', o: Partial<Lista> = {}): Lista => ({
  id: novoId(), area: null, nome: nome.trim(), tipo, itens: [], arquivada: false, atualizado: Date.now(), ...o,
});
const mudou = (l: Lista, m: Partial<Lista>): Lista => ({ ...l, ...m, atualizado: Date.now() });

/* "R$ 12,90", "12.90", "12,9" viram número; vazio ou inválido, null */
export function lerPreco(s: string): number | null {
  const t = s.replace(/r\$\s*/i, '').trim();
  if (!t) return null;
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}
export const reais = (n: number) => 'R$ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/* link só http ou https (nada de javascript:); sem esquema, ganha https:// */
export function lerLink(s: string): string | null {
  const t = s.trim();
  if (!t) return null;
  const u = /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : 'https://' + t;
  try {
    const x = new URL(u);
    return x.protocol === 'https:' || x.protocol === 'http:' ? x.toString() : null;
  } catch {
    return null;
  }
}

/* o item volta para a lista no dia (feito + repetir); antes disso, fica em "Feitos" */
export const voltaEm = (i: ItemLista) => (i.feito && i.repetir ? somarDias(i.feito, i.repetir) : null);
export const pendente = (i: ItemLista, hoje: string) => !i.feito || (!!i.repetir && voltaEm(i)! <= hoje);

export function comItem(l: Lista, nome: string, o: Partial<ItemLista> = {}): Lista {
  if (!nome.trim()) return l;
  // o mesmo nome que já está na lista (sem marcar) não entra de novo
  const ja = l.itens.find(i => i.nome.toLowerCase() === nome.trim().toLowerCase());
  if (ja && !ja.feito) return l;
  const item: ItemLista = { id: novoId(), nome: nome.trim(), preco: null, link: null, feito: null, repetir: null, nota: null, ...o };
  return mudou(l, { itens: ja ? l.itens.map(i => (i.id === ja.id ? { ...i, feito: null } : i)) : [...l.itens, item] });
}
export const marcar = (l: Lista, id: string, hoje: string) =>
  mudou(l, { itens: l.itens.map(i => (i.id === id ? { ...i, feito: pendente(i, hoje) ? hoje : null } : i)) });
export const mudarItem = (l: Lista, id: string, m: Partial<Omit<ItemLista, 'id'>>) => mudou(l, { itens: l.itens.map(i => (i.id === id ? { ...i, ...m } : i)) });
export const semItem = (l: Lista, id: string) => mudou(l, { itens: l.itens.filter(i => i.id !== id) });
/* limpar os feitos que não repetem (os que repetem continuam, para voltar) */
export const limparFeitos = (l: Lista) => mudou(l, { itens: l.itens.filter(i => !i.feito || !!i.repetir) });

/* o que falta, na ordem em que entrou, e os feitos, do mais recente para o mais antigo */
export const divididos = (l: Lista, hoje: string) => ({
  falta: l.itens.filter(i => pendente(i, hoje)),
  feitos: l.itens.filter(i => !pendente(i, hoje)).sort((a, b) => (a.feito! < b.feito! ? 1 : -1)),
});
/* o total do que falta, quando algum item tem preço */
export function total(l: Lista, hoje: string): number | null {
  const com = divididos(l, hoje).falta.filter(i => i.preco !== null);
  return com.length ? Math.round(com.reduce((s, i) => s + i.preco!, 0) * 100) / 100 : null;
}

/* "4 itens · R$ 52,30", "Tudo feito", "Vazia" */
export function resumo(l: Lista, hoje: string): string {
  const { falta } = divididos(l, hoje), t = total(l, hoje);
  if (!l.itens.length) return 'Vazia';
  if (!falta.length) return 'Tudo feito';
  return `${falta.length === 1 ? '1 item' : `${falta.length} itens`}${t !== null ? ' · ' + reais(t) : ''}`;
}

/* no Hoje: só o item que voltou hoje para a lista (repete), uma linha por lista para não amontoar */
export function noHoje(listas: Lista[], hoje: string): ItemHoje[] {
  const itens: ItemHoje[] = [];
  for (const l of listas) {
    if (l.arquivada) continue;
    const voltaram = l.itens.filter(i => i.repetir && voltaEm(i) === hoje);
    if (!voltaram.length) continue;
    itens.push({
      id: 'lista:' + l.id, origem: 'lista', area: l.area, titulo: voltaram.length === 1 ? voltaram[0].nome : `${voltaram.length} itens em ${l.nome}`,
      detalhe: voltaram.length === 1 ? `Voltou para ${l.nome}` : 'Voltaram para a lista', hora: null, feito: false, marcavel: false,
    });
  }
  return itens;
}
