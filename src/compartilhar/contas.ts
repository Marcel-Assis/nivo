/* Compartilhar nos stories (Marcel, 28/12/2026): o Nivo fica "social" só pela imagem que a pessoa manda para fora (Instagram,
   Facebook, WhatsApp, Snapchat), sem perfil, seguidores nem feed. Aqui ficam as contas, sem tela: o recap da semana, o marco de
   um hábito (pelo total de vezes, nunca por sequência que zera), a etapa a que a pessoa chegou e a medida do mês.
   Privacidade: peso (tipo 'numero'), quilos, calorias e o objetivo de dinheiro nunca entram; ciclo e remédios nem moram nos planos. */
import { diaDaSemana, entre, somarDias } from '../dados/datas';
import { etapasDe, fimDoPlano, valeNoDia } from '../dados/etapas';
import { medidaDe, valor } from '../dados/medidas';
import type { Area, Habito, Plano } from '../dados/tipos';
import type { CorArea } from '../tema/useCores';

/* as mesmas chaves de src/dados/loja.tsx (repetidas aqui para as contas rodarem sem o app, nos testes) */
const chaveHabito = (dia: string, p: string, h: string) => `h:${dia}:${p}:${h}`;
const chaveTarefa = (p: string, t: string) => `t:${p}:${t}`;

type Feitos = Record<string, number>;
type Registros = Record<string, number>;

/* a semana do recap vai de segunda a domingo; fica pronta no domingo às 18h e o Hoje mostra a linha até o fim da segunda */
export const HORA_DO_RECAP = 18;
export function fimDoRecap(dia: string, hora: number) {
  const dds = diaDaSemana(dia);
  if (dds === 0) return hora >= HORA_DO_RECAP ? dia : somarDias(dia, -7);
  return somarDias(dia, -dds);
}
export const recapNoHoje = (dia: string, hora: number) => (diaDaSemana(dia) === 0 && hora >= HORA_DO_RECAP) || diaDaSemana(dia) === 1;

/* o que não sai do aparelho numa imagem: o peso e o que se mede em quilos ou calorias */
const UNIDADES_FORA = ['kg', 'kcal', 'cal', 'g'];
export const podeMostrar = (h: Habito) => h.tipo !== 'numero' && !UNIDADES_FORA.includes(medidaDe(h)?.unidade ?? '');
const planosQueContam = (planos: Plano[]) => planos.filter(p => p.status !== 'proposta' && !p.juntar);

/* o hábito vale no dia (está nos dias dele, no tempo do plano e na etapa) */
const valeHabito = (p: Plano, h: Habito, dia: string) => dia >= p.inicio && dia <= fimDoPlano(p) && h.dias.includes(diaDaSemana(dia)) && valeNoDia(p, h.etapa, dia);
/* feito no dia: marcado, ou o registro chegou no alvo (o mesmo de src/assistente/revisao.ts) */
function feitoNoDia(p: Plano, h: Habito, dia: string, feitos: Feitos, registros: Registros) {
  const k = chaveHabito(dia, p.id, h.id);
  const m = medidaDe(h);
  return k in feitos || (!!m && (registros[k] ?? 0) >= m.alvo);
}

/* o placar de um dia: os passos previstos e os feitos, e os feitos de cada área */
function doDia(planos: Plano[], dia: string, feitos: Feitos, registros: Registros) {
  let previstos = 0;
  let feitosN = 0;
  const porArea: Record<string, number> = {};
  for (const p of planos) {
    const somar = (ok: boolean) => {
      if (!ok) return;
      feitosN++;
      if (p.area) porArea[p.area] = (porArea[p.area] ?? 0) + 1;
    };
    for (const h of p.habitos) {
      if (!valeHabito(p, h, dia)) continue;
      previstos++;
      somar(feitoNoDia(p, h, dia, feitos, registros));
    }
    for (const t of p.tarefas) {
      if (somarDias(p.inicio, t.dia) !== dia) continue;
      previstos++;
      somar(chaveTarefa(p.id, t.id) in feitos);
    }
  }
  return { previstos, feitos: feitosN, porArea };
}

