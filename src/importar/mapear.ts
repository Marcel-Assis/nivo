/* Frente 07 · o pacote do Homya (homya.levar-para-nivo v1, já limpo pela função homya-levar) vira as coisas do Nivo:
   - hábitos e os registros deles → áreas (Saúde, Estudo, Hábitos; reaproveita a área de mesmo nome) com um plano "Do Homya" cada,
     e os feitos e registros de cada dia (mesma chave do Hoje: h:dia:plano:hábito);
   - tarefas, anotações, listas e compromissos "Só eu" → os itens da frente 03.
   Cada coisa usa o id do Homya como id no Nivo (é o id de origem): trazer de novo atualiza em vez de duplicar.
   - objetivos de juntar dinheiro e o que foi guardado → um plano de juntar cada, na área Dinheiro (Marcel, 27/12/2026: do dinheiro,
     o Nivo fica só com o objetivo, como plano; src/dados/juntar.ts).
   O resto (contas, gastos, bolsos, notas e resumos da semana, tarefas feitas) fica guardado como veio na tabela do_homya: as contas
   da casa continuam no Homya. Sem tela e sem rede: testado em mapear.test.mjs.
   Para a pessoa continuar de onde parou (conferido em 27/12/2026 contra os formatos de src/dados/regras/habitos/ do homya-app):
   - cada tipo lê o registro do jeito do Homya: o estudo anota minutos (o alvo vem em horas), o sono é por noite (o period 'week'
     do Homya só diz que a noite se repete), o "Parar de…" anota as recaídas (não é dia feito), o treino marca o dia com peso 0;
   - o que a página de cada tipo guarda além do número (o livro, o horário do sono, os dias sem, os pesos, o ciclo) vai em `extras`,
     com a mesma chave das telas (src/blocos/habitos/guardar.ts: plano:hábito, ou "ciclo");
   - os treinos (as fichas, os exercícios e a última carga de cada um) viram uma anotação na área Saúde, porque o Nivo ainda não tem
     a página do treino;
   - o que saiu dos dois apps ou é da casa (humor, tarefas da casa) e a rotina (outro formato; a do Nivo se monta em Você › Rotina)
     não viram hábito: ficam só em do_homya. */
import { diaDe, entre, novoId } from '../dados/datas';
import type { Area, Habito, Medida, Plano } from '../dados/tipos';
import { limparJuntar, semanasAte } from '../dados/juntar';
import type { CorArea } from '../tema/useCores';
import type { Tarefa } from '../blocos/tarefas/regras';
import type { Repetir } from '../blocos/tarefas/repetir';
import type { Nota, ItemNota } from '../blocos/notas/regras';
import type { Lista, ItemLista } from '../blocos/listas/regras';
import type { Compromisso } from '../blocos/agenda/regras';

type Linha = Record<string, unknown>;
export type Pacote = Record<string, Linha[]>;
export type Trazido = {
  areas: Area[]; // só as novas (as de mesmo nome já existentes são reaproveitadas)
  planos: Plano[];
  feitos: Record<string, number>;
  registros: Record<string, number>;
  tarefas: Tarefa[];
  notas: Nota[];
  listas: Lista[];
  compromissos: Compromisso[];
  /* o que cada página de tipo guarda além do número do dia (chave plano:hábito, ou "ciclo"), no formato de src/blocos/habitos/guardar.ts */
  extras: Record<string, Record<string, string | number>>;
};

/* em que área mora cada tipo de hábito do Homya (os nomes de tipo são os mesmos nos dois apps, P4 do combinado) */
const GRUPOS: { id: string; nome: string; cor: CorArea; tipos: string[] }[] = [
  { id: 'homya-saude', nome: 'Saúde', cor: 'a3', tipos: ['water', 'sleep', 'gym', 'run', 'steps', 'quit', 'number', 'fight', 'calm', 'fast', 'diet'] },
  { id: 'homya-estudo', nome: 'Estudo', cor: 'a1', tipos: ['read', 'study'] },
  { id: 'homya-habitos', nome: 'Hábitos', cor: 'a4', tipos: [] }, // o resto
];
const grupoDe = (kind: unknown) => GRUPOS.find(g => g.tipos.includes(String(kind))) ?? GRUPOS[2];
export const planoDoGrupo = (grupo: string) => `${grupo}-plano`;

