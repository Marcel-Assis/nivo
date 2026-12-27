// nivo-conta (frente 09): "Baixar o que é meu" e "Excluir conta", as duas pedidas pelas lojas e pela LGPD.
// POST { acao: 'baixar' } devolve tudo o que o banco guarda da pessoa (conta_baixar: todas as tabelas com owner_id, públicas e privadas).
// POST { acao: 'excluir', confirmo: 'EXCLUIR' } apaga as linhas da pessoa em todas essas tabelas, os arquivos dela e o cadastro.
// Quem pede é sempre a própria pessoa (o token do login); a chave de serviço só existe aqui, nas variáveis da função.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ erro: 'só POST' }, 405);
  const url = Deno.env.get('SUPABASE_URL')!;
  const servico = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const admin = createClient(url, servico, { auth: { persistSession: false } });
  const { data: u, error: eu } = await admin.auth.getUser(token);
  if (eu || !u.user) return json({ erro: 'entre na sua conta' }, 401);
  const id = u.user.id;
  const corpo = (await req.json().catch(() => ({}))) as { acao?: string; confirmo?: string };

  try {
    if (corpo.acao === 'baixar') {
      /* conta_baixar junta todas as tabelas com owner_id (públicas e privadas): tabela nova de qualquer frente entra sozinha */
      const { data, error } = await admin.rpc('conta_baixar', { p_id: id });
      if (error) throw new Error('baixar: ' + error.message);
      return json({
        conta: { id, email: u.user.email, criada_em: u.user.created_at, entrou_com: (u.user.identities ?? []).map(i => i.provider) },
        banco: data ?? {},
      });
    }

    if (corpo.acao === 'excluir') {
      if (corpo.confirmo !== 'EXCLUIR') return json({ erro: 'falta confirmar' }, 400);
      /* os arquivos da pessoa (pasta com o id dela em cada balde) */
      const { data: baldes } = await admin.storage.listBuckets();
      for (const b of baldes ?? []) {
        const { data: arquivos } = await admin.storage.from(b.id).list(id, { limit: 1000 });
        if (arquivos?.length) await admin.storage.from(b.id).remove(arquivos.map(a => `${id}/${a.name}`));
      }
      /* as linhas, mesmo nas tabelas sem a ligação "apaga junto" com o cadastro; depois o cadastro */
      const { error: ed } = await admin.rpc('conta_apagar_dados', { p_id: id });
      if (ed) throw new Error('dados: ' + ed.message);
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw new Error('cadastro: ' + error.message);
      return json({ ok: true });
    }
    return json({ erro: 'ação desconhecida' }, 400);
  } catch (e) {
    console.error('nivo-conta', e);
    return json({ erro: 'não deu certo agora' }, 500);
  }
});
