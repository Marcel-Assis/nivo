/* Frente 02 · o que mostrar de um hábito sem medida no Hoje e na lista do plano (Marcel, 28/12/2026: o Hoje mostrava a meta do
   "Parar de…" como se fossem os dias sem). "Parar de…" mostra os dias sem de agora; o peso, o último anotado; os outros, o alvo escrito.
   A meta do "Parar de…" aparece como meta ("meta de 90 dias"), nunca como se fosse o que já foi. Sem tela e sem banco. */
import type { Habito } from '../../dados/tipos';
import { diasSem, type Anotacao, type Parar } from './tipos';

type Extras = Record<string, string | number>;
const lerJson = <T,>(v: unknown, padrao: T): T => { try { return v ? (JSON.parse(String(v)) as T) : padrao; } catch { return padrao; } };

/* o tipo do hábito sem medida: o do hábito ou o que ficou nos extras (os antigos guardavam só lá) */
export const tipoSemMedida = (h: Habito, x: Extras) => String(x.tipo ?? h.tipo ?? '');

/* o alvo escrito, como meta: "90 dias sem" (como o Trazer do Homya gravava) vira "meta de 90 dias" */
export function textoDoAlvo(h: Habito, x: Extras = {}): string | null {
  if (!h.alvo) return null;
  const n = h.alvo.match(/^(\d+)\s*dias?\s*sem$/i);
  return tipoSemMedida(h, x) === 'quit' && n ? `meta de ${n[1]} ${n[1] === '1' ? 'dia' : 'dias'}` : h.alvo;
}

/* o que dizer hoje de um hábito sem medida (null = nada além do nome) */
export function estadoSemMedida(h: Habito, x: Extras, dia: string): string | null {
  const tipo = tipoSemMedida(h, x);
  if (tipo === 'quit') {
    const p = lerJson<Parar | null>(x.parar, null);
    if (!p?.desde) return textoDoAlvo(h, x);
    const { agora } = diasSem(p, dia);
    return `${agora} ${agora === 1 ? 'dia' : 'dias'} sem`;
  }
  if (tipo === 'numero') {
    const l = lerJson<Anotacao[]>(x.pesos, []).filter(a => a.dia <= dia).sort((a, b) => a.dia.localeCompare(b.dia));
    const u = l[l.length - 1];
    if (u) return `${String(Math.round(u.valor * 10) / 10).replace('.', ',')} kg`;
  }
  return textoDoAlvo(h, x);
}
