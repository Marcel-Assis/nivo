// nivo-ia: a conversa com o Ivo, o coach do Nivo. Recebe as últimas mensagens da pessoa (com login) e responde em pt-BR.
// Dois modelos (Marcel, 22/12/2026, pelo custo): o Haiku conversa e usa os blocos (blocos.ts: memória, o que sei fazer) e,
// quando é hora de montar ou refazer um plano, chama montar_plano; aí o Sonnet monta o plano inteiro com propor_plano
// (objetivo → etapas com o "cheguei" → hábitos e tarefas da semana), e o app mostra a prévia para a pessoa aceitar ou mudar.
// Datas ficam no código (datas.ts). Segredo: ANTHROPIC_API_KEY nas variáveis da função, nunca no app nem no repositório.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { type SupabaseClient, createClient } from 'npm:@supabase/supabase-js@2';
import { type Assunto, type Contexto, type ItemMemoria, ASSUNTOS, MEMORIA_MAX, blocosAtivos, ferramentas, rodar } from './blocos.ts';
import { type Area, areaDoPlano } from './areas.ts';
import { limparDoDia } from './acoes.ts';
import { chegada, hojeSP, semanasDoPlano } from './datas.ts';
import { SISTEMA_PLANO, contextoDaPessoa, sistemaConversa } from './instrucoes.ts';

const CONVERSA = 'claude-haiku-5-5';
const PLANOS = 'claude-sonnet-5-6';
const LIMITE_DIA = 30; // mensagens por pessoa por dia: só uma guarda contra abuso; o que vale para a pessoa é o contador do mês (frente 08)
const LIMITE_AMOSTRA = 10;

