/* Os hábitos que se medem, trazidos do Pessoal do Homya (água, leitura, estudo, corrida, sono e o "quantas vezes"): as medidas prontas,
   como mostrar o número e como entender o alvo em texto de um plano antigo ("2 litros", "20 páginas", "30 min"). */
import type { Habito, Medida } from './tipos';

export type Pronta = { rotulo: string; unidade: string; alvo: number; passo: number };
export const PRONTAS: Pronta[] = [
  { rotulo: 'Contar vezes', unidade: 'vezes', alvo: 1, passo: 1 },
  { rotulo: 'Água', unidade: 'ml', alvo: 2000, passo: 250 },
  { rotulo: 'Páginas', unidade: 'páginas', alvo: 20, passo: 5 },
  { rotulo: 'Minutos', unidade: 'min', alvo: 30, passo: 10 },
  { rotulo: 'Quilômetros', unidade: 'km', alvo: 3, passo: 1 },
  { rotulo: 'Horas', unidade: 'h', alvo: 8, passo: 0.5 },
];

const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(n < 10 ? 1 : 0).replace('.', ','));
/* 1500 ml vira "1,5 L"; o resto fica na unidade do hábito */
export function valor(n: number, unidade: string) {
  if (unidade === 'ml' && n >= 1000) return `${num(n / 1000)} L`;
  if (unidade === 'vezes') return n === 1 ? '1 vez' : `${num(n)} vezes`;
  return `${num(n)} ${unidade}`;
}
export const progresso = (n: number, m: Medida) => `${m.unidade === 'vezes' ? num(n) : valor(n, m.unidade)} de ${valor(m.alvo, m.unidade)}`;
export const maisPasso = (m: Medida) => `+${m.unidade === 'ml' ? `${num(m.passo)} ml` : valor(m.passo, m.unidade).replace(/^1 vez$/, '1')}`;

/* o alvo em texto de um plano feito antes das medidas: "2 litros" → 2000 ml; "20 páginas"; "30 min"; "5 km"; "8 horas" */
export function medidaDoTexto(t: string | null | undefined): Medida | null {
  if (!t) return null;
  const m = t.toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(litros?|l\b|ml|p[áa]ginas?|p[áa]g|min(?:utos)?|km|h(?:oras?)?\b|vezes|x\b)/);
  if (!m) return null;
  const n = Number(m[1].replace(',', '.'));
  const u = m[2];
  if (/^l/.test(u)) return { unidade: 'ml', alvo: Math.round(n * 1000), passo: 250 };
  if (u === 'ml') return { unidade: 'ml', alvo: n, passo: 250 };
  if (/^p/.test(u)) return { unidade: 'páginas', alvo: n, passo: 5 };
  if (/^min/.test(u)) return { unidade: 'min', alvo: n, passo: n >= 30 ? 10 : 5 };
  if (u === 'km') return { unidade: 'km', alvo: n, passo: 1 };
  if (/^h/.test(u)) return { unidade: 'h', alvo: n, passo: 0.5 };
  return { unidade: 'vezes', alvo: n, passo: 1 };
}

/* a medida que vale: a do hábito; sem ela, a que dá para entender do alvo em texto (undefined = ainda não decidido) */
export const medidaDe = (h: Habito): Medida | null => (h.medida === undefined ? medidaDoTexto(h.alvo) : h.medida);

/* confere o que veio da IA ou da pessoa: alvo e passo positivos e com tamanho razoável */
export function limpar(m: Medida | null | undefined): Medida | null {
  if (!m || !m.unidade) return null;
  const alvo = Number(m.alvo);
  const passo = Number(m.passo);
  if (!(alvo > 0 && alvo < 1e6)) return null;
  return { unidade: String(m.unidade).slice(0, 16), alvo, passo: passo > 0 && passo <= alvo ? passo : Math.max(alvo / 4, 1) };
}
