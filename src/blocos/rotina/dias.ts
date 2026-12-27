/* Frente 02 · Rotina: os tipos de dia (do acordar ao dormir) e a rotina que vale em cada dia.
   Cada tipo de dia tem os seus blocos (acordar, trabalho, academia, estudar, dormir). Qual tipo vale num dia vem da escala:
   dia de trabalho de cada turno, folga e folga saindo do plantão. Sem escala, vale a semana (dias úteis e fim de semana).
   Mudar um dia usa as mesmas exceções da escala (src/blocos/rotina/escala.ts). */
import { diaDeTrabalho, minutos, hora, type DiaDeTrabalho, type HistoricoEscala, type Mudancas } from './escala';

/* um bloco da rotina; sem fim, é um momento (acordar, remédio) */
export type BlocoRotina = { id: string; hora: string; fim?: string; nome: string };
export type TipoDeDia = { id: string; nome: string; acordar: string; dormir: string; blocos: BlocoRotina[] };

/* que tipo de dia vale em cada situação; "turnos" liga o id do turno ao tipo de dia */
export type ConfigRotina = {
  tipos: TipoDeDia[];
  escalas: HistoricoEscala;
  mudancas: Mudancas;
  trabalho?: string; // tipo do dia de trabalho, quando o turno não tem um próprio
  turnos?: Record<string, string>; // id do turno → id do tipo de dia
  folga?: string;
  saidaDaNoite?: string; // folga depois de um turno que virou a noite (ex.: "Dia de descanso")
  /* um dia com outro tipo escolhido à mão ("hoje é dia de folga, mas vou viajar") */
  porDia?: Record<string, string>;
};

export type RotinaDoDia = { dia: string; trabalho: DiaDeTrabalho; tipo: TipoDeDia | null; blocos: BlocoRotina[] };

const porId = (c: ConfigRotina, id?: string) => (id ? c.tipos.find(t => t.id === id) ?? null : null);

export function tipoDoDia(c: ConfigRotina, dia: string, trabalho = diaDeTrabalho(c.escalas, c.mudancas, dia)): TipoDeDia | null {
  const escolhido = porId(c, c.porDia?.[dia]);
  if (escolhido) return escolhido;
  if (trabalho.turno) return porId(c, c.turnos?.[trabalho.turno.id]) ?? porId(c, c.trabalho) ?? c.tipos[0] ?? null;
  if (trabalho.saidaDaNoite) return porId(c, c.saidaDaNoite) ?? porId(c, c.folga) ?? null;
  return porId(c, c.folga) ?? null;
}

const ordem = (a: BlocoRotina, b: BlocoRotina) => minutos(a.hora) - minutos(b.hora);

/* a rotina do dia: os blocos do tipo de dia em ordem; o bloco do trabalho segue o turno do dia (inclusive atrasado ou trocado) */
export function rotinaDoDia(c: ConfigRotina, dia: string): RotinaDoDia {
  const trabalho = diaDeTrabalho(c.escalas, c.mudancas, dia);
  const tipo = tipoDoDia(c, dia, trabalho);
  const blocos = (tipo?.blocos ?? []).filter(b => b.id !== 'trabalho');
  if (trabalho.turno) blocos.push({ id: 'trabalho', hora: trabalho.turno.inicio, fim: trabalho.turno.fim, nome: trabalho.turno.nome });
  return { dia, trabalho, tipo, blocos: blocos.sort(ordem) };
}

/* os buracos livres do dia, entre acordar e dormir, de pelo menos "minimo" minutos: onde cabe um hábito ou uma tarefa do plano.
   Um bloco que vira a noite ocupa até a meia-noite; um bloco sem fim ocupa 15 minutos. */
export function janelasLivres(r: RotinaDoDia, minimo = 20): { inicio: string; fim: string; minutos: number }[] {
  if (!r.tipo) return [];
  const acordar = minutos(r.tipo.acordar);
  let dormir = minutos(r.tipo.dormir);
  if (dormir <= acordar) dormir += 1440; // dorme depois da meia-noite
  const ocupado = r.blocos.map(b => {
    const i = minutos(b.hora);
    let f = b.fim ? minutos(b.fim) : i + 15;
    if (f <= i) f = 1440;
    return [i, f] as const;
  }).sort((a, b) => a[0] - b[0]);
  const out: { inicio: string; fim: string; minutos: number }[] = [];
  let cursor = acordar;
  for (const [i0, f] of ocupado) {
    const i = Math.min(i0, dormir); // o que começa depois de dormir não abre buraco depois da hora de dormir
    if (i - cursor >= minimo) out.push({ inicio: hora(cursor), fim: hora(i), minutos: i - cursor });
    cursor = Math.max(cursor, f);
  }
  if (dormir - cursor >= minimo) out.push({ inicio: hora(cursor), fim: hora(dormir), minutos: dormir - cursor });
  return out;
}

/* tempo livre do dia, em minutos (para a carga da semana que o Nivo propõe caber na rotina) */
export const livreNoDia = (r: RotinaDoDia, minimo = 20) => janelasLivres(r, minimo).reduce((a, j) => a + j.minutos, 0);

/* rotina pronta para quem não quer montar do zero: dia útil e fim de semana (a pessoa muda depois) */
export const ROTINA_INICIAL: TipoDeDia[] = [
  { id: 'util', nome: 'Dia de trabalho', acordar: '06:30', dormir: '23:00', blocos: [{ id: 'trabalho', hora: '08:00', fim: '17:00', nome: 'Trabalho' }] },
  { id: 'folga', nome: 'Folga', acordar: '08:00', dormir: '23:30', blocos: [] },
  { id: 'descanso', nome: 'Saindo do plantão', acordar: '13:00', dormir: '23:00', blocos: [] },
];
