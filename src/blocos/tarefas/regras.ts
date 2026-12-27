/* Tarefas da frente 03: data, hora ("Sem hora | Escolher hora"), repetir, até quando, passos dentro e tempo gasto.
   Sem bronca: a que se repete e passou sem fazer não atrasa (vai para a próxima vez); a avulsa que passou fica em
   "Ficou para trás", que o Hoje mostra numa linha só, e dá para pular, adiar ou espalhar pelos próximos dias. */
import { entre, novoId, somarDias } from '../../dados/datas';
import { horaCurta, horaValida, diaValido, type DoPlano, type ItemHoje } from './comum';
import { caiEm, proxima, repetirValido, textoRepetir, type Repetir } from './repetir';

export type Passo = { id: string; nome: string; feito: boolean };

export type Tarefa = DoPlano & {
  id: string;
  area: string | null;
  nome: string;
  dia: string | null; // a próxima vez marcada; null = sem data ("algum dia")
  hora: string | null; // null = sem hora
  repetir: Repetir | null;
  inicio: string | null; // a primeira data: dá a grade da repetição
  ate: string | null; // repetir até este dia (inclusive)
  passos: Passo[];
  minutos: number; // tempo gasto, somado
  rodando: number | null; // cronômetro ligado desde (ms)
  feita: string | null; // dia em que terminou (a que repete só termina quando passa do "até")
  feitas: string[]; // dias em que foi feita (a que repete guarda as últimas 60)
  atualizado: number;
};

export const nova = (nome: string, o: Partial<Tarefa> = {}): Tarefa => ({
  id: novoId(), area: null, nome: nome.trim(), dia: null, hora: null, repetir: null, inicio: null, ate: null,
  passos: [], minutos: 0, rodando: null, feita: null, feitas: [], plano: null, etapa: null, atualizado: Date.now(),
  ...o, ...(o.dia && !o.inicio ? { inicio: o.dia } : {}),
});

const mudou = (t: Tarefa, m: Partial<Tarefa>): Tarefa => ({ ...t, ...m, atualizado: Date.now() });
const aberta = (t: Tarefa) => !t.feita;
const passouDoAte = (t: Tarefa, dia: string) => !!t.ate && dia > t.ate;

/* a que repete e passou sem fazer vai para a próxima vez a partir de hoje (a vez perdida não amontoa).
   "Depois de feita" fica para hoje. Passou do "até": termina sem bronca. Chame ao abrir o app e ao virar o dia. */
export function emDia(t: Tarefa, hoje: string): Tarefa {
  if (!aberta(t) || !t.repetir || !t.dia || t.dia >= hoje) return t;
  const d = t.repetir.tipo === 'depois' ? hoje : proxima(t.repetir, t.inicio ?? t.dia, somarDias(hoje, -1));
  if (passouDoAte(t, d)) return mudou(t, { feita: t.ate });
  return mudou(t, { dia: d, passos: t.passos.map(p => ({ ...p, feito: false })) });
}

/* feita neste dia. A que repete vai para a próxima vez (conta do maior entre a data marcada e o dia; "depois de feita",
   do dia) e os passos voltam a abrir. Para desfazer, a tela guarda a tarefa de antes (Desfazer). */
export function concluir(t: Tarefa, dia: string): Tarefa {
  const feitas = [...t.feitas.filter(x => x !== dia), dia].sort().slice(-60);
  if (!t.repetir || !t.dia) return mudou(t, { feita: dia, feitas, rodando: null });
  const base = t.repetir.tipo === 'depois' ? dia : t.dia > dia ? t.dia : dia;
  const d = proxima(t.repetir, t.inicio ?? t.dia, base);
  if (passouDoAte(t, d)) return mudou(t, { feita: dia, feitas, rodando: null });
  return mudou(t, { dia: d, feitas, rodando: null, passos: t.passos.map(p => ({ ...p, feito: false })) });
}