type Acesso = { nivel: 'livre' | 'amostra' | 'fechado'; restam: number | null };
/* quem pode usar o Ivo agora; sem a função no banco (ou com erro), livre, para não tirar o Ivo de ninguém por engano */
async function lerAcesso(db: SupabaseClient): Promise<Acesso> {
  const { data, error } = await db.rpc('acesso_ia');
  const a = data as Partial<Acesso> | null;
  if (error || !a || !['livre', 'amostra', 'fechado'].includes(a.nivel as string)) return { nivel: 'livre', restam: null };
  return { nivel: a.nivel as Acesso['nivel'], restam: typeof a.restam === 'number' ? a.restam : null };
}
/* frente 08: contadores do mês no banco (usar_ia_mes). gastar = false só confere; true conta. Sem a função, segue livre. */
type Uso = { cabe: boolean; usadas: number; limite: number | null };
async function usarMes(db: SupabaseClient, tipo: 'conversa' | 'plano' | 'refazer', gastar: boolean): Promise<Uso> {
  const { data, error } = await db.rpc('usar_ia_mes', { p_tipo: tipo, p_gastar: gastar });
  const u = data as Partial<Uso> | null;
  if (error || !u || typeof u.cabe !== 'boolean') return { cabe: true, usadas: 0, limite: null };
  return { cabe: u.cabe, usadas: Number(u.usadas) || 0, limite: typeof u.limite === 'number' ? u.limite : null };
}
/* frente 08: tokens de cada chamada (só números) para o painel ver o custo; falhar aqui não atrapalha a resposta */
async function anotarCusto(db: SupabaseClient, modelo: string, u: Partial<Anthropic.Usage> | undefined) {
  if (!u) return;
  await db
    .rpc('anotar_custo_ia', {
      p_modelo: modelo,
      p_entrada: u.input_tokens ?? 0,
      p_saida: u.output_tokens ?? 0,
      p_cache_lido: u.cache_read_input_tokens ?? 0,
      p_cache_escrito: u.cache_creation_input_tokens ?? 0,
    })
    .then(
      () => {},
      () => {},
    );
}
const VOLTAS = 4; // quantas vezes o Haiku pode usar blocos numa mensagem
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const proporPlano: Anthropic.Tool = {
  name: 'propor_plano',
  description:
    'Mostra à pessoa a prévia de um plano para ela aceitar ou pedir mudança. dias: 0 = domingo … 6 = sábado. tarefas.dia: quantos dias depois do início (0 = hoje). hora no formato HH:MM ou null.',
  strict: true,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['area', 'nome', 'objetivo', 'semanas', 'etapas', 'habitos', 'tarefas', 'rotina', 'dicas', 'usou'],
    properties: {
      area: {
        type: 'object',
        description: 'Em qual área da vida o plano entra: o apelido de uma área que a pessoa já tem (a1, a2…) ou, se nenhuma serve, o nome de uma área nova',
        additionalProperties: false,
        required: ['existente', 'nova'],
        properties: {
          existente: { type: ['string', 'null'], description: 'Apelido da área que já existe, ou null' },
          nova: { type: ['string', 'null'], description: 'Nome curto de uma área nova (Estudo, Saúde, Carreira…), até 30 caracteres, ou null' },
        },
      },
      nome: { type: 'string', description: 'Nome curto do plano, até 60 caracteres' },
      objetivo: { type: 'string', description: 'Aonde a pessoa quer chegar, em uma frase' },
      semanas: { type: 'integer', description: 'Duração total, de 1 a 104 (a soma das etapas)' },
      etapas: {
        type: 'array',
        description: 'De 1 a 5 etapas, em ordem. Os hábitos e tarefas abaixo são os da primeira etapa.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['nome', 'cheguei', 'semanas'],
          properties: {
            nome: { type: 'string', description: 'Nome curto da etapa' },
            cheguei: { type: 'string', description: 'O que conta como "cheguei", algo que a pessoa confere sozinha' },
            semanas: { type: 'integer', description: 'Quantas semanas a etapa leva' },
          },
        },
      },
      habitos: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['nome', 'alvo', 'dias', 'hora', 'medida'],
          properties: {
            nome: { type: 'string' },
            alvo: { type: ['string', 'null'], description: 'Quanto, por exemplo "20 páginas" ou "30 min"' },
            medida: {
              type: ['object', 'null'],
              description:
                'Para hábito que se mede no dia: unidade (uma de: vezes, ml, páginas, min, km, h), alvo por dia e passo (quanto soma cada toque, ex.: 250 ml). null para hábito que só se marca (alongar, meditar sem tempo).',
              additionalProperties: false,
              required: ['unidade', 'alvo', 'passo'],
              properties: { unidade: { type: 'string', enum: ['vezes', 'ml', 'páginas', 'min', 'km', 'h'] }, alvo: { type: 'number' }, passo: { type: 'number' } },
            },
            dias: { type: 'array', items: { type: 'integer' } },
            hora: { type: ['string', 'null'] },
          },
        },
      },
      tarefas: {
        type: 'array',
        items: { type: 'object', additionalProperties: false, required: ['nome', 'dia'], properties: { nome: { type: 'string' }, dia: { type: 'integer' } } },
      },
      rotina: {
        type: 'array',
        items: { type: 'object', additionalProperties: false, required: ['hora', 'nome'], properties: { hora: { type: 'string' }, nome: { type: 'string' } } },
      },
      dicas: { type: 'array', items: { type: 'string' } },
      usou: { type: 'array', items: { type: 'string' }, description: 'Onde o plano usou o que o Ivo sabe da pessoa, uma frase curta cada; vazio se nada' },
    },
  },
};

/* "O que o Ivo sabe de você"; null quando a tabela ainda não existe no banco (aí o Ivo conversa sem memória) */
async function lerMemoria(db: SupabaseClient): Promise<ItemMemoria[] | null> {
  const { data, error } = await db.from('memoria').select('id, texto, assunto').order('criado_em').limit(MEMORIA_MAX);
  if (error) return null;
  return (data as { id: string; texto: string; assunto: string }[]).map((m, i) => ({
    id: m.id,
    ref: `m${i + 1}`,
    texto: String(m.texto),
    assunto: ASSUNTOS.includes(m.assunto as Assunto) ? (m.assunto as Assunto) : 'outro',
  }));
}

/* as áreas da pessoa: o app manda a lista (vale também o que ainda não subiu); sem ela, lê a tabela areas */
async function lerAreas(db: SupabaseClient, doApp: unknown): Promise<Area[]> {
  const limpar = (l: { id?: unknown; nome?: unknown }[]) =>
    l
      .filter(a => typeof a.id === 'string' && typeof a.nome === 'string' && a.nome.trim())
      .slice(0, 30)
      .map((a, i) => ({ id: a.id as string, ref: `a${i + 1}`, nome: (a.nome as string).trim().slice(0, 40) }));
  if (Array.isArray(doApp)) return limpar(doApp);
  const { data, error } = await db.from('areas').select('id, nome').order('criada_em');
  return error ? [] : limpar(data);
}

