/* Frente 02 · Hábitos: os tipos prontos e as contas de cada um, sem tela e sem banco.
   Os nomes dos tipos são os mesmos do Homya (water, sleep, read, gym, run, study, steps, quit, cycle, habit, rotina), para o
   "Trazer do Homya" gravar sem traduzir. "numero" é o peso e as medidas (habitos.numero no Homya).
   "fast" (jejum) e "breathe" (respirar) existem só no Nivo, até o Homya ter nomes para eles.
   As medidas (alvo e passo) seguem src/dados/medidas.ts, que continua sendo o jeito de mostrar o número. */
import type { Medida } from '../../dados/tipos';

export type TipoHabito = 'water' | 'sleep' | 'read' | 'gym' | 'run' | 'study' | 'steps' | 'quit' | 'cycle' | 'numero' | 'fast' | 'breathe' | 'habit' | 'rotina';

/* de onde o hábito nasceu: um plano do Nivo e, dentro dele, a etapa (o hábito continua da pessoa se o plano acabar) */
export type Origem = { plano: string; etapa?: string };

export type Catalogo = { tipo: TipoHabito; nome: string; medida: Medida | null; saude?: true; sobre: string };

export const CATALOGO: Catalogo[] = [
  { tipo: 'water', nome: 'Beber água', medida: { unidade: 'ml', alvo: 2000, passo: 250 }, sobre: 'Copos ao longo do dia, com o alvo pelo seu peso.' },
  { tipo: 'sleep', nome: 'Dormir bem', medida: { unidade: 'h', alvo: 8, passo: 0.5 }, sobre: 'Hora de dormir e de acordar; o Nivo conta as horas.' },
  { tipo: 'read', nome: 'Ler', medida: { unidade: 'páginas', alvo: 20, passo: 5 }, sobre: 'Páginas por dia e o livro que você está lendo.' },
  { tipo: 'gym', nome: 'Treinar', medida: null, sobre: 'Exercícios, séries e carga.' },
  { tipo: 'run', nome: 'Correr', medida: { unidade: 'km', alvo: 3, passo: 1 }, sobre: 'Distância, tempo e ritmo.' },
  { tipo: 'study', nome: 'Estudar', medida: { unidade: 'min', alvo: 50, passo: 25 }, sobre: 'Minutos por dia, com pomodoro se quiser.' },
  { tipo: 'steps', nome: 'Caminhar', medida: { unidade: 'passos', alvo: 8000, passo: 1000 }, sobre: 'Passos por dia.' },
  { tipo: 'quit', nome: 'Parar de…', medida: null, sobre: 'Os dias sem, contados desde a última vez.' },
  { tipo: 'cycle', nome: 'Ciclo menstrual', medida: null, saude: true, sobre: 'Os dias da menstruação e a previsão do próximo ciclo.' },
  { tipo: 'numero', nome: 'Peso e medidas', medida: null, saude: true, sobre: 'Um número que você anota de vez em quando, como o peso.' },
  { tipo: 'fast', nome: 'Jejum intermitente', medida: { unidade: 'h', alvo: 14, passo: 1 }, sobre: 'As horas sem comer, da última refeição até a próxima.' },
  { tipo: 'breathe', nome: 'Respirar', medida: { unidade: 'min', alvo: 3, passo: 1 }, sobre: 'Uns minutos de respiração guiada para acalmar.' },
  { tipo: 'habit', nome: 'Hábito', medida: { unidade: 'vezes', alvo: 1, passo: 1 }, sobre: 'Qualquer coisa que você quer fazer com constância.' },
  { tipo: 'rotina', nome: 'Rotina', medida: null, sobre: 'Os horários do seu dia, do acordar ao dormir.' },
];
export const doTipo = (t: string) => CATALOGO.find(c => c.tipo === t) ?? CATALOGO.find(c => c.tipo === 'habit')!;
/* tipo que veio de fora (Homya, IA) e o Nivo não conhece vira hábito simples, sem perder o nome */
export const tipoValido = (t: unknown): TipoHabito => (CATALOGO.some(c => c.tipo === t) ? (t as TipoHabito) : 'habit');