/* reabrir a avulsa que foi marcada sem querer (a que repete volta pelo Desfazer da tela) */
export const reabrir = (t: Tarefa, dia: string) => mudou(t, { feita: null, feitas: t.feitas.filter(x => x !== dia) });

/* pular esta vez: a que repete vai para a próxima; a avulsa vai para amanhã */
export function pular(t: Tarefa, hoje: string): Tarefa {
  if (!t.dia) return t;
  if (!t.repetir) return mudou(t, { dia: somarDias(t.dia < hoje ? hoje : t.dia, 1) });
  const d = proxima(t.repetir, t.inicio ?? t.dia, t.dia < hoje ? hoje : t.dia);
  return passouDoAte(t, d) ? mudou(t, { feita: hoje }) : mudou(t, { dia: d });
}

/* adiar para um dia escolhido (Amanhã, Próxima semana, Escolher dia). Na que repete, só esta vez muda. */
export const adiar = (t: Tarefa, dia: string) => (diaValido(dia) ? mudou(t, { dia }) : t);
export const semData = (t: Tarefa) => mudou(t, { dia: null, hora: null, repetir: null, inicio: null, ate: null });

/* mudar quando: a data nova também passa a ser o começo da grade da repetição */
export function marcar(t: Tarefa, dia: string | null, hora: string | null = t.hora, repetir: Repetir | null = t.repetir, ate: string | null = t.ate): Tarefa {
  if (!dia) return semData(t);
  const r = repetirValido(repetir);
  return mudou(t, { dia, inicio: dia, hora: horaValida(hora) ? hora : null, repetir: r, ate: r && ate && ate >= dia ? ate : null });
}

/* passos dentro */
export const comPasso = (t: Tarefa, nome: string) => (nome.trim() ? mudou(t, { passos: [...t.passos, { id: novoId(), nome: nome.trim(), feito: false }] }) : t);
export const marcarPasso = (t: Tarefa, id: string) => mudou(t, { passos: t.passos.map(p => (p.id === id ? { ...p, feito: !p.feito } : p)) });
export const semPasso = (t: Tarefa, id: string) => mudou(t, { passos: t.passos.filter(p => p.id !== id) });
export const passosFeitos = (t: Tarefa) => (t.passos.length ? `${t.passos.filter(p => p.feito).length} de ${t.passos.length}` : null);

/* cronômetro: liga, desliga e soma em minutos; "Quanto tempo levou" soma à mão */
export const ligar = (t: Tarefa, agora: number) => (t.rodando !== null ? t : mudou(t, { rodando: agora }));
export const desligar = (t: Tarefa, agora: number) =>
  t.rodando !== null ? mudou(t, { rodando: null, minutos: t.minutos + Math.max(0, Math.round((agora - t.rodando) / 60000)) }) : t;
