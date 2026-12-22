/* Datas no fuso do aparelho, em texto AAAA-MM-DD (nunca toISOString, que é UTC e erra o dia à noite no Brasil). */
const dois = (n: number) => String(n).padStart(2, '0');
export const diaDe = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
export const hoje = () => diaDe(new Date());
export const somarDias = (dia: string, n: number) => {
  const [a, m, d] = dia.split('-').map(Number);
  return diaDe(new Date(a, m - 1, d + n));
};
export const diaDaSemana = (dia: string) => {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d).getDay();
};
export const entre = (de: string, ate: string) => {
  const [a1, m1, d1] = de.split('-').map(Number);
  const [a2, m2, d2] = ate.split('-').map(Number);
  return Math.round((new Date(a2, m2 - 1, d2).getTime() - new Date(a1, m1 - 1, d1).getTime()) / 864e5);
};
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const curto = (dia: string) => {
  const [, m, d] = dia.split('-').map(Number);
  return `${d} ${MESES[m - 1]}`;
};
export const SEMANA_CURTA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const diasPorExtenso = (dias: number[]) =>
  dias.length === 7 ? 'todo dia' : dias.length === 5 && [1, 2, 3, 4, 5].every(d => dias.includes(d)) ? 'seg a sex' : [...dias].sort().map(d => SEMANA_CURTA[d]).join(', ');
export const novoId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
