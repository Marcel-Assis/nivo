// Frente 07 · a segunda trava do Trazer do Homya: o servidor do Nivo descarta tudo o que não está na tabela da seção 4 do combinado
// (docs/integracao-homya.md), mesmo que o Homya mande por engano. Só passam os campos de cada parte; household_id, created_by,
// user_id e qualquer coisa da casa nunca. Sem rede e sem Deno: testado com o Node (src/importar/mapear.test.mjs).

export const FORMATO = 'homya.levar-para-nivo';

/* os campos de cada parte (os mesmos de PARTES_DO_NIVO em supabase/functions/homya-mcp/nivo.ts do homya-app) */
export const CAMPOS: Record<string, string[]> = {
  habitos: ['id', 'title', 'emoji', 'kind', 'target', 'start_value', 'unit', 'period', 'due', 'status', 'cfg', 'sleep', 'created_at', 'updated_at'],
  guardar: ['id', 'title', 'emoji', 'target', 'due', 'status', 'created_at', 'updated_at'],
  registros: ['id', 'goal_id', 'on_day', 'amount', 'note', 'info', 'created_at', 'updated_at'],
  tarefas: ['id', 'title', 'due_date', 'due_time', 'recurrence_days', 'repeat_until', 'subtasks', 'status', 'completed_at', 'created_at', 'updated_at'],
  tarefas_feitas: ['id', 'task_id', 'title', 'completed_at', 'on_time', 'minutes'],
  anotacoes: ['id', 'body', 'folder', 'pinned', 'archived', 'items', 'remind_at', 'due_on', 'created_at', 'updated_at'],
  listas: ['id', 'list', 'title', 'price', 'link', 'done', 'done_at', 'repeat_days', 'repeat_until', 'created_at', 'updated_at'],
  compromissos: ['id', 'title', 'kind', 'on_day', 'at_time', 'end_day', 'end_time', 'place', 'alert', 'yearly', 'created_at', 'updated_at'],
  contas: ['id', 'title', 'amount', 'due_day', 'recurring', 'variable', 'installments', 'start_month', 'category', 'month', 'active', 'currency', 'yearly', 'created_at', 'updated_at'],
  gastos: ['id', 'title', 'amount', 'category', 'day', 'bill_id', 'parcela', 'created_at', 'updated_at'],
  bolsos: ['id', 'name', 'income', 'currency', 'plan', 'created_at'],
  notas_da_semana: ['week', 'rating', 'tags', 'updated_at'],
  resumos_da_semana: ['semana', 'texto', 'criado_em'],
};
/* o id de origem de cada parte: o id do Homya, ou a chave única das duas que não têm id */
export const ID_DE: Record<string, string> = { notas_da_semana: 'week', resumos_da_semana: 'semana' };
export const MAX_POR_PARTE = 5000;
const MAX_DOC = 90_000; // a coluna documento aceita até 100 kB

type Linha = Record<string, unknown>;
export type Limpo = { itens: Record<string, Linha[]>; contagem: Record<string, number> };

/** Confere o formato e devolve só o que pode ficar no Nivo, parte a parte, sem repetidas e com o id de origem em texto. */
export function limparPacote(p: unknown): Limpo {
  const b = (p ?? {}) as Linha;
  if (b.formato !== FORMATO || b.versao !== 1 || typeof b.itens !== 'object' || !b.itens) throw new Error('formato');
  const entrada = b.itens as Record<string, unknown>;
  const itens: Record<string, Linha[]> = {};
  for (const [parte, campos] of Object.entries(CAMPOS)) {
    const lista = Array.isArray(entrada[parte]) ? (entrada[parte] as unknown[]) : [];
    const chave = ID_DE[parte] ?? 'id';
    const vistos = new Set<string>();
    const out: Linha[] = [];
    for (const x of lista.slice(0, MAX_POR_PARTE)) {
      if (!x || typeof x !== 'object') continue;
      const l = x as Linha;
      const id = l[chave] == null ? '' : String(l[chave]).slice(0, 80);
      if (!id || vistos.has(id)) continue;
      const limpa = Object.fromEntries(campos.filter(c => c in l).map(c => [c, l[c]]));
      if (JSON.stringify(limpa).length > MAX_DOC) continue;
      vistos.add(id);
      out.push(limpa);
    }
    itens[parte] = out;
  }
  // registro só de hábito ou objetivo que veio no pacote
  const metas = new Set([...itens.habitos, ...itens.guardar].map(m => String(m.id)));
  itens.registros = itens.registros.filter(r => metas.has(String(r.goal_id)));
  return { itens, contagem: Object.fromEntries(Object.entries(itens).map(([k, v]) => [k, v.length])) };
}

/** As linhas da tabela do_homya (id de origem em texto). */
export const linhasDoHomya = (l: Limpo, dono: string, agora: string) =>
  Object.entries(l.itens).flatMap(([parte, lista]) =>
    lista.map(doc => ({ owner_id: dono, parte, id_origem: String(doc[ID_DE[parte] ?? 'id']), documento: doc, levado_em: agora })),
  );