export type Destaque = { habito: string; area?: { nome: string; cor: CorArea }; total: string; vezes: number };
export type Recap = {
  de: string;
  ate: string;
  feitos: number;
  previstos: number;
  /* os 7 dias, de segunda a domingo, com os passos feitos em cada um */
  dias: { dia: string; feitos: number }[];
  comFeito: number;
  melhor: string | null;
  areas: { id: string; nome: string; cor: CorArea; feitos: number }[];
  /* os passos feitos na semana anterior (para dizer "N a mais", nunca "N a menos") */
  antes: number;
  destaques: Destaque[];
};

export function recapDaSemana(planos: Plano[], areas: Area[], feitos: Feitos, registros: Registros, ate: string): Recap {
  const ps = planosQueContam(planos);
  const de = somarDias(ate, -6);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(de, i));
  const contas = dias.map(d => doDia(ps, d, feitos, registros));
  const porArea: Record<string, number> = {};
  contas.forEach(c => Object.entries(c.porArea).forEach(([a, n]) => (porArea[a] = (porArea[a] ?? 0) + n)));
  const feitosN = contas.reduce((s, c) => s + c.feitos, 0);
  const max = Math.max(0, ...contas.map(c => c.feitos));
  const antes = Array.from({ length: 7 }, (_, i) => doDia(ps, somarDias(de, i - 7), feitos, registros).feitos).reduce((a, b) => a + b, 0);
  return {
    de,
    ate,
    feitos: feitosN,
    previstos: contas.reduce((s, c) => s + c.previstos, 0),
    dias: dias.map((dia, i) => ({ dia, feitos: contas[i].feitos })),
    comFeito: contas.filter(c => c.feitos > 0).length,
    melhor: max > 0 ? dias[contas.findIndex(c => c.feitos === max)] : null,
    areas: areas
      .map(a => ({ id: a.id, nome: a.nome, cor: a.cor, feitos: porArea[a.id] ?? 0 }))
      .filter(a => a.feitos > 0)
      .sort((a, b) => b.feitos - a.feitos),
    antes,
    destaques: destaques(ps, areas, feitos, registros, de, ate),
  };
}

/* o que mais andou em cada área: o hábito que se mede com mais registrado na semana (14,2 km, 186 páginas), ou o que mais se fez */
function destaques(planos: Plano[], areas: Area[], feitos: Feitos, registros: Registros, de: string, ate: string): Destaque[] {
  const melhores = new Map<string, Destaque & { peso: number }>();
  for (const p of planos) {
    const area = areas.find(a => a.id === p.area);
    for (const h of p.habitos) {
      if (!podeMostrar(h)) continue;
      const m = medidaDe(h);
      let soma = 0;
      let vezes = 0;
      for (let d = de; d <= ate; d = somarDias(d, 1)) {
        soma += registros[chaveHabito(d, p.id, h.id)] ?? 0;
        if (feitoNoDia(p, h, d, feitos, registros)) vezes++;
      }
      if (!vezes && !soma) continue;
      const medido = !!m && m.unidade !== 'vezes' && soma > 0;
      const d: Destaque & { peso: number } = {
        habito: h.nome,
        area: area ? { nome: area.nome, cor: area.cor } : undefined,
        total: medido ? valor(soma, m!.unidade) : vezes === 1 ? '1 vez' : `${vezes} vezes`,
        vezes,
        peso: (medido ? 1000 : 0) + vezes,
      };
      const chave = p.area ?? p.id;
      if ((melhores.get(chave)?.peso ?? -1) < d.peso) melhores.set(chave, d);
    }
  }
  return [...melhores.values()]
    .sort((a, b) => b.peso - a.peso)
    .slice(0, 3)
    .map(({ peso: _, ...d }) => d);
}

/* os marcos de um hábito, pelo total de dias feitos (a 10ª, a 30ª vez…): somam, nunca zeram */
export const MARCOS = [10, 30, 50, 100, 150, 200, 300, 365, 500, 750, 1000];
export type Marco = { plano: string; habito: string; nome: string; n: number; desde: string; alvo: string | null; area?: { nome: string; cor: CorArea } };

/* os dias em que o hábito foi feito, em ordem (marcado ou com o registro no alvo) */
function diasFeitos(p: Plano, h: Habito, feitos: Feitos, registros: Registros) {
  const fim = `:${p.id}:${h.id}`;
  const m = medidaDe(h);
  const dias = new Set<string>();
  for (const k of Object.keys(feitos)) if (k.startsWith('h:') && k.endsWith(fim)) dias.add(k.slice(2, 12));
  if (m) for (const [k, v] of Object.entries(registros)) if (k.startsWith('h:') && k.endsWith(fim) && v >= m.alvo) dias.add(k.slice(2, 12));
  return [...dias].sort();
}

