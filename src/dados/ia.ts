/* A conversa com a IA. Com login, pergunta à função nivo-ia (Claude, no servidor: a chave nunca fica no app);
   sem login, responde a IA de demonstração (exemplo.ts). Erro vira uma frase que diz o que fazer. */
import { responderExemplo } from './exemplo';
import { semMarkdown } from '../lib/semMarkdown';
import { fetch as fetchVivo } from 'expo/fetch';
import { SUPABASE_CHAVE, SUPABASE_URL, configurado, supabase } from './supabase';
import type { ComoDaArea } from './comoEsta';
import { TIPOS_CRIAR, type Area, type CriarPorFrase, type Mensagem, type Plano, type PropostaIA } from './tipos';
import type { Marcou, ParaOIvo } from '../assistente/porFrase';

/* a área que o Nivo sugere para o plano: uma que existe (id) ou uma nova (nova = true, só o nome) */
export type AreaSugerida = { id: string | null; nome: string; nova: boolean };
/* o que o Nivo guardou em "O que o Nivo sabe de você" nesta resposta (a conversa mostra "Guardei: …" com Desfazer) */
export type Lembrou = { id: string; texto: string; trocou: string | null };
/* a frase do 402 (a IA é do Plus); a conversa mostra junto o caminho para o plano feito à mão */
export const PLUS = 'Conversar com o Nivo faz parte do Nivo Plus. Você pode montar o seu objetivo à mão.';

/* quem pode usar o Nivo agora (a IA é do Plus): livre, amostra (o grátis: restam = planos que ainda cabem, o do onboarding e o
   do mês; ajustes = ajustes que ainda cabem; onboarding = o plano do onboarding ainda não saiu) ou fechado */
export type Acesso = { nivel: 'livre' | 'amostra' | 'fechado'; restam: number | null; ajustes?: number; onboarding?: boolean };

/* a linha do grátis, embaixo do campo: o que ainda cabe (o plano do começo, o do mês e os ajustes), em uma frase */
export function textoGratis(a: Acesso) {
  const aj = a.ajustes ?? 0;
  const ajustes = aj === 1 ? '1 ajuste' : `${aj} ajustes`;
  if (a.onboarding) return 'No grátis, eu monto o seu primeiro objetivo, com até 5 ajustes.';
  if ((a.restam ?? 0) > 0) return aj ? `Este mês cabe 1 objetivo novo. Você ainda tem ${ajustes}.` : 'Este mês cabe 1 objetivo novo, com 3 ajustes.';
  return aj ? `Você ainda tem ${ajustes} para os seus objetivos. No dia 1º libera um objetivo novo.` : 'No dia 1º libera um objetivo novo.';
}

/* frente 08: acabaram as conversas do mês (o texto vem pronto de limiteDoMes, com o número real) */
export const LIMITE_MES = 'limite do mês';
export function limiteDoMes(limite: number | null, plus: boolean) {
  return plus
    ? `Você usou as ${limite ?? ''} conversas deste mês com o Nivo. No dia 1º libera de novo. Até lá, tudo à mão segue igual.`
    : `Você usou as ${limite ?? ''} conversas do grátis deste mês. No dia 1º libera de novo. No Plus são 100 no primeiro mês e 50 nos outros.`;
}

export type Resposta = {
  texto: string;
  plano: PropostaIA | null;
  area?: AreaSugerida | null;
  lembrou?: Lembrou[];
  marcou?: Marcou[];
  criar?: CriarPorFrase[];
  opcoes?: string[];
  acesso?: Acesso;
  erro?: string;
  /* frente 08: conversas usadas no mês, para mostrar quantas faltam; tipoErro = LIMITE_MES quando acabaram */
  conversas?: { usadas: number; limite: number | null };
  tipoErro?: typeof LIMITE_MES;
};

const acessoValido = (a: unknown): Acesso | undefined => {
  const x = a as Partial<Acesso> | null;
  if (!x || !['livre', 'amostra', 'fechado'].includes(x.nivel as string)) return undefined;
  return {
    nivel: x.nivel as Acesso['nivel'],
    restam: typeof x.restam === 'number' ? x.restam : null,
    ...(typeof x.ajustes === 'number' ? { ajustes: x.ajustes } : {}),
    ...(typeof x.onboarding === 'boolean' ? { onboarding: x.onboarding } : {}),
  };
};

