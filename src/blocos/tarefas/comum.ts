/* Frente 03: o que tarefas, compromissos, projetos, remédios, anotações e listas têm em comum.
   Só regras puras, sem tela e sem guardar nada: a tela e a gravação chegam com o registro de blocos da frente 01.
   Datas em texto AAAA-MM-DD e horas em HH:MM, no fuso do aparelho (as funções de src/dados/datas.ts). */

/* a linha que cada bloco entrega ao Hoje; a frente 01 decide o formato final do registro e este tipo se adapta a ele */
export type ItemHoje = {
  id: string; // único no Hoje: origem + id do item (+ hora, no remédio)
  origem: 'tarefa' | 'compromisso' | 'projeto' | 'remedio' | 'nota' | 'lista';
  area: string | null; // id da área (o Hoje agrupa por área)
  titulo: string;
  detalhe: string | null; // uma linha cinza: hora, lugar, dose, "voltou para a lista"
  hora: string | null; // HH:MM, para ordenar; sem hora fica antes das que têm
  feito: boolean;
  marcavel: boolean; // compromisso não se marca (não se conclui), como no Homya
};

/* ligação com o plano do Nivo: a tarefa ou o marco que nasceu de um plano guarda de onde veio */
export type DoPlano = { plano: string | null; etapa: string | null };

export const minutos = (hora: string) => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};
export const hora = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
export const horaValida = (h: unknown): h is string => typeof h === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
export const diaValido = (d: unknown): d is string =>
  typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(new Date(d + 'T12:00:00').getTime());

/* "14h", "14h30": como a hora aparece no detalhe da linha */
export const horaCurta = (h: string) => {
  const [hh, mm] = h.split(':');
  return `${Number(hh)}h${mm === '00' ? '' : mm}`;
};

/* ordem do Hoje: o que não tem hora primeiro, depois por hora; o feito vai para o fim */
export const ordemDoHoje = (a: ItemHoje, b: ItemHoje) =>
  Number(a.feito) - Number(b.feito) || (a.hora ? minutos(a.hora) + 1 : 0) - (b.hora ? minutos(b.hora) + 1 : 0) || a.titulo.localeCompare(b.titulo, 'pt-BR');
