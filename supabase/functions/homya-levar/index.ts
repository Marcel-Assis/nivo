// Frente 07 · Trazer do Homya (combinado docs/integracao-homya.md v9, seção 4b).
// O app manda o código do Entrar com o Homya e o code_verifier. Aqui: troca pelo token do Homya, confere que o e-mail do Homya é o
// e-mail confirmado no Nivo, chama POST /nivo/levar, descarta o que não é da tabela da seção 4 (limpar.ts), guarda tudo com o id do
// Homya em do_homya (levar de novo atualiza, não duplica) e marca homya_trazido. O token do Homya NÃO é guardado nem devolvido.
// Devolve ao app o pacote já limpo: o app grava nas áreas, nos planos e nos itens da 03 pela fila dele (src/importar/mapear.ts).
import { Falha, json, cors, mesmoEmail, pessoaDoNivo, porta, respostaDeFalha, trocarCodigo } from '../_shared/homya.ts';
import { limparPacote, linhasDoHomya } from './limpar.ts';

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ erro: 'metodo' }, 405);
  try {
    const { db, eu } = await pessoaDoNivo(req);
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const t = await trocarCodigo(b.code, b.verifier, b.redirect);
    mesmoEmail(eu, t.access_token);
    const r = await porta('/nivo/levar', t.access_token);
    // o token morre aqui: não guardamos nem o access nem o refresh (seção 4b, passo 5)
    if (r.status === 401) throw new Falha(401, 'entrar_de_novo');
    if (r.status === 403) throw new Falha(403, 'homya_fechado');
    if (r.status !== 200) throw new Falha(503, 'homya_fora');
    const limpo = limparPacote(r.corpo);
    const agora = new Date().toISOString();
    const linhas = linhasDoHomya(limpo, eu.id, agora);
    for (let i = 0; i < linhas.length; i += 500) {
      const { error } = await db.from('do_homya').upsert(linhas.slice(i, i + 500), { onConflict: 'owner_id,parte,id_origem' });
      if (error) throw new Error(`do_homya: ${error.message}`);
    }
    const { error } = await db.from('homya_trazido').upsert({ owner_id: eu.id, levado_em: agora, contagem: limpo.contagem }, { onConflict: 'owner_id' });
    if (error) throw new Error(`homya_trazido: ${error.message}`);
    return json({ ok: true, levado_em: agora, ...limpo });
  } catch (e) {
    return respostaDeFalha(e);
  }
});
