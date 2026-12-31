/* Lembretes da frente 03: tarefa com hora, compromisso com aviso, dose de remédio e anotação com lembrete, no horário.
   Só monta a lista do dia; quem agenda no aparelho é o serviço de avisos (o mesmo dos hábitos, da frente 02).
   Limite diário: o remédio sempre avisa (é saúde); o resto, até "limite" por dia, na ordem da hora. */
import { somarDias } from '../../dados/datas';
import { quandoAvisar, type Compromisso } from '../agenda/regras';
import type { Nota } from '../notas/regras';
import { doses, type Remedio } from '../remedios/regras';
import { REMEDIOS } from '../remedios/ligado';
import { minutos, horaCurta } from './comum';
import { caiNoDia, emDia, type Tarefa } from './regras';

export type Aviso = { id: string; dia: string; hora: string; titulo: string; texto: string; origem: 'tarefa' | 'compromisso' | 'remedio' | 'nota' };

export function avisosDoDia(
  dia: string,
  o: { tarefas?: Tarefa[]; compromissos?: Compromisso[]; remedios?: Remedio[]; notas?: Nota[] },
  limite = 8,
): Aviso[] {
  const sempre: Aviso[] = [], resto: Aviso[] = [];
  for (const r of REMEDIOS ? o.remedios ?? [] : [])
    for (const d of doses(r, dia)) if (!d.tomada) sempre.push({ id: `remedio:${r.id}:${d.hora}`, dia, hora: d.hora, titulo: r.nome, texto: r.dose ? `Hora do remédio: ${r.dose}` : 'Hora do remédio', origem: 'remedio' });
  for (const t0 of o.tarefas ?? []) {
    const t = emDia(t0, dia);
    if (!t.feita && t.hora && caiNoDia(t, dia) && !(t.feitas.includes(dia) && t.dia !== dia))
      resto.push({ id: `tarefa:${t.id}:${dia}`, dia, hora: t.hora, titulo: t.nome, texto: `Hoje às ${horaCurta(t.hora)}`, origem: 'tarefa' });
  }
  // o compromisso de amanhã com aviso de 1 dia antes cai hoje: olha a vez de hoje e a de amanhã
  const vistos = new Set<string>();
  for (const c of o.compromissos ?? []) {
    for (const vez of [dia, somarDias(dia, 1)]) {
      const q = quandoAvisar(c, vez);
      const id = `compromisso:${c.id}:${vez}`;
      if (!q || q.dia !== dia || vistos.has(id)) continue;
      vistos.add(id);
      resto.push({ id, dia, hora: q.hora, titulo: c.nome, texto: vez === dia ? (c.hora ? `Hoje às ${horaCurta(c.hora)}` : 'Hoje') : `Amanhã${c.hora ? ` às ${horaCurta(c.hora)}` : ''}`, origem: 'compromisso' });
    }
  }
  for (const n of o.notas ?? [])
    if (!n.arquivada && n.lembrete?.dia === dia) resto.push({ id: `nota:${n.id}:${dia}`, dia, hora: n.lembrete.hora, titulo: n.titulo || 'Anotação', texto: 'Lembrete da anotação', origem: 'nota' });
  const porHora = (a: Aviso, b: Aviso) => minutos(a.hora) - minutos(b.hora);
  return [...sempre, ...resto.sort(porHora).slice(0, Math.max(0, limite))].sort(porHora);
}

