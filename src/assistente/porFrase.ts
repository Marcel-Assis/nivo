/* Criar e marcar por frase com o Nivo (frente 05). O Nivo não grava nessas listas: ele devolve o que marcar e o que criar, e o app
   aplica pelas lojas de sempre (a fila, o aparelho sem internet). Marcar entra na hora, com Desfazer. Criar vira uma prévia na
   conversa, e só é criado quando a pessoa toca em Criar (a IA propõe, a pessoa decide).
   O Nivo recebe o dia como o Hoje mostra: hábitos e tarefas dos planos e as tarefas e etapas da frente 03. Remédio e compromisso não vão. */
import { hoje } from '../dados/datas';
import type { CriarPorFrase, Plano } from '../dados/tipos';
import { useLoja, type ItemDoDia } from '../dados/loja';
import { hojeDa03, useLoja03 } from '../blocos/tarefas/loja03';
import type { ItemHoje } from '../blocos/tarefas/comum';
import * as L from '../blocos/listas/regras';
import * as N from '../blocos/notas/regras';
import * as T from '../blocos/tarefas/regras';
import * as A from '../blocos/agenda/regras';

/* como o servidor devolve (supabase/functions/nivo-ia/acoes.ts) */
export type Marcou = { chave: string; tipo: string; titulo: string; somar: number | null; desfazer: boolean };
export type Criar = CriarPorFrase;
export type ParaOIvo = { chave: string; tipo: 'habito' | 'tarefa' | 'projeto'; titulo: string; feito: boolean; medida: { unidade: string; alvo: number; valor: number } | null };

const DE03 = 'f03|';
const nomeDe = (i: ItemDoDia) => (i.tipo === 'habito' ? i.habito.nome : i.tarefa.nome);

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
/* "hoje", "amanhã", "quinta, 31 dez" e a hora "14h" */
export function quandoCurto(c: Criar, dia = hoje()) {
  const h = c.hora ? ` às ${Number(c.hora.slice(0, 2))}h${c.hora.endsWith(':00') ? '' : c.hora.slice(3)}` : '';
  if (!c.dia) return h.trim() || null;
  const d = new Date(`${c.dia}T12:00:00`);
  const n = Math.round((d.getTime() - new Date(`${dia}T12:00:00`).getTime()) / 864e5);
  const qual = n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `${SEMANA[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}`;
  return qual + h;
}
export const tipoCurto = (c: Criar) => (c.tipo === 'tarefa' ? 'Tarefa' : c.tipo === 'anotacao' ? 'Anotação' : 'Compra');

export function usePorFrase() {
  const { doDia, marcar, somar, definirValor } = useLoja();
  const f03 = useLoja03();
  const dia = hoje();
  const dosPlanos = doDia(dia);
  const da03 = hojeDa03(f03, dia).filter(i => i.marcavel && (i.origem === 'tarefa' || i.origem === 'projeto'));

  /* o dia que vai para o Nivo (no máximo 40 linhas; o servidor dá os apelidos d1, d2…) */
  const paraOIvo: ParaOIvo[] = [
    ...dosPlanos.map(i => ({
      chave: i.chave,
      tipo: i.tipo,
      titulo: nomeDe(i),
      feito: i.feito,
      medida: i.tipo === 'habito' && i.medida ? { unidade: i.medida.unidade, alvo: i.medida.alvo, valor: i.valor } : null,
    })),
    ...da03.map(i => ({ chave: DE03 + i.id, tipo: i.origem as 'tarefa' | 'projeto', titulo: i.titulo, feito: i.feito, medida: null })),
  ].slice(0, 40);

  /* aplica o que o Nivo marcou e devolve como desfazer tudo de uma vez */
  function aplicar(lista: Marcou[]): (() => void) | null {
    const volta: (() => void)[] = [];
    for (const m of lista) {
      if (m.chave.startsWith(DE03)) {
        const i = da03.find(x => DE03 + x.id === m.chave);
        if (!i || i.feito === !m.desfazer) continue;
        f03.marcarHoje(i, dia);
        const depois: ItemHoje = { ...i, feito: !i.feito };
        volta.push(() => f03.marcarHoje(depois, dia));
        continue;
      }
      const i = dosPlanos.find(x => x.chave === m.chave);
      if (!i) continue;
      if (i.tipo === 'habito' && i.medida) {
        const antes = i.valor;
        const med = i.medida;
        if (m.somar && m.somar > 0) somar(i.chave, m.somar, med);
        else definirValor(i.chave, m.desfazer ? 0 : med.alvo, med);
        volta.push(() => definirValor(i.chave, antes, med));
        continue;
      }
      if (i.feito === !m.desfazer) continue;
      marcar(i);
      volta.push(() => marcar({ ...i, feito: !i.feito }));
    }
    return volta.length ? () => volta.reverse().forEach(f => f()) : null;
  }

  /* cria uma coisa da prévia; devolve como desfazer */
  function criar(c: Criar): () => void {
    if (c.tipo === 'tarefa') {
      const t = T.nova(c.nome, { area: c.area, dia: c.dia, hora: c.dia ? c.hora : null });
      f03.gravar('tarefas', t);
      return () => f03.apagar('tarefas', t.id);
    }
    if (c.tipo === 'anotacao') {
      const n = N.nova({ titulo: c.nome, area: c.area, data: c.dia });
      f03.gravar('notas', n);
      return () => f03.apagar('notas', n.id);
    }
    const lista = f03.listas.find(l => l.tipo === 'compras' && !l.arquivada);
    if (lista) {
      const antes = f03.gravar('listas', L.comItem(lista, c.nome));
      return () => antes && f03.gravar('listas', { ...antes, atualizado: Date.now() });
    }
    const nova = L.comItem(L.nova('Compras', 'compras'), c.nome);
    f03.gravar('listas', nova);
    return () => f03.apagar('listas', nova.id);
  }

  /* ao começar um plano (frente 05): as listas e as anotações que vieram com ele nascem na frente 03, na área do plano */
  function criarDoPlano(p: Plano, area: string) {
    for (const l of p.listas ?? []) f03.gravar('listas', l.itens.reduce((x, nome) => L.comItem(x, nome), L.nova(l.nome, 'outra', { area })));
    for (const a of p.anotacoes ?? []) f03.gravar('notas', N.nova({ titulo: a, area }));
    /* o dia da prova e afins: na agenda, com aviso na véspera */
    for (const c of p.compromissos ?? []) f03.gravar('compromissos', A.novo(c.nome, c.dia, { area, hora: c.hora, aviso: 1440 }));
  }

  return { paraOIvo, aplicar, criar, criarDoPlano };
}