export const somarTempo = (t: Tarefa, min: number) => mudou(t, { minutos: Math.max(0, t.minutos + Math.round(min)) });
export const textoTempo = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`);

/* cai neste dia? (para o Hoje e o calendário: a próxima vez marcada e as repetições previstas depois dela) */
export function caiNoDia(t: Tarefa, dia: string): boolean {
  if (!t.dia || dia < t.dia || passouDoAte(t, dia)) return false;
  if (dia === t.dia) return true;
  return !!t.repetir && t.repetir.tipo !== 'depois' && caiEm(t.repetir, t.inicio ?? t.dia, dia);
}

/* o que é de hoje: as abertas que caem hoje e as feitas hoje (essas no fim) */
export function noHoje(tarefas: Tarefa[], hoje: string): ItemHoje[] {
  const itens: ItemHoje[] = [];
  for (const t0 of tarefas) {
    const t = emDia(t0, hoje);
    const feitaHoje = t.feitas.includes(hoje) && (!!t.feita || !t.repetir || t.dia !== hoje);
    if (!feitaHoje && !(aberta(t) && t.dia === hoje)) continue;
    const det = [t.hora ? horaCurta(t.hora) : null, passosFeitos(t), t.repetir ? textoRepetir(t.repetir, t.inicio ?? undefined) : null].filter(Boolean);
    itens.push({ id: 'tarefa:' + t.id, origem: 'tarefa', area: t.area, titulo: t.nome, detalhe: det.slice(0, 2).join(' · ') || null, hora: t.hora, feito: feitaHoje, marcavel: true });
  }
  return itens;
}

/* as avulsas que passaram sem fazer, da mais antiga para a mais nova. O Hoje mostra só uma linha: textoFicou */
export const ficouParaTras = (tarefas: Tarefa[], hoje: string) =>
  tarefas.map(t => emDia(t, hoje)).filter(t => aberta(t) && !!t.dia && t.dia < hoje).sort((a, b) => (a.dia! < b.dia! ? -1 : 1));
export const textoFicou = (n: number) => (n === 0 ? null : n === 1 ? '1 coisa ficou para trás' : `${n} coisas ficaram para trás`);

/* espalhar o que ficou para trás pelos próximos dias, no máximo porDia em cada um, começando hoje (nada amontoa) */
export function espalhar(atrasadas: Tarefa[], hoje: string, porDia = 2, ocupados: Record<string, number> = {}): Tarefa[] {
  let d = hoje;
  return atrasadas.map(t => {
    while ((ocupados[d] ?? 0) >= porDia) d = somarDias(d, 1);
    ocupados[d] = (ocupados[d] ?? 0) + 1;
    return mudou(t, { dia: d });
  });
}

/* "Amanhã" aparece no Hoje depois das 20h, para ajeitar o dia seguinte */
export const mostrarAmanha = (agora: Date) => agora.getHours() >= 20;

/* o detalhe da data na lista da área: "hoje", "amanhã", "sex", "12 mar", "há 3 dias" */
export function quando(t: Tarefa, hoje: string): string | null {
  if (!t.dia) return null;
  const n = entre(hoje, t.dia);
  const h = t.hora ? ` às ${horaCurta(t.hora)}` : '';
  if (n === 0) return 'hoje' + h;
  if (n === 1) return 'amanhã' + h;
  if (n < 0) return n === -1 ? 'ontem' : `há ${-n} dias`;
  if (n < 7) return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][new Date(t.dia + 'T12:00:00').getDay()] + h;
  const [, m, d] = t.dia.split('-').map(Number);
  return `${d} ${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][m - 1]}` + h;
}

/* tarefa que vem de um plano do Nivo ou de um pacote do Homya: confere cada campo e completa o resto */
export function deFora(x: Record<string, unknown>, area: string | null, plano: DoPlano = { plano: null, etapa: null }): Tarefa | null {
  const nome = typeof x.nome === 'string' ? x.nome.trim().slice(0, 200) : '';
  if (!nome) return null;
  const dia = diaValido(x.dia) ? x.dia : null;
  const r = dia ? repetirValido(x.repetir) : null;
  return nova(nome, {
    area, ...plano, dia, inicio: dia,
    hora: dia && horaValida(x.hora) ? x.hora : null,
    repetir: r, ate: r && diaValido(x.ate) && x.ate >= dia! ? x.ate : null,
    passos: Array.isArray(x.passos) ? x.passos.filter((p): p is string => typeof p === 'string' && !!p.trim()).slice(0, 30).map(p => ({ id: novoId(), nome: p.trim(), feito: false })) : [],
  });
}

/* desmarcar no Hoje a que foi feita hoje (sem o Desfazer à mão): volta a abrir e, se repete, volta para hoje */
export function desmarcarHoje(t: Tarefa, hoje: string): Tarefa {
  if (!t.feitas.includes(hoje)) return t;
  return mudou(t, { feita: null, feitas: t.feitas.filter(x => x !== hoje), ...(t.repetir ? { dia: hoje } : {}) });
}
