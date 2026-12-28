/* Ler e mostrar data e hora nos campos da frente 03, do jeito que a pessoa escreve: "12/3", "12/03/2027", "9", "9h30", "14:00". */
import { diaValido, horaValida } from './comum';

/* "12/3" vira o próximo 12 de março (este ano, ou o que vem se já passou); "12/3/27" e "12/03/2027" com o ano */
/* sem o ano: o próximo dia com esse dia e mês; com passado, o último que já passou (o começo de um contador) */
export function lerDia(s: string, hoje: string, passado = false): string | null {
  const m = s.trim().match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/);
  if (!m) return null;
  const d = Number(m[1]), mes = Number(m[2]);
  let a = m[3] ? Number(m[3].length === 2 ? '20' + m[3] : m[3]) : Number(hoje.slice(0, 4));
  const fmt = (ano: number) => `${ano}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  if (!m[3] && !passado && fmt(a) < hoje) a += 1;
  if (!m[3] && passado && fmt(a) > hoje) a -= 1;
  const x = fmt(a);
  if (!diaValido(x) || new Date(a, mes - 1, d).getDate() !== d) return null;
  return x;
}
export const mostrarDia = (dia: string | null) => (dia ? `${dia.slice(8, 10)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}` : '');

/* "9", "9h", "9h30", "09:30", "14.00" viram HH:MM */
export function lerHora(s: string): string | null {
  const m = s.trim().toLowerCase().match(/^(\d{1,2})(?:\s*[h:.]\s*(\d{2})?)?$/);
  if (!m) return null;
  const h = `${m[1].padStart(2, '0')}:${m[2] ?? '00'}`;
  return horaValida(h) ? h : null;
}
