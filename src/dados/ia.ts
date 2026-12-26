/* A conversa com a IA. Com login, pergunta à função nivo-ia (Claude, no servidor: a chave nunca fica no app);
   sem login, responde a IA de demonstração (exemplo.ts). Erro vira uma frase que diz o que fazer. */
import { responderExemplo } from './exemplo';
import { configurado, supabase } from './supabase';
import type { Area, CriarPorFrase, Mensagem, Plano, PropostaIA } from './tipos';
import type { Marcou, ParaOIvo } from '../assistente/porFrase';

/* a área que o Ivo sugere para o plano: uma que existe (id) ou uma nova (nova = true, só o nome) */
export type AreaSugerida = { id: string | null; nome: string; nova: boolean };
/* o que o Ivo guardou em "O que o Ivo sabe de você" nesta resposta (a conversa mostra "Guardei: …" com Desfazer) */
export type Lembrou = { id: string; texto: string; trocou: string | null };
/* a frase do 402 (o Ivo é do Plus); a conversa mostra junto o caminho para o plano feito à mão */
export const PLUS = 'O Ivo é do Nivo Plus. Você pode montar o seu plano à mão.';
/* frente 08: acabaram as conversas do mês (o texto vem pronto de limiteDoMes, com o número real) */
export const LIMITE_MES = 'limite do mês';
export function limiteDoMes(limite: number | null, plus: boolean) {
  return plus
    ? `Você usou as ${limite ?? ''} conversas deste mês com o Ivo. No dia 1º libera de novo. Até lá, tudo à mão segue igual.`
    : `Você usou as ${limite ?? ''} conversas da amostra do Ivo. No Plus são 100 no primeiro mês e 50 nos outros.`;
}

export type Resposta = {
  texto: string;
  plano: PropostaIA | null;
  area?: AreaSugerida | null;
  lembrou?: Lembrou[];
  marcou?: Marcou[];
  criar?: CriarPorFrase[];
  erro?: string;
  /* frente 08: conversas usadas no mês, para mostrar quantas faltam; tipoErro = LIMITE_MES quando acabaram */
  conversas?: { usadas: number; limite: number | null };
  tipoErro?: typeof LIMITE_MES;
};

/* o plano proposto vai junto do texto da IA no histórico, para ela saber o que mudar quando a pessoa pedir */
const comPlano = (m: Mensagem, planos: Plano[]) => {
  const p = m.plano ? planos.find(x => x.id === m.plano) : undefined;
  if (!p) return m.texto;
  const { nome, objetivo, semanas, habitos, tarefas, rotina, dicas } = p;
  return `${m.texto}\n\n[plano proposto] ${JSON.stringify({ nome, objetivo, semanas, habitos: habitos.map(({ id: _i, ...h }) => h), tarefas: tarefas.map(({ id: _i, ...t }) => t), rotina, dicas })}`;
};

/* area = a área de onde a pessoa veio (a conversa daquela área); areas vai junto para o Ivo sugerir onde o plano entra */
export async function perguntar(historico: Mensagem[], logado: boolean, planos: Plano[] = [], areas: Area[] = [], area?: string, doDia: ParaOIvo[] = []): Promise<Resposta> {
  const ultima = historico.at(-1)?.texto ?? '';
  if (!configurado || !logado) {
    /* a demonstração sugere a área pelo nome: se a pessoa já tem uma com esse nome, vale a dela */
    const r = responderExemplo(ultima);
    const igual = r.area && areas.find(x => x.nome.toLowerCase() === r.area!.nome.toLowerCase());
    return { ...r, area: igual ? { id: igual.id, nome: igual.nome, nova: false } : (r.area ?? null) };
  }
  const mensagens = historico.slice(-20).map(m => ({ role: m.quem === 'eu' ? 'user' : 'assistant', content: m.quem === 'ia' ? comPlano(m, planos) : m.texto }));
  const { data, error } = await supabase.functions.invoke('nivo-ia', { body: { mensagens, area, areas: areas.map(a => ({ id: a.id, nome: a.nome })), doDia } });
  if (error) {
    const st = (error as { context?: { status?: number } }).context?.status;
    if (st === 402) return { texto: '', plano: null, erro: PLUS };
    if (st === 429) {
      /* frente 08: o limite do mês vem com o número; o do dia é só a guarda contra abuso */
      const corpo = await (error as { context?: Response }).context?.json?.().catch(() => null);
      if (corpo?.erro === LIMITE_MES)
        return { texto: '', plano: null, erro: limiteDoMes(typeof corpo.limite === 'number' ? corpo.limite : null, corpo.acesso?.plus === true), tipoErro: LIMITE_MES };
      return { texto: '', plano: null, erro: 'Você chegou ao limite de mensagens de hoje. Amanhã libera de novo.' };
    }
    return { texto: '', plano: null, erro: 'Não consegui responder agora. Confira a internet e tente de novo.' };
  }
  const sug = data?.area as AreaSugerida | null | undefined;
  const valida = sug && typeof sug.nome === 'string' && (sug.nova || areas.some(a => a.id === sug.id)) ? sug : null;
  const lembrou = Array.isArray(data?.lembrou) ? (data.lembrou as Lembrou[]).filter(l => typeof l?.id === 'string' && typeof l?.texto === 'string') : [];
  const marcou = Array.isArray(data?.marcou) ? (data.marcou as Marcou[]).filter(m => typeof m?.chave === 'string') : [];
  const tipos = ['tarefa', 'anotacao', 'compra'];
  const criar = Array.isArray(data?.criar)
    ? (data.criar as CriarPorFrase[]).filter(c => tipos.includes(c?.tipo) && typeof c.nome === 'string' && c.nome.trim()).slice(0, 8)
    : [];
  const c = data?.uso?.conversas;
  const conversas = c && typeof c.usadas === 'number' ? { usadas: c.usadas, limite: typeof c.limite === 'number' ? c.limite : null } : undefined;
  return { texto: String(data?.texto ?? ''), plano: (data?.plano as PropostaIA) ?? null, area: valida, lembrou, marcou, criar, conversas };
}
