/* Widgets do Hoje (Marcel, 28/12/2026: "pequenos widgets no Hoje, que ele possa colocar o contador e configurar, entre outros
   widgets de métricas"). Um widget é um número com o nome em cima e uma linha cinza embaixo, em duas colunas, logo abaixo da frase
   do Hoje. A pessoa escolhe quais e a ordem em /widgets; a IA também pode pôr um. Sem tela e sem banco: a tela e o lugar onde a
   lista fica guardada estão em Widgets.tsx e guardar.ts.
   Tipos: contador (dias desde ou até uma data), hábito (o número de hoje, os dias sem, o último peso ou os dias da semana),
   semana (os passos feitos nos últimos 7 dias) e juntar (quanto já foi guardado). */
import { entre, somarDias } from '../../dados/datas';
import { valor as valorDa } from '../../dados/medidas';
import { juntado, reais } from '../../dados/juntar';
import type { Habito, Medida, Plano } from '../../dados/tipos';
import { diasSem, variacao, type Anotacao, type Parar } from '../habitos/tipos';
import { tipoSemMedida } from '../habitos/agora';

export type Widget =
  | { id: string; tipo: 'contador'; nome: string; dia: string }
  | { id: string; tipo: 'habito'; plano: string; habito: string }
  | { id: string; tipo: 'semana' }
  | { id: string; tipo: 'juntar'; plano: string };
export type TipoWidget = Widget['tipo'];

/* no máximo seis (três linhas de dois): o Hoje continua enxuto */
export const MAX_WIDGETS = 6;
export const NOMES: Record<TipoWidget, string> = { contador: 'Contador', habito: 'Hábito', semana: 'Sua semana', juntar: 'Dinheiro guardado' };
export const SOBRE: Record<TipoWidget, string> = {
  contador: 'Os dias desde uma data, ou até ela.',
  habito: 'O número de hoje de um hábito, os dias sem ou o último peso.',
  semana: 'Quantos passos você fez nos últimos 7 dias.',
  juntar: 'Quanto você já guardou de um objetivo de dinheiro.',
};

/* o que o widget mostra: rotulo em cima, numero grande (com a unidade menor ao lado) e a linha de baixo */
export type Mostrar = { rotulo: string; numero: string; unidade?: string; detalhe?: string; plano?: string; habito?: string };

type Dados = { planos: Plano[]; feitos: Record<string, number>; registros: Record<string, number>; extras: (k: string) => Record<string, string | number> };
const lerJson = <T,>(v: unknown, padrao: T): T => { try { return v ? (JSON.parse(String(v)) as T) : padrao; } catch { return padrao; } };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/* "17 nov", com o ano quando não é o deste ano ("17 nov 2025") */
export const diaCurto = (d: string, hoje: string) => {
  const [a, m, x] = d.split('-').map(Number);
  return `${x} ${MESES[m - 1]}${String(a) === hoje.slice(0, 4) ? '' : ` ${a}`}`;
};
const dias = (n: number) => (n === 1 ? 'dia' : 'dias');
const num = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
/* "1.234" */
const milhar = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
/* separa "1,5 L" em número e unidade, para a unidade ficar menor ao lado */
function partes(texto: string): { numero: string; unidade?: string } {
  const m = texto.match(/^(-?[\d.,]+)\s*(.*)$/);
  return m ? { numero: m[1], unidade: m[2] || undefined } : { numero: texto };
}

/* ---------- contador: dias desde (data passada) ou até (data futura) ---------- */
export function contador(nome: string, dia: string, hoje: string): Mostrar {
  const n = entre(dia, hoje);
  if (n === 0) return { rotulo: nome, numero: 'Hoje', detalhe: diaCurto(dia, hoje) };
  if (n > 0) return { rotulo: nome, numero: milhar(n), unidade: dias(n), detalhe: `desde ${diaCurto(dia, hoje)}` };
  return { rotulo: nome, numero: milhar(-n), unidade: dias(-n), detalhe: `até ${diaCurto(dia, hoje)}` };
}

