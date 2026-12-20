/* A prova valendo (com conta): o servidor sorteia as perguntas sem as respostas, corrige e grava a nota.
   Os limites (3 por dia, 10 min de espera, 30 min para entregar) também ficam no servidor. */
import { supabase } from './supabase';

export type QuestaoServidor = { id: string; enunciado: string; opcoes: string[] };

function mensagem(msg: string) {
  if (msg.includes('limite')) return 'Você já usou as 3 tentativas de hoje nesta prova. Volte amanhã.';
  if (msg.includes('espera')) return `Espere um pouco antes de tentar de novo: ${msg.split('espera: ')[1] ?? ''}.`;
  if (msg.includes('tempo esgotado')) return 'O tempo de 30 minutos acabou. Comece de novo quando a próxima tentativa liberar.';
  if (msg.includes('fetch') || msg.includes('network')) return 'Sem internet. Conecte e tente de novo.';
  return 'Não deu para abrir a prova agora. Tente de novo em instantes.';
}

export async function sortearNoServidor(competencia: string) {
  const r = await supabase.rpc('sortear_prova', { p_competencia: competencia });
  if (r.error) return { erro: mensagem(r.error.message) };
  return { prova: r.data as { id: string; questoes: QuestaoServidor[] } };
}

/* respostas: id da questão -> índice da opção na ordem original */
export async function entregarNoServidor(prova: string, respostas: Record<string, number>) {
  const r = await supabase.rpc('entregar_prova', { p_prova: prova, p_respostas: respostas });
  if (r.error) return { erro: mensagem(r.error.message) };
  return { resultado: r.data as { acertos: number; total: number; aprovado: boolean; feita_em: string } };
}