/* a medida pronta de cada tipo (src/blocos/habitos/tipos.ts), para quando o Homya não diz a unidade */
const PRONTA: Record<string, Medida> = {
  water: { unidade: 'ml', alvo: 2000, passo: 250 }, sleep: { unidade: 'h', alvo: 8, passo: 0.5 }, read: { unidade: 'páginas', alvo: 20, passo: 5 },
  run: { unidade: 'km', alvo: 3, passo: 1 }, study: { unidade: 'min', alvo: 50, passo: 25 }, steps: { unidade: 'passos', alvo: 8000, passo: 1000 },
  habit: { unidade: 'vezes', alvo: 1, passo: 1 },
};
const SEM_MEDIDA = ['gym', 'quit', 'number', 'fight', 'diet'];
const FORA = ['done', 'archived', 'paused', 'deleted'];
/* não viram hábito: o humor saiu dos dois apps (P4), "tarefas da casa" é da casa, a rotina tem outro formato e o ciclo vai para
   Você › Ciclo (extras "ciclo"), atrás do aceite de saúde */
const NAO_E_HABITO = ['mood', 'tasks', 'rotina', 'cycle', 'meta', 'save', 'debt'];
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const txt = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null);
const quando = (l: Linha) => Date.parse(txt(l.updated_at) || txt(l.created_at)) || 0;
const dia = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d\d-\d\d/.test(v) ? v.slice(0, 10) : null);
/* timestamptz do Homya → o dia e a hora no fuso do aparelho */
const diaLocal = (v: unknown) => {
  const t = typeof v === 'string' ? Date.parse(v) : NaN;
  return Number.isFinite(t) ? diaDe(new Date(t)) : null;
};
const horaLocal = (v: unknown) => {
  const t = typeof v === 'string' ? Date.parse(v) : NaN;
  if (!Number.isFinite(t)) return null;
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const hora = (v: unknown) => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d/.test(v) ? v.slice(0, 5) : null);
const diasDaSemana = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x <= 6))].sort() : []);
const id40 = (v: unknown) => String(v ?? '').slice(0, 40);
/* passos ou itens que o Homya guarda como { t, d }, { title, done } ou texto */
function marcaveis(v: unknown): { texto: string; feito: boolean }[] {
  if (!Array.isArray(v)) return [];
  return v
    .map(x => (typeof x === 'string' ? { texto: x.trim(), feito: false } : x && typeof x === 'object' ? {
      texto: txt((x as Linha).t ?? (x as Linha).title ?? (x as Linha).text ?? (x as Linha).n ?? (x as Linha).nome, 200),
      feito: !!((x as Linha).d ?? (x as Linha).done ?? (x as Linha).feito),
    } : { texto: '', feito: false }))
    .filter(x => x.texto)
    .slice(0, 50);
}
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/* hábito do Homya → hábito do Nivo. Alvo por dia vira medida; alvo da semana ou do mês fica em texto (o Nivo marca o dia) */
export function habitoDe(g: Linha): Habito {
  const kind = String(g.kind ?? 'habit');
  const cfg = (g.cfg && typeof g.cfg === 'object' ? g.cfg : {}) as Linha;
  const alvo = num(g.target);
  const unidade = txt(g.unit, 20);
  const periodo = g.period == null ? null : String(g.period);
  const porDia = (periodo ?? 'day') === 'day';
  const pronta = PRONTA[kind];
  const porPeriodo = periodo === 'month' ? 'mês' : 'semana';
  const vir = (n: number) => String(n).replace('.', ',');
  let medida: Medida | null = null;
  let alvoTexto: string | null = null;
  let tipo: Habito['tipo'];
  let dias = diasDaSemana(cfg.wd);
  if (kind === 'study' && alvo && alvo > 0) {
    /* o alvo do estudo é em horas por dia, e cada registro anota minutos */
    const min = unidade === 'min' ? alvo : Math.round(alvo * 60);
    medida = { unidade: 'min', alvo: min, passo: Math.min(25, min) };
  } else if (kind === 'sleep' && alvo && alvo > 0) {
    /* horas por noite; period 'week' no Homya só diz que se repete. Os dias em que acorda no horário vêm em sleep.days */
    medida = { unidade: 'h', alvo, passo: 0.5 };
    const s = (g.sleep && typeof g.sleep === 'object' ? g.sleep : {}) as Linha;
    if (!dias.length) dias = diasDaSemana(s.days);
  } else if (kind === 'fast') {
    /* as horas de jejum (cfg.h); o alvo do Homya é quantos dias na semana */
    const h = num(cfg.h);
    medida = { unidade: 'h', alvo: h && h > 0 ? h : 16, passo: 1 };
    if (alvo && alvo > 0) alvoTexto = `${vir(alvo)} ${alvo === 1 ? 'dia' : 'dias'} por semana`;
  } else if (kind === 'run' && unidade === 'km' && alvo && alvo > 0) {
    /* km por semana: a medida é por corrida (o alvo da semana dividido pelos dias de correr), para os km de cada dia não se perderem */
    const vezes = dias.length || 3;
    medida = { unidade: 'km', alvo: Math.max(1, Math.round((alvo / vezes) * 10) / 10), passo: 1 };
    alvoTexto = `${vir(alvo)} km por semana`;
  } else if (kind === 'quit') {
    tipo = 'quit';
    if (alvo && alvo > 0) alvoTexto = `${vir(alvo)} dias sem`;
  } else if (kind === 'number') {
    tipo = 'numero';
    if (alvo && alvo > 0) alvoTexto = `chegar a ${vir(alvo)}${unidade ? ` ${unidade}` : ''}`;
  } else if (!SEM_MEDIDA.includes(kind) && alvo && alvo > 0 && porDia) {
    const u = unidade || pronta?.unidade || 'vezes';
    medida = { unidade: u, alvo, passo: pronta && pronta.unidade === u ? Math.min(pronta.passo, alvo) : alvo >= 10 ? Math.round(alvo / 4) : 1 };
  } else if (alvo && alvo > 0 && periodo) {
    alvoTexto = `${vir(alvo)}${unidade ? ` ${unidade}` : kind === 'habit' ? ' vezes' : ''} por ${porPeriodo}`;
  }
  if (kind === 'gym') {
    /* os dias de treinar são os dias das fichas (cfg.plan[].wd) */
    const fichas = Array.isArray(cfg.plan) ? (cfg.plan as Linha[]) : [];
    const wd = diasDaSemana(fichas.flatMap(f => (Array.isArray(f?.wd) ? (f.wd as unknown[]) : [])));
    if (wd.length) dias = wd;
  }
  return {
    id: id40(g.id), nome: txt(g.title, 80) || 'Hábito', alvo: alvoTexto, dias: dias.length ? dias : [0, 1, 2, 3, 4, 5, 6], hora: hora(cfg.at), medida,
    ...(tipo ? { tipo } : {}),
  };
}