const arred = (n: number, passo: number) => Math.round(n / passo) * passo;
const dois = (n: number) => String(n).padStart(2, '0');
const virgula = (n: number, casas = 1) => (Number.isInteger(n) ? String(n) : n.toFixed(casas).replace('.', ','));
/* número digitado com vírgula ou ponto ("72,5") */
export const lerNumero = (v: unknown) => { const n = Number(String(v ?? '').trim().replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

/* ---------- água: 35 ml por kg (EFSA, 2010), em copos de 250 ml, até 6 L ---------- */
export function aguaPeloPeso(kg: number): number | null {
  if (!(kg > 30 && kg < 250)) return null;
  return Math.min(6000, arred(kg * 35, 250));
}
/* quantos copos faltam para o alvo */
export const coposQueFaltam = (bebeu: number, alvo: number, copo = 250) => Math.max(0, Math.ceil((alvo - bebeu) / copo));

/* ---------- sono: dormir e acordar em "HH:MM", passando da meia-noite ---------- */
const min = (h: string) => { const [a, b] = h.split(':').map(Number); return a * 60 + (b || 0); };
export const horasDeSono = (dormiu: string, acordou: string) => (((min(acordou) - min(dormiu)) + 1440) % 1440) / 60;
/* a hora de deitar para dormir "horas" e acordar na hora certa */
export const horaDeDeitar = (acordar: string, horas: number) => { const t = (((min(acordar) - Math.round(horas * 60)) % 1440) + 1440) % 1440; return `${dois(Math.floor(t / 60))}:${dois(t % 60)}`; };

/* ---------- corrida: tempo como se digita ("32", "32:30", "1:05:00", "1h05") ---------- */
export function lerTempo(v: string): number {
  const t = String(v || '').trim().toLowerCase();
  const h = t.match(/^(\d+)\s*h\s*(\d*)\s*(min)?$/);
  if (h) return Number(h[1]) * 60 + (Number(h[2]) || 0);
  const p = t.split(':').map(x => lerNumero(x) || 0);
  return p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p.length === 2 ? p[0] + p[1] / 60 : p[0] || 0;
}
/* segundos por km */
export const ritmo = (minutos: number, km: number) => (minutos > 0 && km > 0 ? Math.round((minutos * 60) / km) : 0);
export const ritmoTexto = (minutos: number, km: number) => { const s = ritmo(minutos, km); return s ? `${Math.floor(s / 60)}:${dois(s % 60)} por km` : ''; };
/* minutos → "32:30" ou "1:05:00" */
export const tempoTexto = (minutos: number) => { const s = Math.round(minutos * 60), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}:${dois(m)}:${dois(s % 60)}` : `${m}:${dois(s % 60)}`; };

/* ---------- leitura: páginas por dia para terminar o livro até uma data ---------- */
export const paginasPorDia = (total: number, lidas: number, diasAteOFim: number) => (diasAteOFim > 0 ? Math.max(0, Math.ceil((total - lidas) / diasAteOFim)) : Math.max(0, total - lidas));

/* ---------- estudo: o pomodoro (25 de foco, 5 de pausa, 15 a cada 4) ---------- */
export type Fase = { tipo: 'foco' | 'pausa' | 'pausa longa'; minutos: number };
export function pomodoro(focos: number, foco = 25, pausa = 5, longa = 15, cada = 4): Fase[] {
  const out: Fase[] = [];
  for (let i = 1; i <= focos; i++) {
    out.push({ tipo: 'foco', minutos: foco });
    if (i < focos) out.push(i % cada === 0 ? { tipo: 'pausa longa', minutos: longa } : { tipo: 'pausa', minutos: pausa });
  }
  return out;
}
/* quantos focos cabem num tempo de estudo (o alvo do dia em minutos) */
export const focosPara = (minutos: number, foco = 25) => Math.max(1, Math.round(minutos / foco));

/* ---------- treino: séries como no Homya ("3×10 · 40 kg") ---------- */
export type Serie = [kg: number, reps: number];
export function seriesTexto(s: Serie[]): string {
  if (!s.length) return '';
  const kgs = s.map(x => x[0]), reps = s.map(x => x[1]);
  const kg = (n: number) => (n > 0 ? ` · ${virgula(n)} kg` : '');
  if (kgs.every(k => k === kgs[0]) && reps.every(r => r === reps[0])) return `${s.length}×${reps[0]}${kg(kgs[0])}`;
  if (kgs.every(k => k === kgs[0])) return `${reps.join(', ')}${kg(kgs[0])}`;
  return `${s.length} séries · até ${virgula(Math.max(...kgs))} kg`;
}
/* volume (kg × repetições), para a evolução do exercício */
export const volume = (s: Serie[]) => s.reduce((a, [k, r]) => a + k * r, 0);

/* ---------- parar de…: dias sem, sem bronca. Recomeçar guarda a melhor marca; nada se apaga ---------- */
export type Parar = { desde: string; vezes: string[] }; // desde = quando parou; vezes = os dias em que aconteceu de novo
const dia = (s: string) => { const [a, m, d] = s.split('-').map(Number); return Date.UTC(a, m - 1, d); };
const diasEntre = (a: string, b: string) => Math.round((dia(b) - dia(a)) / 864e5);
export function diasSem(p: Parar, hoje: string) {
  const marcos = [p.desde, ...p.vezes.filter(v => v >= p.desde)].sort();
  const ultimo = marcos[marcos.length - 1];
  let melhor = 0;
  for (let i = 1; i < marcos.length; i++) melhor = Math.max(melhor, diasEntre(marcos[i - 1], marcos[i]));
  const agora = Math.max(0, diasEntre(ultimo, hoje));
  return { agora, melhor: Math.max(melhor, agora), total: Math.max(0, diasEntre(p.desde, hoje)) - (marcos.length - 1) };
}
/* o "Parar de…" de um hábito: as vezes guardadas e o começo. O começo é o dia que a pessoa escolheu (o desde do hábito, ao criar
   ou depois), senão o que ficou guardado (o Trazer do Homya), senão o começo do plano. As vezes de antes do começo não contam (ficam guardadas). */
export function pararDo(v: unknown, desde: string | undefined, inicio: string): Parar {
  let p: Partial<Parar> | null = null;
  try { p = v ? (JSON.parse(String(v)) as Parar) : null; } catch {}
  return { desde: desde ?? p?.desde ?? inicio, vezes: Array.isArray(p?.vezes) ? p.vezes : [] };
}
export const registrarVez = (p: Parar, dia: string): Parar => (p.vezes.includes(dia) ? p : { ...p, vezes: [...p.vezes, dia].sort() });

/* ---------- peso e medidas: a média de 7 dias tira o sobe e desce do dia a dia ---------- */
export type Anotacao = { dia: string; valor: number };
export function mediaDe7(lista: Anotacao[], ate: string): number | null {
  const vale = lista.filter(a => a.dia <= ate && diasEntre(a.dia, ate) < 7);
  return vale.length ? vale.reduce((s, a) => s + a.valor, 0) / vale.length : null;
}
/* a diferença desde o primeiro registro e na última semana (pela média) */
export function variacao(lista: Anotacao[], hoje: string) {
  const ord = [...lista].sort((a, b) => (a.dia < b.dia ? -1 : 1));
  if (!ord.length) return null;
  const agora = mediaDe7(ord, hoje)!;
  const semana = mediaDe7(ord, new Date(dia(hoje) - 7 * 864e5).toISOString().slice(0, 10));
  return { agora, desdeOComeco: agora - ord[0].valor, naSemana: semana === null ? null : agora - semana };
}

/* ---------- ciclo menstrual: a previsão pela média dos últimos ciclos (padrão 28 dias e 5 de menstruação) ---------- */
export function previsaoDoCiclo(inicios: string[], duracoes: number[] = []) {
  const ord = [...new Set(inicios)].sort();
  if (!ord.length) return null;
  const ciclos = ord.slice(1).map((d, i) => diasEntre(ord[i], d)).filter(n => n >= 15 && n <= 60).slice(-3);
  const ciclo = ciclos.length ? Math.round(ciclos.reduce((a, b) => a + b, 0) / ciclos.length) : 28;
  const dur = duracoes.filter(n => n > 0 && n < 15).slice(-3);
  const menstruacao = dur.length ? Math.round(dur.reduce((a, b) => a + b, 0) / dur.length) : 5;
  const proximo = new Date(dia(ord[ord.length - 1]) + ciclo * 864e5).toISOString().slice(0, 10);
  return { ciclo, menstruacao, proximo, comBase: ciclos.length };
}

/* ---------- jejum: horas desde a última refeição (passa da meia-noite) e a hora em que o jejum fecha ---------- */
export const horasDeJejum = (ultima: string, agora: string) => horasDeSono(ultima, agora);
export const fimDoJejum = (ultima: string, horas: number) => horaDeDeitar(ultima, -horas);
