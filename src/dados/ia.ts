/* A conversa com a IA. Com login, pergunta à função nivo-ia (Claude, no servidor: a chave nunca fica no app);
   sem login, responde a IA de demonstração (exemplo.ts). Erro vira uma frase que diz o que fazer. */
import { responderExemplo } from './exemplo';
import { configurado, supabase } from './supabase';
import type { Mensagem, Plano, PropostaIA } from './tipos';

export type Resposta = { texto: string; plano: PropostaIA | null; erro?: string };

/* o plano proposto vai junto do texto da IA no histórico, para ela saber o que mudar quando a pessoa pedir */
const comPlano = (m: Mensagem, planos: Plano[]) => {
  const p = m.plano ? planos.find(x => x.id === m.plano) : undefined;
  if (!p) return m.texto;
  const { nome, objetivo, semanas, habitos, tarefas, rotina, dicas } = p;
  return `${m.texto}\n\n[plano proposto] ${JSON.stringify({ nome, objetivo, semanas, habitos: habitos.map(({ id: _i, ...h }) => h), tarefas: tarefas.map(({ id: _i, ...t }) => t), rotina, dicas })}`;
};

export async function perguntar(historico: Mensagem[], logado: boolean, planos: Plano[] = []): Promise<Resposta> {
  const ultima = historico.at(-1)?.texto ?? '';
  if (!configurado || !logado) return responderExemplo(ultima);
  const mensagens = historico.slice(-20).map(m => ({ role: m.quem === 'eu' ? 'user' : 'assistant', content: m.quem === 'ia' ? comPlano(m, planos) : m.texto }));
  const { data, error } = await supabase.functions.invoke('nivo-ia', { body: { mensagens } });
  if (error) {
    const st = (error as { context?: { status?: number } }).context?.status;
    if (st === 429) return { texto: '', plano: null, erro: 'Você chegou ao limite de mensagens de hoje. Amanhã libera de novo.' };
    return { texto: '', plano: null, erro: 'Não consegui responder agora. Confira a internet e tente de novo.' };
  }
  return { texto: String(data?.texto ?? ''), plano: (data?.plano as PropostaIA) ?? null };
}