/* "3×10 · 40 kg", "3 séries · até 42,5 kg" ou "10, 10, 8 · 40 kg", como o Homya mostra (treino.ts, series) */
function seriesTexto(r: Linha) {
  const [, sets, reps] = String(r.note ?? '').split('|');
  const kg = num(r.amount) ?? 0;
  const info = (r.info && typeof r.info === 'object' ? r.info : {}) as Linha;
  const s = Array.isArray(info.s) ? (info.s as unknown[]).map(y => (Array.isArray(y) ? { kg: num(y[0]) ?? 0, r: Math.round(num(y[1]) ?? 0) } : { kg: 0, r: 0 })) : [];
  const f = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
  if (s.length && new Set(s.map(y => y.kg)).size > 1) return `${s.length} séries · até ${f(Math.max(...s.map(y => y.kg)))} kg`;
  if (s.length && new Set(s.map(y => y.r)).size > 1) return `${s.map(y => y.r).join(', ')}${kg ? ` · ${f(kg)} kg` : ''}`;
  const n = s.length || Number(sets) || 0, rp = s[0]?.r || Number(reps) || 0;
  return [n && rp ? `${n}×${rp}` : n ? `${n} séries` : '', kg ? `${f(kg)} kg` : ''].filter(Boolean).join(' · ');
}
const curtoDia = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/* as fichas do treino, com a última vez de cada exercício, numa anotação: para a pessoa seguir com as cargas de onde parou */
function notaDoTreino(g: Linha, registros: Linha[], area: string, agora: number): Nota | null {
  const cfg = (g.cfg && typeof g.cfg === 'object' ? g.cfg : {}) as Linha;
  const exs = (Array.isArray(cfg.ex) ? (cfg.ex as Linha[]) : []).filter(x => x && txt(x.n));
  const nomeDe = (id: string) => txt(exs.find(x => String(x.id) === id)?.n) || id;
  const ultima = new Map<string, Linha>();
  for (const r of registros) {
    const ex = String(r.note ?? '').split('|')[0];
    const d = dia(r.on_day);
    if (!ex || ex.startsWith('@') || !d) continue;
    const a = ultima.get(ex);
    if (!a || String(a.on_day) < d) ultima.set(ex, r);
  }
  const linha = (id: string) => {
    const u = ultima.get(id);
    const s = u ? seriesTexto(u) : '';
    return `- ${nomeDe(id)}${s ? `: ${s}` : ''}${u ? ` (${curtoDia(dia(u.on_day)!)})` : ''}`;
  };
  const fichas = (Array.isArray(cfg.plan) ? (cfg.plan as Linha[]) : []).filter(f => f && Array.isArray(f.ex) && (f.ex as unknown[]).length);
  const partes: string[] = [];
  const usados = new Set<string>();
  for (const f of fichas) {
    const wd = diasDaSemana(f.wd);
    const ids = (f.ex as unknown[]).map(String);
    ids.forEach(i => usados.add(i));
    partes.push([`${txt(f.n, 60) || 'Treino'}${wd.length ? ` (${wd.map(d => SEMANA[d]).join(', ')})` : ''}`, ...ids.map(linha)].join('\n'));
  }
  /* exercício anotado fora das fichas (ou sem ficha nenhuma) */
  const soltos = [...new Set([...exs.map(x => String(x.id)), ...ultima.keys()])].filter(i => !usados.has(i) && ultima.has(i));
  if (soltos.length) partes.push([fichas.length ? 'Outros exercícios' : 'Exercícios', ...soltos.map(linha)].join('\n'));
  if (!partes.length) return null;
  const descanso = num(cfg.rest);
  if (descanso) partes.push(`Descanso entre séries: ${descanso} s`);
  return {
    id: `homya-t-${hash(String(g.id))}`, area, titulo: `${txt(g.title, 60) || 'Treino'} (do Homya)`,
    texto: `Suas fichas e a última carga de cada exercício no Homya.\n\n${partes.join('\n\n')}`, itens: [], pasta: null, fixada: true,
    arquivada: false, data: null, lembrete: null, atualizado: quando(g) || agora,
  };
}

