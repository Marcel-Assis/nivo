/* As conversas com o Nivo, como threads (Marcel, 27/12/2026): a pessoa começa uma nova quando quiser, vê a lista com um nome
   curto e volta a qualquer uma. Cada plano pode ter a sua: "Mudar com o Nivo" abre a conversa do plano, e o que sai dela muda
   o plano no lugar (conta como ajuste, não como plano novo). O que o Nivo sabe de você vale para todas.
   Antes (até 27/12/2026) havia uma conversa por área e a geral (Mensagem.area): elas viram conversas da lista, com o nome da
   área, e nada se perde. Para a IA vai só a conversa aberta (as últimas 20 mensagens), como antes. Tudo fica só no aparelho. */
import { datasNoComeco } from '../dados/etapas';
import type { Area, Conversa, Mensagem, Plano } from '../dados/tipos';

/* a conversa de antes: a de cada área e a geral */
export const GERAL = 'geral';
export const daAreaAntiga = (area: string) => `area:${area}`;
export const chaveAntiga = (m: Pick<Mensagem, 'area'>) => (m.area ? daAreaAntiga(m.area) : GERAL);
export const conversaDe = (m: Pick<Mensagem, 'area' | 'conversa'>) => m.conversa ?? chaveAntiga(m);

/* o nome curto, do começo da primeira frase da pessoa: até 6 palavras ou 42 letras */
export function nomeCurto(texto: string) {
  const t = texto.replace(/\s+/g, ' ').trim().replace(/[.!?…]+$/, '');
  if (!t) return 'Conversa';
  const palavras = t.split(' ');
  let nome = palavras.slice(0, 6).join(' ');
  if (nome.length > 42) nome = `${nome.slice(0, 41).trimEnd()}…`;
  else if (palavras.length > 6) nome = `${nome}…`;
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

/* quem já tinha conversas antes das threads: cada mensagem ganha a sua conversa, e cada conversa de antes entra na lista
   ("Conversa de Saúde", "Conversa geral"), na ordem em que foram faladas. Rodar de novo não muda nada. */
export function comConversas<T extends { conversa: Mensagem[]; conversas?: Conversa[]; areas: Area[] }>(d: T): T & { conversas: Conversa[] } {
  const conversas = d.conversas ?? [];
  if (d.conversas && d.conversa.every(m => m.conversa)) return d as T & { conversas: Conversa[] };
  const tem = new Set(conversas.map(c => c.id));
  const agora = Date.now();
  const n = d.conversa.length;
  /* a última mensagem de cada conversa de antes diz quando ela foi falada (a mais recente fica em cima) */
  const novas = new Map<string, Conversa>();
  d.conversa.forEach((m, i) => {
    const id = conversaDe(m);
    if (tem.has(id)) return;
    const t = agora - (n - i) * 1000;
    const area = m.area ? d.areas.find(a => a.id === m.area) : undefined;
    const antes = novas.get(id);
    /* uma conversa nova que ficou sem a linha da lista (não deveria): o nome sai da primeira frase */
    const nome = m.conversa && m.conversa !== chaveAntiga(m) ? nomeCurto(m.texto) : m.area ? `Conversa de ${area?.nome ?? 'uma área'}` : 'Conversa geral';
    novas.set(id, antes ? { ...antes, atualizada: t } : { id, nome, ...(m.area ? { area: m.area } : null), criada: t, atualizada: t });
  });
  return { ...d, conversa: d.conversa.map(m => (m.conversa ? m : { ...m, conversa: conversaDe(m) })), conversas: [...conversas, ...novas.values()] };
}

/* a lista: a falada por último em cima; só as que têm mensagem */
export function lista(conversas: Conversa[], mensagens: Mensagem[]) {
  const com = new Set(mensagens.map(conversaDe));
  return conversas.filter(c => com.has(c.id)).sort((a, b) => b.atualizada - a.atualizada);
}

/* a conversa de um plano: a que cuida dele (a mais recente, se houver mais de uma) */
export const conversaDoPlano = (conversas: Conversa[], plano: string) => conversas.filter(c => c.plano === plano).sort((a, b) => b.atualizada - a.atualizada)[0];

/* o nome na lista: a conversa de um plano mostra o nome do plano */
export const nomeDa = (c: Conversa, planos: Plano[]) => planos.find(p => p.id === c.plano && p.status !== 'proposta')?.nome ?? c.nome;

/* "hoje", "ontem", "12 dez" */
export function quando(t: number, agora = Date.now()) {
  const d = new Date(t);
  const h = new Date(agora);
  const meia = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dias = Math.round((meia(h) - meia(d)) / 86400000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
}

/* o que some e o que fica ao apagar uma conversa: as mensagens e os planos propostos que não foram começados somem; os planos
   começados, o que foi criado por ela e o que o Nivo sabe de você ficam */
export function aoApagar(id: string, mensagens: Mensagem[], planos: Plano[]) {
  const daqui = mensagens.filter(m => conversaDe(m) === id);
  const ids = new Set(daqui.map(m => m.plano).filter(Boolean));
  return {
    mensagens: daqui.length,
    propostas: planos.filter(p => ids.has(p.id) && p.status === 'proposta').map(p => p.id),
    comecados: planos.filter(p => ids.has(p.id) && p.status !== 'proposta').length,
  };
}

/* o plano desta conversa vai junto para o Nivo, curto (o Nivo ajusta o que existe, sem a pessoa contar de novo): nome, objetivo,
   semana de agora, etapas, hábitos, tarefas e rotina. Até 2500 letras. */
export function resumoDoPlano(p: Plano, dia: string) {
  const semana = Math.max(1, Math.min(p.semanas, Math.floor((Date.parse(dia) - Date.parse(p.inicio)) / 604800000) + 1));
  const o = {
    nome: p.nome,
    objetivo: p.objetivo,
    status: p.status,
    semanas: p.semanas,
    semanaAgora: semana,
    etapas: p.etapas?.map(e => e.nome),
    habitos: p.habitos.map(h => ({ nome: h.nome, dias: h.dias, ...(h.alvo ? { alvo: h.alvo } : null), ...(h.medida ? { medida: h.medida } : null) })),
    tarefas: p.tarefas.map(t => ({ nome: t.nome, dia: t.dia })),
    rotina: p.rotina.map(r => `${r.hora} ${r.nome}`),
  };
  return JSON.stringify(o).slice(0, 2500);
}

/* "Mudar com o Nivo": a versão nova entra no lugar do plano (mesmo id, mesma área). O hábito e a tarefa de mesmo nome ficam com
   o id de antes, para o que já foi marcado continuar valendo; o plano recomeça hoje, valendo (o pausado volta a andar). O que já
   foi guardado no objetivo de dinheiro fica. */
export function versaoNova(velho: Plano, novo: Plano, dia: string): Plano {
  const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const manter = <T extends { id: string; nome: string }>(antes: T[], depois: T[]) => {
    const usados = new Set<string>();
    return depois.map(x => {
      const v = antes.find(a => !usados.has(a.id) && igual(a.nome, x.nome));
      if (!v) return x;
      usados.add(v.id);
      return { ...x, id: v.id };
    });
  };
  const juntar = novo.juntar ? { ...novo.juntar, lancamentos: velho.juntar?.lancamentos ?? novo.juntar.lancamentos } : velho.juntar;
  const p: Plano = {
    ...novo,
    id: velho.id,
    area: velho.area ?? novo.area,
    ajuda: velho.ajuda,
    areaSugerida: undefined,
    status: 'ativo',
    inicio: dia,
    revisto: undefined,
    habitos: manter(velho.habitos, novo.habitos),
    tarefas: manter(velho.tarefas, novo.tarefas),
    juntar,
  };
  return datasNoComeco(p, dia);
}

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

/* a frase da confirmação: o que some e o que fica */
export function textoApagarConversa(o: ReturnType<typeof aoApagar>) {
  const some = [n(o.mensagens, 'mensagem', 'mensagens'), o.propostas.length ? n(o.propostas.length, 'objetivo proposto que você não começou', 'objetivos propostos que você não começou') : null].filter(Boolean).join(' e ');
  const fica = [o.comecados ? (o.comecados === 1 ? 'o objetivo que você começou nela' : 'os objetivos que você começou nela') : null, 'o que você criou por ela', 'o que o Nivo sabe de você'].filter(Boolean);
  return `Somem ${some}. Ficam ${fica.slice(0, -1).join(', ')} e ${fica.at(-1)}.`;
}

export function textoApagarTodas(mensagens: number, propostas: number) {
  return `Somem ${n(mensagens, 'mensagem', 'mensagens')}${propostas ? ` e ${n(propostas, 'objetivo proposto que você não começou', 'objetivos propostos que você não começou')}` : ''}. Ficam os objetivos que você começou, o que você criou nas conversas e o que o Nivo sabe de você.`;
}