/* ---------- hábito: o que importa de cada tipo ---------- */
export function doHabito(p: Plano, h: Habito, d: Dados, hoje: string): Mostrar {
  const x = d.extras(`${p.id}:${h.id}`);
  const base = { rotulo: h.nome, plano: p.id, habito: h.id };
  const tipo = tipoSemMedida(h, x);
  if (!h.medida && tipo === 'quit') {
    /* o começo: o desde do hábito, senão o que o Trazer do Homya gravou, senão o começo do plano (o mesmo de pararDo, da thread
       do contador desde uma data passada; trocar por ele quando estiver na main) */
    const gravado = lerJson<Partial<Parar> | null>(x.parar, null);
    const desde = (h as Habito & { desde?: string }).desde ?? gravado?.desde ?? p.inicio;
    const parar: Parar = { desde, vezes: Array.isArray(gravado?.vezes) ? gravado.vezes : [] };
    const r = diasSem(parar, hoje);
    const ultima = [...parar.vezes.filter(v => v >= desde && v <= hoje)].sort().pop() ?? desde;
    return { ...base, numero: milhar(r.agora), unidade: `${dias(r.agora)} sem`, detalhe: r.melhor > r.agora ? `a melhor foi ${r.melhor}` : `desde ${diaCurto(ultima, hoje)}` };
  }
  if (!h.medida && tipo === 'numero') {
    const lista = lerJson<Anotacao[]>(x.pesos, []).filter(a => a.dia <= hoje).sort((a, b) => a.dia.localeCompare(b.dia));
    const u = lista[lista.length - 1];
    if (!u) return { ...base, numero: '–', detalhe: 'nada anotado ainda' };
    const v = variacao(lista, hoje);
    const sinal = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))} kg`;
    return { ...base, numero: num(u.valor), unidade: 'kg', detalhe: v && lista.length > 1 ? `${sinal(v.desdeOComeco)} desde o começo` : `em ${diaCurto(u.dia, hoje)}` };
  }
  if (h.medida) {
    const m: Medida = h.medida;
    const v = d.registros[`h:${hoje}:${p.id}:${h.id}`] ?? 0;
    const ehVezes = m.unidade === 'vezes';
    const t = partes(ehVezes ? num(v) : valorDa(v, m.unidade));
    return { ...base, numero: t.numero, unidade: ehVezes ? (v === 1 ? 'vez' : 'vezes') : t.unidade, detalhe: `hoje, de ${valorDa(m.alvo, m.unidade)}` };
  }
  /* o que só se marca: os dias feitos nos últimos 7 */
  let feitos = 0;
  for (let i = 0; i < 7; i++) if (`h:${somarDias(hoje, -i)}:${p.id}:${h.id}` in d.feitos) feitos++;
  return { ...base, numero: String(feitos), unidade: `de 7 ${dias(7)}`, detalhe: 'nos últimos 7 dias' };
}

/* ---------- semana: os passos feitos nos últimos 7 dias e a diferença para os 7 de antes ---------- */
export function semana(feitos: Record<string, number>, agora: number): Mostrar {
  const d7 = 7 * 864e5;
  const ts = Object.values(feitos);
  const esta = ts.filter(t => t > agora - d7 && t <= agora).length;
  const antes = ts.filter(t => t > agora - 2 * d7 && t <= agora - d7).length;
  const dif = esta - antes;
  return {
    rotulo: 'Sua semana',
    numero: milhar(esta),
    unidade: esta === 1 ? 'passo' : 'passos',
    detalhe: !antes && !esta ? 'nos últimos 7 dias' : dif === 0 ? 'igual aos 7 de antes' : `${dif > 0 ? '+' : '−'}${Math.abs(dif)} que os 7 de antes`,
  };
}

/* ---------- juntar: o que já foi guardado de um objetivo de dinheiro ---------- */
export function doJuntar(p: Plano): Mostrar | null {
  if (!p.juntar) return null;
  const t = partes(reais(juntado(p.juntar)).replace(/^R\$\s*/, ''));
  return { rotulo: p.nome, numero: `R$\u00a0${t.numero}`, detalhe: `de ${reais(p.juntar.alvo)}`, plano: p.id };
}

/* o que mostrar de cada widget; null = o que ele mostrava sumiu (o plano foi apagado): não aparece no Hoje */
export function mostrar(w: Widget, d: Dados, hoje: string, agora: number): Mostrar | null {
  if (w.tipo === 'contador') return contador(w.nome, w.dia, hoje);
  if (w.tipo === 'semana') return semana(d.feitos, agora);
  const p = d.planos.find(x => x.id === w.plano && x.status !== 'proposta');
  if (!p) return null;
  if (w.tipo === 'juntar') return doJuntar(p);
  const h = p.habitos.find(x => x.id === w.habito);
  return h ? doHabito(p, h, d, hoje) : null;
}

/* confere a lista guardada (ou vinda da IA): tipos conhecidos, campos certos, sem repetir e no máximo seis */
export function limparWidgets(v: unknown, hoje: string): Widget[] {
  const lista = Array.isArray(v) ? v : [];
  const out: Widget[] = [];
  const vistos = new Set<string>();
  for (const x of lista) {
    if (!x || typeof x !== 'object') continue;
    const w = x as Record<string, unknown>;
    const id = typeof w.id === 'string' && w.id ? w.id.slice(0, 40) : '';
    if (!id) continue;
    let ok: Widget | null = null;
    if (w.tipo === 'contador' && typeof w.nome === 'string' && w.nome.trim() && diaValido(w.dia, hoje)) ok = { id, tipo: 'contador', nome: w.nome.trim().slice(0, 40), dia: w.dia as string };
    else if (w.tipo === 'habito' && typeof w.plano === 'string' && typeof w.habito === 'string') ok = { id, tipo: 'habito', plano: w.plano, habito: w.habito };
    else if (w.tipo === 'juntar' && typeof w.plano === 'string') ok = { id, tipo: 'juntar', plano: w.plano };
    else if (w.tipo === 'semana') ok = { id, tipo: 'semana' };
    if (!ok) continue;
    const chave = ok.tipo === 'habito' ? `h:${ok.plano}:${ok.habito}` : ok.tipo === 'juntar' ? `j:${ok.plano}` : ok.tipo === 'semana' ? 'semana' : `c:${ok.id}`;
    if (vistos.has(chave) || vistos.has(id)) continue;
    vistos.add(chave);
    vistos.add(id);
    out.push(ok);
    if (out.length === MAX_WIDGETS) break;
  }
  return out;
}
/* data de verdade, de 100 anos atrás até 10 anos à frente */
export function diaValido(d: unknown, hoje: string) {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const [a, m, x] = d.split('-').map(Number);
  const dt = new Date(a, m - 1, x);
  if (dt.getFullYear() !== a || dt.getMonth() !== m - 1 || dt.getDate() !== x) return false;
  const ano = Number(hoje.slice(0, 4));
  return a >= ano - 100 && a <= ano + 10;
}
