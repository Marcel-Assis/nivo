/* A evolução de um hábito (trazida do Desempenho e da Análise do Homya, 31/12/2026): o gráfico por 7 dias, 8 semanas ou 6 meses,
   os números do período, os recordes e o que ajuda ou atrapalha. Tudo calculado aqui com o que a pessoa anotou, sem IA e sem
   pedir nada ao banco. "Sem sequência que zera": os recordes só sobem e nenhum número conta dias seguidos. */
import { diaDaSemana, entre, somarDias } from '../../dados/datas';

/* de onde vem cada dia: se o dia era previsto, quanto foi anotado (no que se mede) e se chegou no alvo */
export type Fonte = {
  comeco: string; // o primeiro dia do hábito (antes dele não há o que contar)
  previsto: (dia: string) => boolean;
  valor: (dia: string) => number; // no que se mede, o número do dia; no só marcar, 1 ou 0
  feito: (dia: string) => boolean;
  alvo: number | null; // o alvo do dia, no que se mede; null no só marcar
  fmt: (v: number) => string;
};
export type Periodo = '7d' | '8s' | '6m';
export const PERIODOS: [Periodo, string][] = [
  ['7d', '7 dias'],
  ['8s', '8 semanas'],
  ['6m', '6 meses'],
];
export type Barra = { rotulo: string; v: number; destaque?: boolean; dica: string };
export type Numero = { rotulo: string; valor: string };
export type Grafico = { barras: Barra[]; alvo?: number; media?: number; numeros: Numero[]; rotulo: string; fmt: (v: number) => string };

const LETRA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const dm = (d: string) => `${Number(d.slice(8, 10))}/${MES[Number(d.slice(5, 7)) - 1]}`;
const media = (v: number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0);
const um = (n: number) => Math.round(n * 10) / 10;
const pct = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : 0);
const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

/* os dias de [de, ate) que contam: depois do começo e até hoje */
function diasDe(f: Fonte, de: string, ate: string, hoje: string) {
  const out: string[] = [];
  for (let d = de < f.comeco ? f.comeco : de; d < ate && d <= hoje; d = somarDias(d, 1)) out.push(d);
  return out;
}
/* um trecho de dias: no que se mede, a média por dia previsto (o dia previsto sem nada conta como zero) e a soma; no só marcar, os dias feitos */
function trecho(f: Fonte, dias: string[]) {
  const prev = dias.filter(d => f.previsto(d) || f.valor(d) > 0 || f.feito(d));
  const soma = prev.reduce((s, d) => s + f.valor(d), 0);
  const feitos = prev.filter(d => f.feito(d)).length;
  return { prev: prev.length, soma, porDia: prev.length ? soma / prev.length : 0, feitos };
}
const valorDe = (f: Fonte, t: ReturnType<typeof trecho>) => (f.alvo ? um(t.porDia) : t.feitos);

