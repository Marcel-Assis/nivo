// nivo-plus (frente 08): o aviso do RevenueCat quando alguém assina, renova, cancela ou perde o Nivo Plus.
// O app identifica a pessoa no RevenueCat pelo id da conta do Supabase (Purchases.logIn), então app_user_id = auth.users.id.
// O RevenueCat manda o cabeçalho Authorization com o segredo REVENUECAT_WEBHOOK_SECRET (configurado no painel dele e nas
// variáveis desta função). Com REVENUECAT_API_KEY (chave secreta da API v1), a função pergunta ao RevenueCat o estado real do
// direito "plus" em vez de confiar só no aviso; sem ela, usa a data de fim que vem no aviso.
// Grava por plus_da_loja() (só a service_role chama). Nenhum segredo fica no app nem no repositório.
import { createClient } from 'npm:@supabase/supabase-js@2';

const DIREITO = 'plus';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

type Evento = {
  type?: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  transferred_to?: string[];
  transferred_from?: string[];
  product_id?: string;
  new_product_id?: string;
  expiration_at_ms?: number | null;
};
type Estado = { ate: string | null; produto: string } | null;

/* compara sem vazar o tempo da comparação */
function igual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/* o estado do direito "plus" direto no RevenueCat (null = não deu para perguntar; ate no passado = sem Plus) */
async function perguntar(id: string): Promise<Estado | undefined> {
  const chave = Deno.env.get('REVENUECAT_API_KEY');
  if (!chave) return undefined;
  const r = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${chave}` } });
  if (!r.ok) return undefined;
  const s = (await r.json())?.subscriber;
  const d = s?.entitlements?.[DIREITO];
  if (!d) return { ate: new Date().toISOString(), produto: '' };
  return { ate: d.expires_date ?? null, produto: String(d.product_identifier ?? '') };
}

Deno.serve(async req => {
  if (req.method !== 'POST') return json({ erro: 'método' }, 405);
  const segredo = Deno.env.get('REVENUECAT_WEBHOOK_SECRET') ?? '';
  const veio = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!segredo || !igual(veio, segredo)) return json({ erro: 'sem permissão' }, 401);

  let e: Evento;
  try {
    e = (await req.json())?.event ?? {};
  } catch {
    return json({ erro: 'corpo' }, 400);
  }
  if (e.type === 'TEST') return json({ ok: true });

  /* a pessoa (ou as pessoas, numa transferência): só ids de conta do Nivo, nunca o id anônimo do RevenueCat */
  const conta = (x: unknown): x is string => typeof x === 'string' && UUID.test(x);
  const ids = new Set([e.app_user_id, e.original_app_user_id, ...(e.aliases ?? []), ...(e.transferred_to ?? [])].filter(conta));
  /* numa transferência, quem perdeu a assinatura também é conferido (o aviso só vai para o destino) */
  const perderam = new Set((e.transferred_from ?? []).filter(conta));
  for (const id of perderam) ids.add(id);
  if (!ids.size) return json({ ok: true, ignorado: 'sem conta' });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  for (const id of ids) {
    let estado = await perguntar(id);
    if (estado === undefined) {
      /* sem a chave da API: a data do aviso. Cancelar não tira o Plus (vale até o fim do período); expirar tira. */
      if (e.type === 'CANCELLATION' || e.type === 'BILLING_ISSUE') continue;
      const agora = new Date().toISOString();
      if (perderam.has(id) || e.type === 'EXPIRATION') estado = { ate: agora, produto: '' };
      else {
        const produto = e.new_product_id ?? e.product_id ?? '';
        /* a compra do vitalício vem sem validade de propósito: aí null (sem fim) é o certo */
        const vitalicio = /vitalicio/i.test(produto) && (e.type === 'INITIAL_PURCHASE' || e.type === 'NON_RENEWING_PURCHASE');
        if (e.expiration_at_ms) estado = { ate: new Date(e.expiration_at_ms).toISOString(), produto };
        else if (vitalicio) estado = { ate: null, produto };
        /* sem a data no aviso (a transferência não traz), não grava: null seria Plus sem fim */
        else continue;
      }
    }
    if (!estado) continue;
    const fundador = /fundador/i.test(estado.produto);
    const { error } = await db.rpc('plus_da_loja', { p_owner: id, p_produto: estado.produto, p_ate: estado.ate, p_fundador: fundador });
    if (error) return json({ erro: 'banco' }, 500); // o RevenueCat tenta de novo
  }
  return json({ ok: true });
});
