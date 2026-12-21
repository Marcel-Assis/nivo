/* Mensagens entre empresa e candidato, dentro do Nivo (regras em supabase/migrations/20261221213000_mensagens.sql).
   Só empresa verificada começa a conversa, e só com quem se candidatou a uma vaga dela ou aceitou ser encontrado.
   O e-mail e o telefone do candidato nunca aparecem: ele passa um contato se quiser, escrevendo na conversa. */
import { supabase, traduzirErro } from './supabase';

export type Conversa = {
  id: string;
  empresa: string;
  candidato: string;
  vaga: string | null;
  bloqueada: boolean;
  atualizada_em: string;
  nomeEmpresa: string;
  nomeCandidato: string;
  tituloVaga: string | null;
  naoLidas: number;
  ultima: string | null;
};
export type Mensagem = { id: string; conversa: string; autor: string; da_empresa: boolean; texto: string; criada_em: string; lida_em: string | null };

const erro = (e: { message: string } | null) => (e ? { erro: traduzirErro(e.message) } : {});

/* lista as conversas do candidato (lado = 'candidato') ou da empresa (lado = id da empresa) */
export async function minhasConversas(usuario: string, lado: 'candidato' | { empresa: string }): Promise<Conversa[]> {
  let q = supabase.from('conversas').select('id, empresa, candidato, vaga, bloqueada, atualizada_em, empresas(nome), vagas(titulo)');
  q = lado === 'candidato' ? q.eq('candidato', usuario) : q.eq('empresa', lado.empresa);
  const { data, error } = await q.order('atualizada_em', { ascending: false });
  if (error) throw new Error(traduzirErro(error.message));
  const linhas = (data ?? []) as unknown as (Omit<Conversa, 'nomeEmpresa' | 'nomeCandidato' | 'tituloVaga' | 'naoLidas' | 'ultima'> & {
    empresas: { nome: string } | null;
    vagas: { titulo: string } | null;
  })[];
  if (!linhas.length) return [];
  const ids = linhas.map(l => l.id);
  const [{ data: msgs }, { data: perfis }] = await Promise.all([
    supabase.from('mensagens').select('conversa, autor, texto, criada_em, lida_em').in('conversa', ids).order('criada_em', { ascending: false }),
    lado === 'candidato'
      ? Promise.resolve({ data: [] as { id: string; nome: string | null }[] })
      : supabase.from('perfis').select('id, nome').in('id', linhas.map(l => l.candidato)),
  ]);
  return linhas.map(l => {
    const daqui = (msgs ?? []).filter(m => m.conversa === l.id);
    return {
      id: l.id,
      empresa: l.empresa,
      candidato: l.candidato,
      vaga: l.vaga,
      bloqueada: l.bloqueada,
      atualizada_em: l.atualizada_em,
      nomeEmpresa: l.empresas?.nome ?? 'Empresa',
      nomeCandidato: (perfis ?? []).find(p => p.id === l.candidato)?.nome || 'Candidato sem nome',
      tituloVaga: l.vagas?.titulo ?? null,
      naoLidas: daqui.filter(m => m.autor !== usuario && !m.lida_em).length,
      ultima: daqui[0]?.texto ?? null,
    };
  });
}

export async function lerConversa(usuario: string, id: string, lado: 'candidato' | { empresa: string }) {
  const todas = await minhasConversas(usuario, lado);
  return todas.find(c => c.id === id) ?? null;
}

export async function lerMensagens(conversa: string): Promise<Mensagem[]> {
  const { data, error } = await supabase.from('mensagens').select('*').eq('conversa', conversa).order('criada_em');
  if (error) throw new Error(traduzirErro(error.message));
  return (data ?? []) as Mensagem[];
}

/* marca como lidas as mensagens recebidas (a regra do banco só deixa quem recebeu mexer em lida_em) */
export async function marcarLidas(usuario: string, conversa: string) {
  await supabase.from('mensagens').update({ lida_em: new Date().toISOString() }).eq('conversa', conversa).neq('autor', usuario).is('lida_em', null);
}

export async function mandar(conversa: string, texto: string, daEmpresa: boolean) {
  const t = texto.trim();
  if (!t) return { erro: 'Escreva a mensagem.' };
  if (t.length > 2000) return { erro: 'A mensagem pode ter até 2.000 letras.' };
  const { error } = await supabase.from('mensagens').insert({ conversa, texto: t, da_empresa: daEmpresa });
  return erro(error);
}

/* a empresa chama o candidato: reaproveita a conversa se já existir */
export async function chamar(empresa: string, candidato: string, vaga?: string): Promise<{ id?: string; erro?: string }> {
  const { data: ja } = await supabase.from('conversas').select('id').eq('empresa', empresa).eq('candidato', candidato).maybeSingle();
  if (ja) return { id: ja.id };
  const { data, error } = await supabase.from('conversas').insert({ empresa, candidato, vaga: vaga ?? null }).select('id').single();
  if (error)
    return {
      erro: error.message.includes('limite de conversas')
        ? 'Sua empresa já começou 30 conversas hoje. Tente amanhã.'
        : 'Não deu para chamar esta pessoa. Só dá para chamar quem se candidatou a uma vaga sua ou aceitou ser encontrado.',
    };
  return { id: data.id };
}

export async function bloquear(conversa: string, bloqueada: boolean) {
  const { error } = await supabase.from('conversas').update({ bloqueada }).eq('id', conversa);
  return erro(error);
}