export function grafico(f: Fonte, periodo: Periodo, hoje: string): Grafico {
  const medido = !!f.alvo;
  const barras: Barra[] = [];
  let todos: string[] = [];
  if (periodo === '7d') {
    for (let i = 6; i >= 0; i--) {
      const d = somarDias(hoje, -i);
      const v = d < f.comeco ? 0 : medido ? f.valor(d) : f.feito(d) ? 1 : 0;
      barras.push({ rotulo: LETRA[diaDaSemana(d)], v, destaque: i === 0, dica: `${dm(d)}: ${medido ? f.fmt(v) : v ? 'feito' : 'não feito'}` });
      todos.push(d);
    }
  } else if (periodo === '8s') {
    const sem = somarDias(hoje, -diaDaSemana(hoje));
    for (let i = 7; i >= 0; i--) {
      const de = somarDias(sem, -7 * i);
      const ds = diasDe(f, de, somarDias(de, 7), hoje);
      const t = trecho(f, ds);
      const v = valorDe(f, t);
      barras.push({ rotulo: dm(de).split('/')[0], v, destaque: i === 0, dica: `Semana de ${dm(de)}: ${medido ? `${f.fmt(v)} por dia` : `${t.feitos} de ${t.prev} dias`}` });
      todos = todos.concat(ds);
    }
  } else {
    const [a, m] = hoje.split('-').map(Number);
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(a, m - 1 - i, 1);
      const de = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-01`;
      const prox = new Date(dt.getFullYear(), dt.getMonth() + 1, 1);
      const ate = `${prox.getFullYear()}-${String(prox.getMonth() + 1).padStart(2, '0')}-01`;
      const ds = diasDe(f, de, ate, hoje);
      const t = trecho(f, ds);
      const v = valorDe(f, t);
      barras.push({ rotulo: MES[dt.getMonth()], v, destaque: i === 0, dica: `${MES[dt.getMonth()]}: ${medido ? `${f.fmt(v)} por dia` : `${t.feitos} de ${t.prev} dias`}` });
      todos = todos.concat(ds);
    }
  }
  const t = trecho(f, todos);
  const numeros: Numero[] = [{ rotulo: 'Dias no alvo', valor: `${t.feitos} de ${t.prev}` }];
  if (medido) numeros.push({ rotulo: 'Média por dia', valor: f.fmt(um(t.porDia)) });
  const usadas = barras.filter((_, i) => periodo !== '7d' || todos[i] >= f.comeco);
  return {
    barras,
    alvo: medido ? (f.alvo ?? undefined) : undefined,
    media: usadas.length > 1 ? um(media(usadas.map(b => b.v))) : undefined,
    numeros,
    rotulo: medido ? `${f.fmt(1).replace(/^1\s?/, '')} por dia` : 'Dias feitos',
    fmt: medido ? f.fmt : (v: number) => String(v),
  };
}

/* ---------- Como você está: os últimos 7 dias contra as 4 semanas antes deles ---------- */
export type Trecho = { t: string; forte?: boolean; marca?: boolean };
export function comoEsta(f: Fonte, hoje: string): Trecho[] | null {
  const agora = trecho(f, diasDe(f, somarDias(hoje, -6), somarDias(hoje, 1), hoje));
  const antes = trecho(f, diasDe(f, somarDias(hoje, -34), somarDias(hoje, -6), hoje));
  if (!agora.prev) return null;
  if (f.alvo) {
    const out: Trecho[] = [{ t: 'Nos últimos 7 dias: ' }, { t: `${f.fmt(um(agora.porDia))} por dia`, forte: true }];
    if (antes.prev < 7) return [...out, { t: '. Com mais uma semana, dá para comparar com a sua média.' }];
    const d = pct(agora.porDia, antes.porDia);
    if (Math.abs(d) < 5) return [...out, { t: `, igual à sua média (${f.fmt(um(antes.porDia))}).` }];
    return [...out, { t: ', ' }, { t: d >= 100 ? 'mais que o dobro' : `${Math.abs(d)}% ${d > 0 ? 'mais' : 'menos'}`, marca: d > 0, forte: true }, { t: ` ${d >= 100 ? 'da' : 'que a'} sua média (${f.fmt(um(antes.porDia))}).` }];
  }
  const out: Trecho[] = [{ t: 'Nos últimos 7 dias: ' }, { t: `${agora.feitos} de ${plural(agora.prev, 'dia', 'dias')}`, forte: true }];
  if (antes.prev < 7) return [...out, { t: '.' }];
  const semanal = String(um((antes.feitos / antes.prev) * agora.prev)).replace('.', ',');
  if (agora.feitos === agora.prev) return [...out, { t: ': ' }, { t: 'todos os previstos', marca: true, forte: true }, { t: `. A sua média é ${semanal}.` }];
  return [...out, { t: `. A sua média é ${semanal}.` }];
}

/* ---------- Recordes: só sobem ---------- */
export function recordes(f: Fonte, hoje: string): Numero[] {
  const dias = diasDe(f, f.comeco, somarDias(hoje, 1), hoje);
  if (!dias.length) return [];
  const out: Numero[] = [];
  if (f.alvo) {
    const top = dias.reduce<string | null>((a, d) => (f.valor(d) > (a ? f.valor(a) : 0) ? d : a), null);
    if (top) out.push({ rotulo: 'Maior dia', valor: f.fmt(f.valor(top)) });
  }
  /* a semana com mais dias no alvo (de domingo a sábado) */
  let melhor = 0;
  for (let s = somarDias(f.comeco, -diaDaSemana(f.comeco)); s <= hoje; s = somarDias(s, 7)) {
    const n = diasDe(f, s, somarDias(s, 7), hoje).filter(d => f.feito(d)).length;
    if (n > melhor) melhor = n;
  }
  if (melhor) out.push({ rotulo: 'Melhor semana', valor: plural(melhor, 'dia', 'dias') });
  const total = f.alvo ? dias.reduce((s, d) => s + f.valor(d), 0) : dias.filter(d => f.feito(d)).length;
  if (total) out.push({ rotulo: 'Desde o começo', valor: f.alvo ? f.fmt(um(total)) : plural(total, 'dia', 'dias') });
  return out;
}

/* ---------- O que ajuda e o que atrapalha ---------- */
export type Descoberta = { id: string; titulo: string; detalhe: string; bom: boolean; peso: number; ideia?: string };
export const DIAS_ANALISE = 56;
export const MINIMO = 14;
const NOME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const NO = ['no domingo', 'na segunda', 'na terça', 'na quarta', 'na quinta', 'na sexta', 'no sábado'];
const mai = (s: string) => s[0].toUpperCase() + s.slice(1);

/* os dias analisados: até 8 semanas para trás, sem hoje (o dia ainda não acabou), só os previstos ou com algo anotado */
function analisados(f: Fonte, hoje: string) {
  return diasDe(f, somarDias(hoje, -DIAS_ANALISE), hoje, hoje).filter(d => f.previsto(d) || f.valor(d) > 0 || f.feito(d));
}
/* quantos dias faltam de registro para as primeiras descobertas */
export function faltamDias(f: Fonte, hoje: string) {
  return Math.max(0, MINIMO - analisados(f, hoje).length);
}
/* o número de cada dia que se compara: no que se mede, o valor; no só marcar, 100 (feito) ou 0, e a média vira "% dos dias" */
const nota = (f: Fonte, d: string) => (f.alvo ? f.valor(d) : f.feito(d) ? 100 : 0);
const fala = (f: Fonte, v: number) => (f.alvo ? f.fmt(um(v)) : `${Math.round(v)}% dos dias`);

export type Outro = { nome: string; fez: (dia: string) => boolean };
export function descobertas(f: Fonte, hoje: string, outros: Outro[] = []): Descoberta[] {
  const ds = analisados(f, hoje);
  if (ds.length < MINIMO) return [];
  const out: Descoberta[] = [];
  const m = (x: string[]) => media(x.map(d => nota(f, d)));
  const limiar = f.alvo ? 15 : 20; // diferença que se nota, em %

  /* 1. o fim de semana contra os outros dias */
  const fds = ds.filter(d => [0, 6].includes(diaDaSemana(d))),
    uteis = ds.filter(d => ![0, 6].includes(diaDaSemana(d)));
  if (fds.length >= 4 && uteis.length >= 8) {
    const a = m(fds),
      b = m(uteis),
      d = f.alvo ? pct(a, b) : Math.round(a - b);
    if (Math.abs(d) >= limiar)
      out.push({
        id: 'fds',
        bom: d > 0,
        peso: Math.abs(d),
        titulo: d < 0 ? 'O fim de semana atrapalha' : 'O fim de semana ajuda',
        detalhe: `${fala(f, a)} no sábado e no domingo, contra ${fala(f, b)} nos outros dias.`,
        ideia: d < 0 ? 'Ponha um aviso no sábado e no domingo, no horário em que você costuma fazer durante a semana.' : undefined,
      });
  }
  /* 2. o melhor e o pior dia da semana (3 dias de cada, no mínimo) */
  const porDia = Array.from({ length: 7 }, (_, i) => ds.filter(d => diaDaSemana(d) === i)).map((x, i) => ({ i, n: x.length, m: m(x) })).filter(x => x.n >= 3);
  if (porDia.length >= 3) {
    const melhor = porDia.reduce((a, x) => (x.m > a.m ? x : a)),
      pior = porDia.reduce((a, x) => (x.m < a.m ? x : a));
    const d = f.alvo ? pct(pior.m, melhor.m) : Math.round(pior.m - melhor.m);
    if (melhor.i !== pior.i && Math.abs(d) >= limiar * 1.5)
      out.push({
        id: 'dia',
        bom: false,
        peso: Math.abs(d) * 0.8,
        titulo: `${mai(NOME[melhor.i])} é o seu melhor dia`,
        detalhe: `${fala(f, melhor.m)} em média, contra ${fala(f, pior.m)} ${NO[pior.i]}, o dia mais difícil.`,
        ideia: `${mai(NO[pior.i])}, tente fazer mais cedo, antes de o dia apertar.`,
      });
  }
  /* 3. a tendência: as últimas 4 semanas contra as 4 de antes */
  const meio = somarDias(hoje, -28);
  const rec = ds.filter(d => d >= meio),
    ant = ds.filter(d => d < meio);
  if (rec.length >= 7 && ant.length >= 7) {
    const a = m(rec),
      b = m(ant),
      d = f.alvo ? pct(a, b) : Math.round(a - b);
    if (Math.abs(d) >= limiar)
      out.push({
        id: 'tend',
        bom: d > 0,
        peso: Math.abs(d) * 1.1,
        titulo: d > 0 ? 'Está melhorando' : 'Caiu nas últimas semanas',
        detalhe: `${fala(f, a)} nas últimas 4 semanas, contra ${fala(f, b)} nas 4 de antes.`,
        ideia: d < 0 ? 'Por 2 semanas, um alvo menor e fácil de bater ajuda a voltar ao ritmo.' : undefined,
      });
  }
  /* 4. o que anda junto: os dias com outro hábito seu feito contra os dias sem ele (5 de cada lado, diferença de 20% ou mais) */
  let junto: Descoberta | null = null;
  for (const o of outros) {
    const sim = ds.filter(d => o.fez(d)),
      nao = ds.filter(d => !o.fez(d));
    if (sim.length < 5 || nao.length < 5) continue;
    const a = m(sim),
      b = m(nao),
      d = f.alvo ? pct(a, b) : Math.round(a - b);
    if (Math.abs(d) < 20 || (junto && Math.abs(d) <= junto.peso)) continue;
    junto = {
      id: 'junto',
      bom: d > 0,
      peso: Math.abs(d),
      titulo: d > 0 ? `${o.nome} ajuda` : `${o.nome} atrapalha`,
      detalhe: `${fala(f, a)} nos dias com ${o.nome.toLowerCase()}, contra ${fala(f, b)} nos dias sem.`,
      ideia: d > 0 ? `Nos dias sem ${o.nome.toLowerCase()}, capriche um pouco mais aqui.` : undefined,
    };
  }
  if (junto) out.push(junto);
  return out.sort((a, b) => b.peso - a.peso).slice(0, 3);
}
/* a ideia da semana: a do que mais atrapalha */
export const ideiaDaSemana = (ds: Descoberta[]) => ds.find(d => !d.bom && d.ideia)?.ideia ?? ds.find(d => d.ideia)?.ideia ?? null;

/* começo do hábito: o início do plano (ou hoje, se o plano começa depois) */
export const comecoDe = (inicio: string, hoje: string) => (entre(inicio, hoje) >= 0 ? inicio : hoje);