/* o marco que o hábito atingiu no dia (feito no dia e o total bateu num dos MARCOS), ou null */
export function marcoDoDia(p: Plano, h: Habito, areas: Area[], feitos: Feitos, registros: Registros, dia: string): Marco | null {
  if (!podeMostrar(h) || p.juntar || h.tipo === 'quit') return null;
  const dias = diasFeitos(p, h, feitos, registros).filter(d => d <= dia);
  if (dias[dias.length - 1] !== dia || !MARCOS.includes(dias.length)) return null;
  const area = areas.find(a => a.id === p.area);
  return { plano: p.id, habito: h.id, nome: h.nome, n: dias.length, desde: dias[0], alvo: h.alvo, area: area ? { nome: area.nome, cor: area.cor } : undefined };
}

/* a etapa a que a pessoa chegou há até 2 dias (para a linha do Hoje), ou a última a que chegou (para a página do plano) */
export type Chegada = { plano: string; nomePlano: string; n: number; total: number; etapas: string[]; semana: number; semanas: number; dia: string };
export function chegadaDe(p: Plano, dia: string, recente = true): Chegada | null {
  if (p.juntar || !p.etapas?.length) return null;
  const es = etapasDe(p);
  let i = -1;
  es.forEach((e, j) => e.chegou && e.chegou <= dia && (i < 0 || e.chegou >= es[i].chegou!) && (i = j));
  if (i < 0 || (recente && entre(es[i].chegou!, dia) > 2)) return null;
  const semana = Math.min(p.semanas, Math.max(1, Math.floor(entre(p.inicio, es[i].chegou!) / 7) + 1));
  return { plano: p.id, nomePlano: p.nome, n: i + 1, total: es.length, etapas: es.map(e => e.nome), semana, semanas: p.semanas, dia: es[i].chegou! };
}

/* a medida do mês de um hábito: o total, por semana (1–7, 8–14…), quantos dias e o maior dia */
export type Mes = { habito: string; unidade: string; total: string; numero: string; dias: number; maior: string | null; semanas: { rotulo: string; valor: number; texto: string }[]; mes: string };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const nomeDoMes = (dia: string) => MESES[Number(dia.slice(5, 7)) - 1];

export function medidaDoMes(p: Plano, h: Habito, registros: Registros, dia: string): Mes | null {
  const m = medidaDe(h);
  if (!m || m.unidade === 'vezes' || !podeMostrar(h) || p.juntar) return null;
  const primeiro = `${dia.slice(0, 8)}01`;
  const valores: number[] = [];
  for (let d = primeiro; d <= dia && d.slice(0, 7) === dia.slice(0, 7); d = somarDias(d, 1)) valores.push(registros[chaveHabito(d, p.id, h.id)] ?? 0);
  const soma = valores.reduce((a, b) => a + b, 0);
  if (!soma) return null;
  const semanas = [0, 7, 14, 21, 28]
    .filter(i => i < valores.length)
    .map(i => {
      const v = valores.slice(i, i + 7).reduce((a, b) => a + b, 0);
      const fim = Math.min(i + 7, valores.length);
      return { rotulo: `${i + 1}–${fim}`, valor: v, texto: valor(v, m.unidade).replace(` ${m.unidade}`, '').replace(' L', '') };
    });
  const maior = Math.max(...valores);
  const total = valor(soma, m.unidade);
  const [numero] = total.split(' ');
  return {
    habito: h.nome,
    unidade: total.slice(numero.length + 1),
    total,
    numero,
    dias: valores.filter(v => v > 0).length,
    maior: maior > 0 ? valor(maior, m.unidade) : null,
    semanas,
    mes: nomeDoMes(dia),
  };
}

/* "21 a 27 de dez" */
const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function periodo(de: string, ate: string) {
  const [, m1, d1] = de.split('-').map(Number);
  const [, m2, d2] = ate.split('-').map(Number);
  return m1 === m2 ? `${d1} a ${d2} de ${MES_CURTO[m2 - 1]}` : `${d1} de ${MES_CURTO[m1 - 1]} a ${d2} de ${MES_CURTO[m2 - 1]}`;
}
export const diaPorExtenso = (dia: string) => {
  const [, m, d] = dia.split('-').map(Number);
  return `${d} de ${MESES[m - 1]}`;
};
export const NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