/* o acesso ao abrir a conversa (com conta); sem a função no banco, livre, como a função nivo-ia faz */
export async function lerAcesso(): Promise<Acesso> {
  if (!configurado) return { nivel: 'livre', restam: null };
  const { data, error } = await supabase.rpc('acesso_ia');
  return (!error && acessoValido(data)) || { nivel: 'livre', restam: null };
}

/* o plano proposto vai junto do texto da IA no histórico, para ela saber o que mudar quando a pessoa pedir */
const comPlano = (m: Mensagem, planos: Plano[]) => {
  const p = m.plano ? planos.find(x => x.id === m.plano) : undefined;
  if (!p) return m.texto;
  const { nome, objetivo, semanas, habitos, tarefas, rotina, dicas } = p;
  return `${m.texto}\n\n[plano proposto] ${JSON.stringify({ nome, objetivo, semanas, habitos: habitos.map(({ id: _i, ...h }) => h), tarefas: tarefas.map(({ id: _i, ...t }) => t), rotina, dicas })}`;
};

/* area = a área de onde a pessoa veio (a conversa daquela área); areas vai junto para o Nivo sugerir onde o plano entra */
/* a montagem ao vivo (supabase/functions/nivo-ia: Fase): cada busca na web e cada grupo do plano que começa */
export type Fase =
  | { fase: 'montando' }
  | { fase: 'buscando'; busca: string }
  | { fase: 'juntando' }
  | { fase: 'grupo'; grupo: 'etapas' | 'habitos' | 'tarefas' | 'listas' }
  /* a resposta enquanto é escrita: o texto inteiro até agora */
  | { fase: 'texto'; texto: string };

