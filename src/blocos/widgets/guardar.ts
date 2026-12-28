/* Onde a lista de widgets do Hoje fica: junto do que cada hábito guarda (habitos/guardar.ts, chave "widgets-hoje"), que já fica no
   aparelho e sobe para a conta (documento "habitos" da dados02). Assim não precisa de tabela nova nem de migração. */
import { hoje, novoId } from '../../dados/datas';
import { gravarExtra, useExtras } from '../habitos/guardar';
import { limparWidgets, MAX_WIDGETS, type Widget } from './regras';

/* o widget sem o id, mantendo a diferença entre os tipos */
export type SemId = Widget extends infer W ? (W extends Widget ? Omit<W, 'id'> : never) : never;

export const CHAVE_WIDGETS = 'widgets-hoje';
const ler = (v: unknown) => { try { return limparWidgets(JSON.parse(String(v ?? '[]')), hoje()); } catch { return []; } };

export function useWidgets() {
  const x = useExtras();
  const lista = ler(x.de(CHAVE_WIDGETS).lista);
  const salvar = (l: Widget[]) => x.gravar(CHAVE_WIDGETS, { lista: JSON.stringify(limparWidgets(l, hoje())) });
  return {
    pronto: x.pronto,
    lista,
    cabe: lista.length < MAX_WIDGETS,
    salvar,
    /* novo vai para o fim; com o mesmo id, troca no lugar (editar) */
    por: (w: SemId & { id?: string }) => {
      const id = w.id ?? novoId();
      const novo = { ...w, id } as Widget;
      salvar(lista.some(v => v.id === id) ? lista.map(v => (v.id === id ? novo : v)) : [...lista, novo]);
      return id;
    },
    tirar: (id: string) => {
      const pos = lista.findIndex(v => v.id === id);
      salvar(lista.filter(v => v.id !== id));
      return pos >= 0 ? { widget: lista[pos], pos } : null;
    },
    voltar: (t: { widget: Widget; pos: number }) => salvar([...lista.slice(0, t.pos), t.widget, ...lista.slice(t.pos)]),
    mover: (id: string, passo: -1 | 1) => {
      const i = lista.findIndex(v => v.id === id);
      const j = i + passo;
      if (i < 0 || j < 0 || j >= lista.length) return;
      const l = [...lista];
      [l[i], l[j]] = [l[j], l[i]];
      salvar(l);
    },
  };
}

/* fora de tela (a IA, ao criar por frase): põe um widget no fim, se couber; devolve o id, ou null quando já há seis ou ele já existe */
export async function porWidget(w: SemId) {
  let id: string | null = null;
  await gravarExtra(CHAVE_WIDGETS, antes => {
    const lista = ler(antes.lista);
    const novo = { ...w, id: novoId() } as Widget;
    const nova = limparWidgets([...lista, novo], hoje());
    if (nova.length > lista.length) id = novo.id;
    return { lista: JSON.stringify(nova) };
  });
  return id;
}
/* o Desfazer do que a IA pôs */
export const tirarWidget = (id: string) => gravarExtra(CHAVE_WIDGETS, antes => ({ lista: JSON.stringify(ler(antes.lista).filter(v => v.id !== id)) }));
