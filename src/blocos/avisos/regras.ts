/* Frente 02 · o serviço de avisos: regras puras. Cada frente pede os avisos dela por uma "origem" (habitos, tarefas, remedios…)
   e o serviço junta tudo, respeitando o limite do dia e o silêncio da noite. Datas AAAA-MM-DD e horas HH:MM, no fuso do aparelho. */

/* um aviso: no horário, nos dias da semana (0 = domingo) ou numa data só */
export type Aviso = { id: string; titulo: string; texto?: string; hora: string; dias?: number[]; data?: string };
export type Preferencias = { ligado: boolean; silencioDe: string; silencioAte: string; porDia: number; origens: Record<string, boolean> };
export const PREFERENCIAS: Preferencias = { ligado: false, silencioDe: '22:00', silencioAte: '07:00', porDia: 12, origens: {} };

const min = (h: string) => { const [a, b] = h.split(':').map(Number); return a * 60 + (b || 0); };
export const horaValida = (h: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);

/* a hora cai no silêncio? (o silêncio pode passar da meia-noite: 22:00 às 07:00) */
export function noSilencio(hora: string, p: Pick<Preferencias, 'silencioDe' | 'silencioAte'>) {
  const h = min(hora), de = min(p.silencioDe), ate = min(p.silencioAte);
  if (de === ate) return false;
  return de < ate ? h >= de && h < ate : h >= de || h < ate;
}

/* o que vale: só origens ligadas, sem hora inválida nem no silêncio, e no máximo "porDia" em cada dia da semana
   (os primeiros pela hora ficam). Devolve também o que ficou de fora, para a tela dizer. */
export function escolher(porOrigem: Record<string, Aviso[]>, p: Preferencias) {
  if (!p.ligado) return { vale: [] as (Aviso & { origem: string })[], fora: 0 };
  const todos = Object.entries(porOrigem)
    .filter(([o]) => p.origens[o] !== false)
    .flatMap(([origem, l]) => l.map(a => ({ ...a, origem })))
    .filter(a => horaValida(a.hora) && !noSilencio(a.hora, p))
    .sort((a, b) => min(a.hora) - min(b.hora));
  const conta = new Map<string, number>(); // dia da semana ou data → quantos
  const vale: (Aviso & { origem: string })[] = [];
  let fora = 0;
  for (const a of todos) {
    const chaves = a.data ? [a.data] : (a.dias?.length ? a.dias : [0, 1, 2, 3, 4, 5, 6]).map(String);
    if (chaves.some(k => (conta.get(k) ?? 0) >= p.porDia)) { fora++; continue; }
    chaves.forEach(k => conta.set(k, (conta.get(k) ?? 0) + 1));
    vale.push(a);
  }
  return { vale, fora };
}

/* os avisos que já deviam ter tocado entre duas horas (para o aviso do navegador, que só toca com o app aberto) */
export function entre(vale: Aviso[], de: Date, ate: Date): Aviso[] {
  const dia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (dia(de) !== dia(ate)) de = new Date(ate.getFullYear(), ate.getMonth(), ate.getDate());
  const a0 = de.getHours() * 60 + de.getMinutes(), a1 = ate.getHours() * 60 + ate.getMinutes();
  return vale.filter(a => {
    const h = min(a.hora);
    if (!(h > a0 && h <= a1)) return false;
    return a.data ? a.data === dia(ate) : !a.dias?.length || a.dias.includes(ate.getDay());
  });
}
