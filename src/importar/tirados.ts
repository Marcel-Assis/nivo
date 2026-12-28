/* Frente 07 · o que veio do Homya e a pessoa tirou do Nivo (Marcel, 28/12/2026): trazer do Homya de novo não traz de volta.
   O Trazer usa o id do Homya como id no Nivo, então basta lembrar os ids apagados (área, plano, hábito, tarefa, anotação…).
   Só os ids que vieram do Homya (uuid ou "homya-…"): o que nasceu no Nivo nunca volta por um Trazer. O Desfazer esquece o id.
   Guardado com os hábitos (src/blocos/habitos/guardar.ts, chave "homya-tirados"), que sobem para o banco: vale em todo aparelho.
   A cópia do Homya é de mão única: apagar no Nivo não muda nada no Homya. */
import type { Trazido } from './mapear';

export const CHAVE_TIRADOS = 'homya-tirados';
const MAX = 600; // os mais recentes ficam

export const doHomya = (id: string) => id.startsWith('homya-') || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export function lerLista(campos: Record<string, string | number>): string[] {
  try {
    const l = JSON.parse(String(campos.ids ?? '[]'));
    return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
/* a lista nova, sem repetir; esquecer tira */
export function juntarLista(antes: string[], lembrar: string[], esquecer: string[] = []): string[] {
  const fora = new Set(esquecer);
  const novos = lembrar.filter(doHomya);
  const l = [...antes.filter(x => !fora.has(x) && !novos.includes(x)), ...novos.filter(x => !fora.has(x))];
  return [...new Set(l)].slice(-MAX);
}

/* tira do pacote o que a pessoa apagou. Uma área apagada só volta se um plano novo (que ainda não está no Nivo) precisa dela */
export function semTirados(t: Trazido, fora: Set<string>, planosNoNivo: string[] = []): Trazido {
  if (!fora.size) return t;
  const planos = t.planos
    .filter(p => !fora.has(p.id))
    .map(p => ({ ...p, habitos: p.habitos.filter(h => !fora.has(h.id)), tarefas: p.tarefas.filter(x => !fora.has(x.id)) }));
  const precisam = new Set(planos.filter(p => !planosNoNivo.includes(p.id)).map(p => p.area));
  const areas = t.areas.filter(a => !fora.has(a.id) || precisam.has(a.id));
  /* chave do feito: h:dia:plano:hábito ou t:plano:tarefa */
  const vale = (k: string) => !k.split(':').some(x => fora.has(x));
  const so = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => vale(k)));
  return {
    ...t,
    areas,
    planos,
    feitos: so(t.feitos),
    registros: so(t.registros),
    tarefas: t.tarefas.filter(x => !fora.has(x.id)),
    notas: t.notas.filter(x => !fora.has(x.id)),
    listas: t.listas.filter(x => !fora.has(x.id)),
    compromissos: t.compromissos.filter(x => !fora.has(x.id)),
    extras: Object.fromEntries(Object.entries(t.extras).filter(([k]) => vale(k))),
  };
}
