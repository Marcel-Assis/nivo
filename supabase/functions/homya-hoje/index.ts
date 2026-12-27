// Frente 07 · Hoje junto (combinado docs/integracao-homya.md v9, seção 10). O Nivo é quem conversa com o Homya: esta função guarda
// o refresh token do Homya cifrado, só aqui no servidor (cofre.ts, privado.homya_ligacao), e fala com as portas /nivo/* da homya-mcp.
// O aparelho nunca vê token do Homya. Ações (corpo { acao, ... }):
//   ligar        { code, verifier, redirect, onde? }  depois do Entrar com o Homya: confere o e-mail, liga e guarda o token
//   sincronizar  { dia, itens }  pega o que a pessoa marcou no Homya, manda a lista de hoje do Nivo e devolve o "Da casa"
//   feito        { id, tipo }    marca a tarefa ou paga a conta no Homya
//   escolha      { onde }        homya | nivo | dois (vale para os dois apps)
//   desligar     {}              desliga nos dois e apaga o token
// Sem ligação no Homya (409 { ligado: false }), o token é apagado e a resposta é { ligado: false }.
// Refresh token recusado: { ligado: true, entrar: true } (plano B do combinado: a pessoa entra com o Homya de novo).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { Falha, cors, json, mesmoEmail, pessoaDoNivo, porta, renovar, respostaDeFalha, trocarCodigo, type Tokens } from '../_shared/homya.ts';
import { cifrar, decifrar, type Guardado } from './cofre.ts';

const servico = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const ONDE = ['homya', 'nivo', 'dois'];
type Corpo = Record<string, unknown>;

async function guardar(dono: string, t: Tokens, antes: Guardado | null) {
  const g: Guardado = { r: t.refresh_token ?? antes?.r ?? null, a: t.access_token, exp: t.expira };
  const { error } = await servico.rpc('homya_ligacao_gravar', { p_owner: dono, p_cifrado: await cifrar(g) });
  if (error) throw new Error(`gravar: ${error.message}`);
  return g;
}
async function ler(dono: string) {
  const { data, error } = await servico.rpc('homya_ligacao_ler', { p_owner: dono });
  if (error) throw new Error(`ler: ${error.message}`);
  const linha = (data as { cifrado: string; desde: string }[] | null)?.[0];
  return linha ? { g: await decifrar(linha.cifrado), desde: linha.desde } : null;
}
const esquecer = (dono: string) => servico.rpc('homya_ligacao_esquecer', { p_owner: dono });

class Desligado extends Error {}
class EntrarDeNovo extends Error {}

/** Chama uma porta com um access token válido: renova quando falta pouco para vencer, ou uma vez se o Homya disser 401. */
async function comToken(dono: string, caminho: string, corpo: unknown) {
  const lido = await ler(dono);
  if (!lido) throw new Desligado();
  let g = lido.g;
  if (!g) throw new EntrarDeNovo(); // a chave do cofre mudou
  const novo = async () => {
    if (!g!.r) throw new EntrarDeNovo();
    try {
      g = await guardar(dono, await renovar(g!.r), g);
    } catch (e) {
      if (e instanceof Falha && e.codigo === 'entrar_de_novo') throw new EntrarDeNovo();
      throw e;
    }
  };
  if (g.exp - Date.now() < 60_000) await novo();
  let r = await porta(caminho, g!.a, corpo);
  if (r.status === 401) {
    await novo();
    r = await porta(caminho, g!.a, corpo);
  }
  if (r.status === 409 && r.corpo.ligado === false) {
    await esquecer(dono);
    throw new Desligado();
  }
  if (r.status === 401) throw new EntrarDeNovo();
  return { ...r, desde: lido.desde };
}

const ok = (r: { status: number }) => {
  if (r.status === 403) throw new Falha(403, 'homya_fechado');
  if (r.status >= 500 || r.status === 429) throw new Falha(503, 'homya_fora');
};

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ erro: 'metodo' }, 405);
  let dono = '';
  try {
    const { eu } = await pessoaDoNivo(req);
    dono = eu.id;
    const b = (await req.json().catch(() => ({}))) as Corpo;

    if (b.acao === 'ligar') {
      const t = await trocarCodigo(b.code, b.verifier, b.redirect);
      mesmoEmail(eu, t.access_token);
      const onde = ONDE.includes(b.onde as string) ? b.onde : undefined;
      const r = await porta('/nivo/ligar', t.access_token, onde ? { onde } : {});
      ok(r);
      if (r.status !== 200) throw new Falha(503, 'homya_fora');
      await guardar(dono, t, null);
      return json({ ligado: true, onde: r.corpo.onde ?? 'nivo', desde: new Date().toISOString(), renova: !!t.refresh_token });
    }

    if (b.acao === 'sincronizar') {
      const dia = typeof b.dia === 'string' ? b.dia : '';
      const itens = (Array.isArray(b.itens) ? b.itens : []).slice(0, 40) as Corpo[];
      // 1) o que a pessoa marcou no Homya vale sobre a lista que chega (seção 10, passo 2)
      const m = await comToken(dono, '/nivo/feitos-no-homya', {});
      ok(m);
      const mudancas = (Array.isArray(m.corpo.mudancas) ? m.corpo.mudancas : []) as { id: string; feito: boolean; em?: string }[];
      const porId = new Map(mudancas.map(x => [String(x.id), x.feito === true]));
      const lista = itens.map(i => (porId.has(String(i.id)) ? { ...i, feito: porId.get(String(i.id)) } : i));
      // 2) a lista de hoje do Nivo (só a pessoa vê lá)
      const d = await comToken(dono, '/nivo/do-nivo', { dia, itens: lista });
      ok(d);
      // 3) o "Da casa" de hoje
      const h = await comToken(dono, '/nivo/hoje', {});
      ok(h);
      return json({ ligado: true, onde: h.corpo.onde, dia: h.corpo.dia, itens: h.corpo.itens ?? [], mudancas, desde: h.desde, guardou: d.status === 200 });
    }

    if (b.acao === 'feito') {
      const r = await comToken(dono, '/nivo/feito', { id: b.id, tipo: b.tipo });
      if (r.status === 409) return json({ ligado: true, erro: 'pague_no_homya' }, 409);
      ok(r);
      return json({ ligado: true, ok: r.status === 200 }, r.status === 200 ? 200 : 400);
    }

    if (b.acao === 'escolha') {
      if (!ONDE.includes(b.onde as string)) throw new Falha(400, 'onde');
      const r = await comToken(dono, '/nivo/escolha', { onde: b.onde });
      ok(r);
      return json({ ligado: true, onde: r.corpo.onde ?? b.onde });
    }

    if (b.acao === 'desligar') {
      try {
        await comToken(dono, '/nivo/desligar', {});
      } catch (e) {
        if (!(e instanceof Desligado || e instanceof EntrarDeNovo)) throw e;
      }
      await esquecer(dono);
      return json({ ligado: false });
    }
    throw new Falha(400, 'acao');
  } catch (e) {
    if (e instanceof Desligado) return json({ ligado: false });
    if (e instanceof EntrarDeNovo) return json({ ligado: true, entrar: true });
    return respostaDeFalha(e);
  }
});