function repetirDe(t: Linha): Repetir | null {
  const r = t.recurrence_days;
  const dias = diasDaSemana(r);
  if (dias.length) return { tipo: 'semana', dias, cada: 1 };
  const n = num(r);
  return n && n > 0 ? { tipo: 'dias', cada: Math.min(365, Math.round(n)) } : null;
}

/** Monta o que o Nivo grava. areasAntes: as áreas que a pessoa já tem (a de mesmo nome é reaproveitada). */
export function mapear(p: Pacote, areasAntes: Area[], hoje: string, agora = Date.now()): Trazido {
  const lista = (k: string) => (Array.isArray(p[k]) ? p[k] : []);
  const out: Trazido = { areas: [], planos: [], feitos: {}, registros: {}, tarefas: [], notas: [], listas: [], compromissos: [], extras: {} };

  /* hábitos: um plano "Do Homya" por grupo, dentro da área do grupo */
  const habitos = lista('habitos').filter(g => !FORA.includes(String(g.status ?? '')) && txt(g.title) && !NAO_E_HABITO.includes(String(g.kind ?? '')));
  const planoDe = new Map<string, { plano: string; habito: Habito; kind: string; g: Linha; area: string }>();
  for (const grupo of GRUPOS) {
    const doGrupo = habitos.filter(g => grupoDe(g.kind) === grupo);
    if (!doGrupo.length) continue;
    const mesma = areasAntes.find(a => a.nome.trim().toLowerCase() === grupo.nome.toLowerCase()) ?? areasAntes.find(a => a.id === grupo.id);
    const area = mesma ?? { id: grupo.id, nome: grupo.nome, cor: grupo.cor, criada: agora, atualizado: agora };
    if (!mesma) out.areas.push(area);
    const hs = doGrupo.map(habitoDe);
    const inicio = doGrupo.map(g => diaLocal(g.created_at)).filter((d): d is string => !!d).sort()[0] ?? hoje;
    const ini = inicio < hoje ? inicio : hoje;
    const plano: Plano = {
      id: planoDoGrupo(grupo.id), nome: `${grupo.nome} do Homya`, objetivo: 'Os hábitos que você tinha no Homya.',
      semanas: Math.max(52, Math.ceil((entre(ini, hoje) + 366) / 7)), inicio: ini, status: 'ativo',
      habitos: hs, tarefas: [], rotina: [], dicas: [], area: area.id, atualizado: agora,
    };
    out.planos.push(plano);
    hs.forEach((h, i) => planoDe.set(h.id, { plano: plano.id, habito: h, kind: String(doGrupo[i].kind ?? 'habit'), g: doGrupo[i], area: area.id }));
  }
  const registrosDe = (id: string) => lista('registros').filter(r => id40(r.goal_id) === id);

  /* o que cada página de tipo guarda além do número, para continuar de onde parou */
  for (const [id, ph] of planoDe) {
    const chave = `${ph.plano}:${id}`;
    const cfg = (ph.g.cfg && typeof ph.g.cfg === 'object' ? ph.g.cfg : {}) as Linha;
    const regs = registrosDe(id);
    if (ph.kind === 'sleep') {
      const s = (ph.g.sleep && typeof ph.g.sleep === 'object' ? ph.g.sleep : {}) as Linha;
      const dormiu = hora(s.bed), acordou = hora(s.wake);
      if (dormiu && acordou) out.extras[chave] = { dormiu, acordou };
    } else if (ph.kind === 'read') {
      /* o livro de agora (cfg.cur) ou o último que não terminou: as páginas e onde parou */
      const livros = (Array.isArray(cfg.books) ? (cfg.books as Linha[]) : []).filter(b => b && !b.done && !b.q);
      const l = livros.find(b => String(b.id) === String(cfg.cur)) ?? livros[livros.length - 1];
      const total = num(l?.n), lidas = num(l?.at);
      if (l && (total || lidas)) out.extras[chave] = { ...(total ? { total: String(total) } : {}), ...(lidas ? { lidas: String(lidas) } : {}) };
    } else if (ph.kind === 'quit') {
      /* desde quando parou e os dias em que aconteceu de novo (cada registro do Homya é uma recaída) */
      const desde = dia(cfg.since) ?? diaLocal(ph.g.created_at) ?? hoje;
      const vezes = [...new Set(regs.map(r => dia(r.on_day)).filter((d): d is string => !!d && d >= desde))].sort();
      out.extras[chave] = { tipo: 'quit', parar: JSON.stringify({ desde, vezes }) };
    } else if (ph.kind === 'number') {
      /* um peso por dia: vale o último anotado */
      const porDia = new Map<string, { v: number; em: number }>();
      for (const r of regs) {
        const d = dia(r.on_day), v = num(r.amount);
        if (!d || v == null) continue;
        const em = quando(r);
        const a = porDia.get(d);
        if (!a || a.em <= em) porDia.set(d, { v, em });
      }
      const pesos = [...porDia].sort(([a], [b]) => a.localeCompare(b)).map(([d, x]) => ({ dia: d, valor: x.v }));
      out.extras[chave] = { tipo: 'numero', ...(pesos.length ? { pesos: JSON.stringify(pesos) } : {}) };
    } else if (ph.kind === 'gym') {
      const n = notaDoTreino(ph.g, regs, ph.area, agora);
      if (n) out.notas.push(n);
    }
  }

  /* ciclo: os dias com fluxo viram os começos e os fins de Você › Ciclo (só aparece depois do aceite de saúde) */
  const ciclo = lista('habitos').find(g => g.kind === 'cycle' && !FORA.includes(String(g.status ?? '')));
  if (ciclo) {
    const comFluxo = [...new Set(registrosDe(id40(ciclo.id)).filter(r => (num(r.amount) ?? 0) > 0).map(r => dia(r.on_day)).filter((d): d is string => !!d))].sort();
    const inicios: string[] = [];
    const fins: Record<string, string> = {};
    let ini: string | null = null, ultimo: string | null = null;
    for (const d of comFluxo) {
      if (!ultimo || entre(ultimo, d) > 2) { if (ini && ultimo) fins[ini] = ultimo; ini = d; inicios.push(d); }
      ultimo = d;
    }
    if (ini && ultimo && entre(ultimo, hoje) > 2) fins[ini] = ultimo; // fluxo de até 2 dias atrás: o ciclo ainda está aberto
    if (inicios.length) out.extras.ciclo = { dados: JSON.stringify({ inicios, fins }) };
  }

  /* registros: soma por dia; com medida, o dia conta como feito ao chegar no alvo; sem medida, qualquer registro conta */
  const soma = new Map<string, number>();
  for (const r of lista('registros')) {
    const ph = planoDe.get(id40(r.goal_id));
    const d = dia(r.on_day);
    const v = num(r.amount);
    if (!ph || !d || v == null) continue;
    const chave = `h:${d}:${ph.plano}:${ph.habito.id}`;
    soma.set(chave, (soma.get(chave) ?? 0) + v);
  }
  for (const [chave, v] of soma) {
    const ph = planoDe.get(chave.split(':')[3])!;
    const quandoFoi = Date.parse(`${chave.split(':')[1]}T12:00:00`) || agora;
    /* a recaída do "Parar de…" e o peso anotado não são dia feito (ficam nos extras); o treino marca o dia com peso 0 */
    if (ph.kind === 'quit' || ph.kind === 'number') continue;
    if (ph.kind === 'gym') out.feitos[chave] = quandoFoi;
    else if (ph.habito.medida) {
      if (v > 0) out.registros[chave] = Math.round(v * 100) / 100;
      if (v >= ph.habito.medida.alvo) out.feitos[chave] = quandoFoi;
    } else if (v > 0) out.feitos[chave] = quandoFoi;
  }

  /* objetivos de juntar dinheiro: um plano cada, com o que foi guardado (os registros dele, em reais, viram centavos) */
  const guardar = lista('guardar').filter(g => !['archived', 'deleted'].includes(String(g.status ?? '')) && txt(g.title) && (num(g.target) ?? 0) > 0);
  if (guardar.length) {
    const mesma = areasAntes.find(a => a.nome.trim().toLowerCase() === 'dinheiro') ?? areasAntes.find(a => a.id === 'homya-dinheiro');
    const area = mesma ?? { id: 'homya-dinheiro', nome: 'Dinheiro', cor: 'a2' as CorArea, criada: agora, atualizado: agora };
    if (!mesma && !out.areas.some(a => a.id === area.id)) out.areas.push(area);
    for (const g of guardar) {
      const lancamentos = lista('registros')
        .filter(r => id40(r.goal_id) === id40(g.id) && dia(r.on_day) && num(r.amount))
        .map(r => ({ dia: dia(r.on_day)!, valor: Math.round(num(r.amount)! * 100) }))
        .sort((a, b) => a.dia.localeCompare(b.dia));
      const ate = dia(g.due)?.slice(0, 7) ?? null;
      const j = limparJuntar(Math.round(num(g.target)! * 100), ate, lancamentos);
      if (!j) continue;
      const ini = diaLocal(g.created_at) ?? hoje;
      const inicio = ini < hoje ? ini : hoje;
      out.planos.push({
        id: id40(g.id), nome: txt(g.title, 80), objetivo: 'O que você estava juntando no Homya.', semanas: semanasAte(inicio, j.ate), inicio,
        status: g.status === 'done' ? 'concluido' : 'ativo', habitos: [], tarefas: [], rotina: [], dicas: [], area: area.id, juntar: j, atualizado: quando(g) || agora,
      });
    }
  }

  /* tarefas "Só eu" */
  for (const t of lista('tarefas')) {
    const nome = txt(t.title);
    if (!nome) continue;
    const d = dia(t.due_date);
    const repetir = d ? repetirDe(t) : null;
    const feita = t.status === 'done' ? (diaLocal(t.completed_at) ?? d ?? hoje) : null;
    out.tarefas.push({
      id: id40(t.id), area: null, nome, dia: d, hora: d ? hora(t.due_time) : null, repetir, inicio: d, ate: repetir ? dia(t.repeat_until) : null,
      passos: marcaveis(t.subtasks).map(s => ({ id: novoId(), nome: s.texto, feito: s.feito })),
      minutos: 0, rodando: null, feita, feitas: feita ? [feita] : [], plano: null, etapa: null, atualizado: quando(t) || agora,
    });
  }

  /* anotações "Só eu" */
  for (const n of lista('anotacoes')) {
    const texto = txt(n.body, 20000);
    const itens: ItemNota[] = marcaveis(n.items).map(i => ({ id: novoId(), texto: i.texto, feito: i.feito }));
    if (!texto && !itens.length) continue;
    const lembraDia = diaLocal(n.remind_at);
    out.notas.push({
      id: id40(n.id), area: null, titulo: '', texto, itens, pasta: txt(n.folder, 40) || null, fixada: n.pinned === true,
      arquivada: n.archived === true, data: dia(n.due_on), lembrete: lembraDia ? { dia: lembraDia, hora: horaLocal(n.remind_at) ?? '09:00' } : null,
      atualizado: quando(n) || agora,
    });
  }

  /* listas "Só eu": as linhas do Homya com o mesmo nome de lista viram uma lista do Nivo */
  const porLista = new Map<string, Linha[]>();
  for (const x of lista('listas')) {
    if (!txt(x.title)) continue;
    const nome = txt(x.list, 40) || 'Minha lista';
    porLista.set(nome, [...(porLista.get(nome) ?? []), x]);
  }
  for (const [nome, linhas] of porLista) {
    const itens: ItemLista[] = linhas.map(x => ({
      id: id40(x.id), nome: txt(x.title), preco: num(x.price), link: /^https?:\/\//.test(txt(x.link, 500)) ? txt(x.link, 500) : null,
      feito: x.done === true ? (diaLocal(x.done_at) ?? hoje) : null, repetir: num(x.repeat_days) && num(x.repeat_days)! > 0 ? Math.round(num(x.repeat_days)!) : null, nota: null,
    }));
    const n = nome.toLowerCase();
    const tipo = /compra|mercado/.test(n) ? 'compras' : /desej|quero/.test(n) ? 'desejos' : /ler|livro/.test(n) ? 'ler' : 'outra';
    out.listas.push({ id: `homya-l-${hash(n)}`, area: null, nome, tipo, itens, arquivada: false, atualizado: Math.max(...linhas.map(quando)) || agora });
  }

  /* compromissos "Só eu" */
  for (const e of lista('compromissos')) {
    const nome = txt(e.title);
    const d = dia(e.on_day);
    if (!nome || !d) continue;
    const h = hora(e.at_time);
    const aviso = num(e.alert);
    out.compromissos.push({
      id: id40(e.id), area: null, nome, dia: d, hora: h, fim: h ? hora(e.end_time) : null, lugar: txt(e.place, 120) || null,
      aviso: aviso != null && aviso >= 0 ? Math.round(aviso) : null, todoAno: e.yearly === true, atualizado: quando(e) || agora,
    });
  }
  return out;
}

/** O resumo que a tela mostra depois de trazer ("3 hábitos, 12 tarefas…"); o que ficou guardado para depois vai à parte. */
export function resumo(t: Trazido, contagem: Record<string, number>) {
  const n = (k: number, um: string, varios: string) => (k ? `${k} ${k === 1 ? um : varios}` : null);
  const veio = [
    n(t.planos.reduce((s, p) => s + p.habitos.length, 0), 'hábito', 'hábitos'), n(t.tarefas.length, 'tarefa', 'tarefas'),
    n(t.notas.length, 'anotação', 'anotações'), n(t.listas.length, 'lista', 'listas'), n(t.compromissos.length, 'compromisso', 'compromissos'),
    n(t.planos.filter(p => p.juntar).length, 'objetivo de juntar dinheiro', 'objetivos de juntar dinheiro'),
  ].filter(Boolean) as string[];
  /* contas e gastos ficam guardados (do_homya), sem tela: as contas da casa continuam no Homya */
  const dinheiro = (contagem.contas ?? 0) + (contagem.gastos ?? 0) + (contagem.bolsos ?? 0);
  return { veio, dinheiro };
}