const textoDe = (c: Anthropic.ContentBlock[]) => c.flatMap(b => (b.type === 'text' ? [b.text] : [])).join('').trim();

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ erro: 'método' }, 405);

  const auth = req.headers.get('Authorization') ?? '';
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: u } = await db.auth.getUser();
  if (!u.user) return json({ erro: 'entre na conta' }, 401);

  let corpo: { mensagens?: { role: string; content: string }[]; area?: unknown; areas?: unknown; doDia?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return json({ erro: 'corpo' }, 400);
  }
  const mensagens: Anthropic.MessageParam[] = (corpo.mensagens ?? [])
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-20)
    .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content.slice(0, 4000) }));
  while (mensagens.length && mensagens[0].role !== 'user') mensagens.shift();
  if (!mensagens.length) return json({ erro: 'sem mensagem' }, 400);

  /* o Ivo é do Plus (Marcel, 26/12/2026): no grátis, só a amostra (um plano, com até 2 ajustes) e menos mensagens por dia.
     A trava fica no banco (acesso_ia, privado.ia_config.so_plus); sem a função, segue livre, como antes. */
  const acesso = await lerAcesso(db);
  if (acesso.nivel === 'fechado') return json({ erro: 'plus' }, 402);
  const { data: cabe, error: e } = await db.rpc('usar_ia', { p_limite: acesso.nivel === 'amostra' ? LIMITE_AMOSTRA : LIMITE_DIA });
  if (e) return json({ erro: 'limite' }, 500);
  if (!cabe) return json({ erro: 'limite do dia' }, 429);
  /* conversas do mês (frente 08): confere antes; conta só quando a resposta sai (pedido parado ou com erro não conta) */
  const conversa0 = await usarMes(db, 'conversa', false);
  if (!conversa0.cabe) return json({ erro: 'limite do mês', tipo: 'conversa', usadas: conversa0.usadas, limite: conversa0.limite, acesso }, 429);

  const memoria = await lerMemoria(db);
  const areas = await lerAreas(db, corpo.areas);
  const daConversa = areas.find(a => a.id === corpo.area) ?? null;
  const bs = blocosAtivos(memoria !== null);
  const hoje = hojeSP();
  const doDia = limparDoDia(corpo.doDia);
  const ctx: Contexto = {
    db,
    memoria: memoria ?? [],
    saida: { lembrou: [], esqueceu: [], pedidoPlano: null, marcou: [], criar: [] },
    ativos: bs,
    doDia,
    areas,
    daConversa,
    hoje: hoje.dia,
  };
  /* toda resposta que sai conta uma conversa do mês e leva o uso, para o app mostrar quantas faltam (frente 08) */
  const resposta = async (texto: string, plano: unknown = null, extra: Record<string, unknown> = {}) => {
    const uso = await usarMes(db, 'conversa', true);
    return json({
      texto,
      plano,
      lembrou: ctx.saida.lembrou,
      esqueceu: ctx.saida.esqueceu,
      marcou: ctx.saida.marcou,
      criar: ctx.saida.criar,
      acesso,
      uso: { conversas: { usadas: uso.usadas, limite: uso.limite } },
      ...extra,
    });
  };

  const claude = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
  /* o começo fixo fica no cache; a memória e o dia vêm depois, num bloco que também guarda o cache da pessoa entre mensagens */
  const sistema = (fixo: string, pessoa: string) => [
    { type: 'text' as const, text: fixo, cache_control: { type: 'ephemeral' as const } },
    { type: 'text' as const, text: pessoa, cache_control: { type: 'ephemeral' as const } },
  ];
  /* parar: o app cancela o pedido e a geração para junto */
  const op = { signal: req.signal };
  const recusa = 'Não posso ajudar com isso. Quer montar um plano para outra coisa?';
  try {
    // 1) a conversa, no Haiku, com os blocos (sem fallback no servidor para o Haiku; a recusa vira uma frase)
    const conversa = [...mensagens];
    const fixo = sistemaConversa(bs);
    const tools = ferramentas(bs);
    let textoConversa = '';
    let falhas = 0;
    for (let volta = 0; volta < VOLTAS; volta++) {
      const c = await claude.messages.create(
        {
          model: CONVERSA,
          max_tokens: 4000,
          output_config: { effort: 'low' },
          system: sistema(fixo, contextoDaPessoa(memoria && ctx.memoria, hoje.dia, hoje.semana, undefined, areas, daConversa, ctx.doDia)),
          tools,
          messages: conversa,
        },
        op,
      );
      await anotarCusto(db, CONVERSA, c.usage);
      if (c.stop_reason === 'refusal') return resposta(recusa);
      /* saída fora do formato: descarta (nenhum bloco roda) e pede de novo uma vez */
      if (c.stop_reason === 'schema_enforcement_failed') {
        if (falhas++ < 1) {
          volta--;
          continue;
        }
        break;
      }
      const t = textoDe(c.content);
      if (t) textoConversa = textoConversa ? `${textoConversa}\n\n${t}` : t;
      if (c.stop_reason !== 'tool_use') break;
      conversa.push({ role: 'assistant', content: c.content });
      const resultados: Anthropic.ToolResultBlockParam[] = [];
      for (const b of c.content) {
        if (b.type !== 'tool_use') continue;
        const r = await rodar(bs, b.name, b.input as Record<string, unknown>, ctx);
        resultados.push({ type: 'tool_result', tool_use_id: b.id, content: r.texto, is_error: r.erro });
      }
      conversa.push({ role: 'user', content: resultados });
      if (ctx.saida.pedidoPlano) break;
    }
    if (!ctx.saida.pedidoPlano) return resposta(textoConversa || 'Pode me contar um pouco mais?');

    /* frente 08: no Plus, 3 planos novos e 10 refeitos por mês; confere antes de gastar o Sonnet, conta quando o plano sai */
    const tipoPlano = ctx.saida.refazer ? 'refazer' : 'plano';
    const plano0 = await usarMes(db, tipoPlano, false);
    if (!plano0.cabe) {
      const t =
        tipoPlano === 'plano'
          ? `Este mês você já começou ${plano0.limite} planos novos. No dia 1º libera de novo. Enquanto isso, posso ajustar um plano que você já tem.`
          : `Este mês você já refez planos ${plano0.limite} vezes. No dia 1º libera de novo. Você pode mudar o plano à mão em Editar.`;
      return resposta(textoConversa ? `${textoConversa}\n\n${t}` : t, null, { limite: { tipo: tipoPlano, usadas: plano0.usadas, limite: plano0.limite } });
    }

    // 2) o plano, no Sonnet; a saída fora do formato (schema_enforcement_failed) é descartada e pedida uma vez de novo
    const pessoa = contextoDaPessoa(memoria && ctx.memoria, hoje.dia, hoje.semana, ctx.saida.pedidoPlano, areas, daConversa);
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      const r = await claude.beta.messages.create(
        {
          model: PLANOS,
          max_tokens: 16000,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          output_config: { effort: 'medium' },
          system: sistema(SISTEMA_PLANO, pessoa),
          tools: [proporPlano],
          messages: mensagens,
        },
        op,
      );
      await anotarCusto(db, String(r.model || PLANOS), r.usage);
      if (r.stop_reason === 'refusal') return resposta(recusa);
      if (r.stop_reason === 'schema_enforcement_failed') continue;
      let texto = '';
      let plano: Record<string, unknown> | null = null;
      for (const b of r.content) {
        if (b.type === 'text') texto += b.text;
        else if (b.type === 'tool_use' && b.name === 'propor_plano' && r.stop_reason === 'tool_use') plano = b.input as Record<string, unknown>;
      }
      if (!plano) return resposta(texto.trim() || textoConversa);
      /* datas no código: as semanas do plano são a soma das etapas, e a chegada conta a partir de hoje */
      await usarMes(db, tipoPlano, true);
      if (acesso.nivel === 'amostra') {
        await db.rpc('gastar_amostra_ia');
        acesso.restam = Math.max(0, (acesso.restam ?? 1) - 1);
      }
      const semanas = semanasDoPlano(plano as { semanas?: unknown; etapas?: { semanas?: unknown }[] });
      plano = { ...plano, semanas };
      return resposta(texto.trim() || textoConversa, plano, {
        chegada: chegada(hoje.dia, semanas),
        usou: plano.usou ?? [],
        area: areaDoPlano(plano.area, areas, daConversa),
      });
    }
    return resposta('Não consegui montar o plano agora. Tente de novo em um instante.');
  } catch (err) {
    if (err instanceof Anthropic.APIUserAbortError) return json({ erro: 'parado' }, 499);
    if (err instanceof Anthropic.RateLimitError) return json({ erro: 'ocupado' }, 503);
    if (err instanceof Anthropic.APIError) return json({ erro: `ia ${err.status}` }, 502);
    return json({ erro: 'falha' }, 500);
  }
});