/* pede ao vivo: a resposta chega em partes (data: {fase} … data: {fim, status}); devolve o corpo final e o status */
async function aoVivo(body: Record<string, unknown>, sinal: AbortSignal | undefined, onFase: (f: Fase) => void): Promise<{ data: Record<string, unknown> | null; status: number }> {
  const { data: s } = await supabase.auth.getSession();
  const r = await fetchVivo(`${SUPABASE_URL}/functions/v1/nivo-ia`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${s.session?.access_token ?? SUPABASE_CHAVE}`, apikey: SUPABASE_CHAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, aoVivo: true }),
    signal: sinal,
  });
  /* frente 08: o 429 do limite do mês traz o número no corpo */
  if (!r.ok || !r.body) return { data: r.status === 429 ? await r.json().catch(() => null) : null, status: r.status || 500 };
  const leitor = r.body.getReader();
  const dec = new TextDecoder();
  let resto = '';
  let fim: { data: Record<string, unknown> | null; status: number } = { data: null, status: 500 };
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    resto += dec.decode(value, { stream: true });
    const partes = resto.split('\n\n');
    resto = partes.pop() ?? '';
    for (const p of partes) {
      const linha = p.split('\n').find(l => l.startsWith('data: '));
      if (!linha) continue;
      try {
        const o = JSON.parse(linha.slice(6));
        if (o && typeof o === 'object' && 'fim' in o) fim = { data: o.fim, status: Number(o.status) || 200 };
        else if (o?.fase) onFase(o.fase === 'texto' && typeof o.texto === 'string' ? { fase: 'texto', texto: semMarkdown(o.texto) } : (o as Fase));
      } catch {
        /* parte incompleta: espera a próxima */
      }
    }
  }
  return fim;
}

/* PARADO: a pessoa tocou em Parar (o pedido é cancelado e a geração para no servidor); a conversa não mostra erro */
export const PARADO = 'parado';

export async function perguntar(
  historico: Mensagem[],
  logado: boolean,
  planos: Plano[] = [],
  areas: Area[] = [],
  area?: string,
  doDia: ParaOIvo[] = [],
  sinal?: AbortSignal,
  onFase?: (f: Fase) => void,
  /* a conversa de um plano: o plano como está (resumoDoPlano), para o Nivo ajustar o que existe; conta como ajuste */
  doPlano?: string,
  /* Roda da Vida: o número e a nota de cada área (src/dados/roda.ts), para o Nivo saber por onde sugerir começar */
  /* como: as respostas da última vez em "Como está a área" (comoDaArea), para o plano partir do que a pessoa contou */
  naRoda: Record<string, { roda: number; nota: number | null; como?: ComoDaArea | null }> = {},
): Promise<Resposta> {
  const ultima = historico.at(-1)?.texto ?? '';
  if (!configurado || !logado) {
    /* a demonstração sugere a área pelo nome: se a pessoa já tem uma com esse nome, vale a dela */
    const r = responderExemplo(ultima);
    const igual = r.area && areas.find(x => x.nome.toLowerCase() === r.area!.nome.toLowerCase());
    return { ...r, area: igual ? { id: igual.id, nome: igual.nome, nova: false } : (r.area ?? null) };
  }
  const mensagens = historico.slice(-20).map(m => ({ role: m.quem === 'eu' ? 'user' : 'assistant', content: m.quem === 'ia' ? comPlano(m, planos) : m.texto }));
  const body = { mensagens, area, areas: areas.map(a => ({ id: a.id, nome: a.nome, ...(naRoda[a.id] ? { roda: naRoda[a.id].roda, ...(naRoda[a.id].nota !== null ? { nota: naRoda[a.id].nota } : null), ...(naRoda[a.id].como ? { como: naRoda[a.id].como } : null) } : null) })), doDia, ...(doPlano ? { plano: doPlano } : null) };
  let data: Record<string, unknown> | null = null;
  let st = 200;
  try {
    if (onFase) ({ data, status: st } = await aoVivo(body, sinal, onFase));
    else {
      const r = await supabase.functions.invoke('nivo-ia', { body, signal: sinal });
      data = r.data;
      st = r.error ? ((r.error as { context?: { status?: number } }).context?.status ?? 500) : 200;
      /* frente 08: o 429 do limite do mês traz o número no corpo */
      if (r.error && st === 429) data = (await (r.error as { context?: Response }).context?.json?.().catch(() => null)) ?? null;
    }
  } catch {
    st = 0;
  }
  if (sinal?.aborted) return { texto: '', plano: null, erro: PARADO };
  if (st !== 200 || !data) {
    if (st === 402) return { texto: '', plano: null, erro: PLUS, acesso: { nivel: 'fechado', restam: 0 } };
    if (st === 429 && data?.erro === LIMITE_MES) {
      const ac = data.acesso as Partial<Acesso> | undefined;
      return { texto: '', plano: null, erro: limiteDoMes(typeof data.limite === 'number' ? data.limite : null, ac?.nivel === 'livre'), tipoErro: LIMITE_MES };
    }
    if (st === 429) return { texto: '', plano: null, erro: 'Você chegou ao limite de mensagens de hoje. Amanhã libera de novo.' };
    /* st 0 = o pedido nem chegou (sem internet); o resto é erro do nosso lado, e a frase não culpa a internet */
    if (st === 0) return { texto: '', plano: null, erro: 'Não consegui responder agora. Confira a internet e tente de novo.' };
    return { texto: '', plano: null, erro: 'Deu um erro do nosso lado e não consegui responder. Tente de novo daqui a pouco.' };
  }
  const sug = data?.area as AreaSugerida | null | undefined;
  const valida = sug && typeof sug.nome === 'string' && (sug.nova || areas.some(a => a.id === sug.id)) ? sug : null;
  const lembrou = Array.isArray(data?.lembrou) ? (data.lembrou as Lembrou[]).filter(l => typeof l?.id === 'string' && typeof l?.texto === 'string') : [];
  const marcou = Array.isArray(data?.marcou) ? (data.marcou as Marcou[]).filter(m => typeof m?.chave === 'string') : [];
  /* todos os tipos que o servidor cria (antes ficavam só tarefa, anotação e compra, e o resto sumia da prévia sem aviso) */
  const tipos: readonly string[] = TIPOS_CRIAR;
  const criar = Array.isArray(data?.criar)
    ? (data.criar as CriarPorFrase[]).filter(c => tipos.includes(c?.tipo) && typeof c.nome === 'string' && c.nome.trim()).slice(0, 8)
    : [];
  const c = (data?.uso as { conversas?: { usadas?: unknown; limite?: unknown } } | undefined)?.conversas;
  const conversas = c && typeof c.usadas === 'number' ? { usadas: c.usadas, limite: typeof c.limite === 'number' ? c.limite : null } : undefined;
  return { texto: semMarkdown(String(data?.texto ?? '')), plano: (data?.plano as PropostaIA) ?? null, area: valida, lembrou, marcou, criar, opcoes: Array.isArray(data?.opcoes) ? (data.opcoes as unknown[]).filter((o): o is string => typeof o === 'string' && !!o.trim()).slice(0, 4) : [], acesso: acessoValido(data?.acesso), conversas };
}
