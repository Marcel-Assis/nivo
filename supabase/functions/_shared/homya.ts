// Frente 07: o que as funções homya-levar e homya-hoje usam para falar com o Homya (combinado docs/integracao-homya.md v9, seções 4b e 10).
// O Nivo entra no Homya pelo OAuth do Supabase do Homya (cliente Public, PKCE, sem segredo). O client_id não é segredo.
// Nada do banco do Homya passa por aqui além das portas /nivo/* da função homya-mcp, sempre por POST.
import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';

export const HOMYA = 'https://btxhdniugpyfmhtspiqj.supabase.co';
export const CLIENT_ID = '2c48ec98-8186-429f-8f47-18ee078e93c9';
/* os endereços de volta cadastrados no cliente Nivo do painel do Homya (o do app instalado entra quando o Gus acrescentar lá) */
export const VOLTAS = ['https://homya.app/nivo/homya/volta', 'https://nivo.marcel-hrzn.workers.dev/homya/volta', 'nivo://homya/volta'];

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
export const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

/* um erro que já sabe o que a tela mostra: codigo curto para o app, status http */
export class Falha extends Error {
  constructor(public status: number, public codigo: string, msg = codigo) {
    super(msg);
  }
}

export type Tokens = { access_token: string; refresh_token: string | null; expira: number };

async function pedirToken(campos: Record<string, string>): Promise<Tokens> {
  const r = await fetch(`${HOMYA}/auth/v1/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, ...campos }),
  });
  const t = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok || typeof t.access_token !== 'string') {
    // código usado, vencido ou de outro verificador; refresh token já trocado ou revogado: a pessoa entra com o Homya de novo
    if (r.status === 400 || r.status === 401) throw new Falha(401, 'entrar_de_novo', String(t.error ?? r.status));
    throw new Falha(503, 'homya_fora', String(t.error ?? r.status));
  }
  const exp = Number(t.expires_in) > 0 ? Number(t.expires_in) : 3600;
  return { access_token: t.access_token, refresh_token: typeof t.refresh_token === 'string' ? t.refresh_token : null, expira: Date.now() + exp * 1000 };
}

/** Troca o código do Entrar com o Homya pelos tokens (authorization_code com PKCE). */
export function trocarCodigo(code: unknown, verifier: unknown, redirect: unknown): Promise<Tokens> {
  if (typeof code !== 'string' || !code || code.length > 512) throw new Falha(400, 'codigo');
  if (typeof verifier !== 'string' || !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) throw new Falha(400, 'verificador');
  if (typeof redirect !== 'string' || !VOLTAS.includes(redirect)) throw new Falha(400, 'volta');
  return pedirToken({ grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier });
}

/** Um access token novo pelo refresh token (o Supabase troca o refresh token a cada uso: guardar o novo). */
export const renovar = (refresh: string) => pedirToken({ grant_type: 'refresh_token', refresh_token: refresh });

/** O e-mail do token do Homya. O token acabou de chegar do próprio Auth do Homya, por HTTPS: só lemos o que ele diz. */
export function emailDoToken(token: string): string {
  try {
    const p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const corpo = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(p + '='.repeat((4 - (p.length % 4)) % 4)), c => c.charCodeAt(0))));
    return typeof corpo.email === 'string' ? corpo.email.trim().toLowerCase() : '';
  } catch {
    return '';
  }
}

/** Chama uma porta /nivo/* da homya-mcp. Devolve o status e o corpo (JSON) para quem chamou decidir. */
export async function porta(caminho: string, token: string, corpo: unknown = {}): Promise<{ status: number; corpo: Record<string, unknown> }> {
  const r = await fetch(`${HOMYA}/functions/v1/homya-mcp${caminho}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo ?? {}),
  });
  return { status: r.status, corpo: ((await r.json().catch(() => ({}))) ?? {}) as Record<string, unknown> };
}

/** A pessoa do Nivo (pelo token do app) e o cliente do banco do Nivo com o RLS dela. Só entra com o e-mail confirmado. */
export async function pessoaDoNivo(req: Request): Promise<{ db: SupabaseClient; eu: User }> {
  const auth = req.headers.get('Authorization') ?? '';
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data } = await db.auth.getUser();
  if (!data.user) throw new Falha(401, 'sem_conta');
  if (!data.user.email || !data.user.email_confirmed_at) throw new Falha(403, 'confirmar_email');
  return { db, eu: data.user };
}

/** O e-mail da conta do Homya precisa ser o mesmo e-mail confirmado no Nivo (seção 4, passo 4); senão nada é gravado. */
export function mesmoEmail(eu: User, token: string) {
  const doHomya = emailDoToken(token);
  if (!doHomya || doHomya !== (eu.email ?? '').trim().toLowerCase()) throw new Falha(409, 'outro_email');
}

export const respostaDeFalha = (e: unknown) =>
  e instanceof Falha ? json({ erro: e.codigo }, e.status) : (console.error(e), json({ erro: 'tente_de_novo' }, 503));
