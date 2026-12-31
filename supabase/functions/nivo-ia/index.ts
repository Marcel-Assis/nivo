// nivo-ia: a conversa com o Nivo, a IA do app (até 27/12/2026 se chamava Ivo). Recebe as últimas mensagens da pessoa (com login) e responde em pt-BR.
// Dois modelos (Marcel, 22/12/2026, pelo custo): o Haiku conversa e usa os blocos (blocos.ts: memória, o que sei fazer) e,
// quando é hora de montar ou refazer um plano, chama montar_plano; aí o Sonnet monta o plano inteiro com propor_plano
// (objetivo → etapas com o "cheguei" → hábitos e tarefas da semana), e o app mostra a prévia para a pessoa aceitar ou mudar.
// Datas ficam no código (datas.ts). Segredo: ANTHROPIC_API_KEY nas variáveis da função, nunca no app nem no repositório.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { type SupabaseClient, createClient } from 'npm:@supabase/supabase-js@2';
import { type Assunto, type Contexto, type ItemMemoria, ASSUNTOS, MEMORIA_MAX, blocosAtivos, ferramentas, rodar } from './blocos.ts';
import { type Area, areaDoPlano, limparComo } from './areas.ts';
import { limparDoDia } from './acoes.ts';
import { chegada, desdeDoTexto, hojeSP, semanasDoPlano } from './datas.ts';
import { SISTEMA_PLANO, contextoDaPessoa, sistemaConversa } from './instrucoes.ts';

const CONVERSA = 'claude-haiku-5-5';
const PLANOS = 'claude-sonnet-5-6';
const LIMITE_DIA = 30; // mensagens por pessoa por dia: só uma guarda contra abuso; o que vale para a pessoa é o contador do mês (frente 08)
const LIMITE_AMOSTRA = 10;

/* no grátis (nivel 'amostra'): restam = planos que ainda cabem (o do onboarding e o do mês), ajustes = ajustes que ainda cabem */
type Acesso = { nivel: 'livre' | 'amostra' | 'fechado'; restam: number | null; ajustes?: number; onboarding?: boolean };
/* quem pode usar o Nivo agora; sem a função no banco (ou com erro), livre, para não tirar o Nivo de ninguém por engano */
async function lerAcesso(db: SupabaseClient): Promise<Acesso> {
  const { data, error } = await db.rpc('acesso_ia');
  const a = data as Partial<Acesso> | null;
  if (error || !a || !['livre', 'amostra', 'fechado'].includes(a.nivel as string)) return { nivel: 'livre', restam: null };
  return {
    nivel: a.nivel as Acesso['nivel'],
    restam: typeof a.restam === 'number' ? a.restam : null,
    ...(typeof a.ajustes === 'number' ? { ajustes: a.ajustes } : {}),
    ...(typeof a.onboarding === 'boolean' ? { onboarding: a.onboarding } : {}),
  };
}
/* frente 08: contadores do mês no banco (usar_ia_mes). gastar = false só confere; true conta. Sem a função, segue livre. */
/* no grátis vem também de onde saiu (onboarding, mes ou ajuste) e o saldo de ajustes depois */
type Uso = { cabe: boolean; usadas: number; limite: number | null; de?: 'onboarding' | 'mes' | 'ajuste'; ajustes?: number };
async function usarMes(db: SupabaseClient, tipo: 'conversa' | 'plano' | 'refazer', gastar: boolean): Promise<Uso> {
  const { data, error } = await db.rpc('usar_ia_mes', { p_tipo: tipo, p_gastar: gastar });
  const u = data as Partial<Uso> | null;
  if (error || !u || typeof u.cabe !== 'boolean') return { cabe: true, usadas: 0, limite: null };
  return {
    cabe: u.cabe,
    usadas: Number(u.usadas) || 0,
    limite: typeof u.limite === 'number' ? u.limite : null,
    ...(u.de ? { de: u.de } : {}),
    ...(typeof u.ajustes === 'number' ? { ajustes: u.ajustes } : {}),
  };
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
/* busca na web ao montar o plano (Marcel, 27/12/2026: juntar o de fora com o de dentro): até 3 buscas por plano,
   cerca de US$ 0,05 a mais (US$ 10 por mil buscas, mais a leitura dos resultados); só no Sonnet, nunca na conversa */
const BUSCAS = 3;
const buscaNaWeb = { type: 'web_search_20260318', name: 'web_search', max_uses: BUSCAS, user_location: { type: 'approximate', country: 'BR', timezone: 'America/Sao_Paulo' } };

/* a montagem ao vivo: o que o app mostra enquanto o plano é montado (cada evento vira uma linha na conversa) */
export type Fase =
  | { fase: 'montando' }
  | { fase: 'buscando'; busca: string }
  | { fase: 'juntando' }
  | { fase: 'grupo'; grupo: 'etapas' | 'habitos' | 'tarefas' | 'listas' }
  /* a resposta da conversa enquanto é escrita (Marcel, 27/12/2026: aparecer aos poucos): o texto inteiro até agora, não só o pedaço novo,
     para o app só trocar (e voltar atrás quando uma volta é descartada) */
  | { fase: 'texto'; texto: string };
const GRUPOS = ['etapas', 'habitos', 'tarefas', 'listas'] as const;
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const proporPlano: Anthropic.Tool = {
  name: 'propor_plano',
  eager_input_streaming: true,
  description:
    'Mostra à pessoa a prévia de um plano para ela aceitar ou pedir mudança. dias: 0 = domingo … 6 = sábado. tarefas.dia: quantos dias depois do início (0 = hoje). hora no formato HH:MM ou null.',
  strict: true,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['area', 'nome', 'objetivo', 'semanas', 'juntar', 'fontes', 'usou', 'etapas', 'compromissos', 'habitos', 'tarefas', 'rotina', 'listas', 'anotacoes', 'dicas'],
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
      juntar: {
        type: ['object', 'null'],
        description: 'Só quando o objetivo é juntar um valor ("Juntar R$ 5 mil até junho", reserva, viagem): quanto, em reais, e até que mês. null para os outros planos.',
        additionalProperties: false,
        required: ['alvo_reais', 'ate'],
        properties: { alvo_reais: { type: 'number' }, ate: { type: ['string', 'null'], description: 'AAAA-MM, o mês que a pessoa disse; null sem prazo' } },
      },
      fontes: {
        type: 'array',
        description: 'O que você achou na busca e usou no plano (de 0 a 4): o fato em uma frase curta, o nome da fonte e o endereço. Vazio se não buscou.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['texto', 'fonte', 'url'],
          properties: { texto: { type: 'string' }, fonte: { type: 'string', description: 'Ex.: "Edital de 2025", "Ministério da Saúde"' }, url: { type: 'string' } },
        },
      },
      usou: { type: 'array', items: { type: 'string' }, description: 'Onde o plano usou o que o Nivo sabe da pessoa, uma frase curta cada; vazio se nada' },
      etapas: {
        type: 'array',
        description: 'De 1 a 5 etapas, em ordem. Os hábitos e tarefas abaixo são os da etapa de agora (a primeira, num plano novo), cada um com o número dela.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['nome', 'cheguei', 'semanas', 'juntado_reais'],
          properties: {
            nome: { type: 'string', description: 'Nome curto da etapa' },
            juntado_reais: { type: ['number', 'null'], description: 'Num plano de juntar: quanto ter guardado (acumulado, em reais) ao fim desta etapa; null nos outros planos' },
            cheguei: { type: 'string', description: 'O que conta como "cheguei", algo que a pessoa confere sozinha' },
            semanas: { type: 'integer', description: 'Quantas semanas a etapa leva' },
          },
        },
      },
      compromissos: {
        type: 'array',
        description:
          'De 0 a 3 compromissos com data certa que importam para o plano (o dia da prova, o fim da inscrição, uma consulta marcada). A data só vale se veio de uma fonte que você achou ou da pessoa; nunca calcule nem invente. Vazio se não há data certa.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['nome', 'dia', 'hora'],
          properties: {
            nome: { type: 'string', description: 'Curto, ex.: "Prova do TJ"' },
            dia: { type: 'string', description: 'AAAA-MM-DD, como está na fonte' },
            hora: { type: ['string', 'null'], description: 'HH:MM se a fonte diz, senão null' },
          },
        },
      },
      habitos: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['nome', 'alvo', 'dias', 'hora', 'medida', 'jeito', 'desde', 'etapa', 'treino'],
          properties: {
            nome: { type: 'string' },
            etapa: { type: ['integer', 'null'], description: 'Número da etapa do hábito (1 = a primeira); null se vale o plano todo' },
            alvo: { type: ['string', 'null'], description: 'Quanto, por exemplo "20 páginas" ou "30 min"' },
            medida: {
              type: ['object', 'null'],
              description:
                'Para hábito que se mede no dia: unidade (qualquer uma: vezes, ml, páginas, min, km, h, passos, flexões, clientes, pontos…, até 16 letras), alvo por dia e passo (quanto soma cada toque, ex.: 250 ml). null para hábito que só se marca (alongar, meditar sem tempo) e para jeito parar ou peso.',
              additionalProperties: false,
              required: ['unidade', 'alvo', 'passo'],
              properties: { unidade: { type: 'string' }, alvo: { type: 'number' }, passo: { type: 'number' } },
            },
            jeito: {
              anyOf: [{ type: 'string', enum: ['parar', 'peso', 'treino'] }, { type: 'null' }],
              description: 'parar = parar de algo (fumar, beber), contando os dias sem; peso = anotar o peso de vez em quando; treino = musculação ou academia com fichas (preencha treino); null nos outros',
            },
            treino: {
              type: ['object', 'null'],
              description: 'Só no jeito treino: as fichas (Treino A, B…), cada uma com os dias da semana (0 = domingo; um dia em uma ficha só) e os exercícios com séries e repetições; descanso_s entre séries (ex.: 90). null nos outros hábitos.',
              additionalProperties: false,
              required: ['descanso_s', 'fichas'],
              properties: {
                descanso_s: { type: ['integer', 'null'] },
                fichas: {
                  type: 'array',
                  items: {
                    type: 'object',
                    additionalProperties: false,
                    required: ['nome', 'dias', 'exercicios'],
                    properties: {
                      nome: { type: 'string', description: 'Curto, ex.: "Treino A · Pernas"' },
                      dias: { type: 'array', items: { type: 'integer' } },
                      exercicios: {
                        type: 'array',
                        items: {
                          type: 'object',
                          additionalProperties: false,
                          required: ['nome', 'series', 'reps'],
                          properties: { nome: { type: 'string' }, series: { type: 'integer' }, reps: { type: 'integer' } },
                        },
                      },
                    },
                  },
                },
              },
            },
            desde: {
              type: 'string',
              description:
                'Só no jeito parar (contador de dias): desde quando conta, se a pessoa disse. "10/03" (dia e mês), "10/03/2025" (com o ano, só se ela disse) ou "20d" (faz 20 dias). Nunca calcule a data. Vazio = a partir do começo do plano.',
            },
            dias: { type: 'array', items: { type: 'integer' } },
            hora: { type: ['string', 'null'] },
          },
        },
      },
      tarefas: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['nome', 'dia', 'etapa'],
          properties: {
            nome: { type: 'string' },
            dia: { type: 'integer' },
            etapa: { type: ['integer', 'null'], description: 'Número da etapa da tarefa (1 = a primeira); null se é do plano todo' },
          },
        },
      },
      rotina: {
        type: 'array',
        items: { type: 'object', additionalProperties: false, required: ['hora', 'nome'], properties: { hora: { type: 'string' }, nome: { type: 'string' } } },
      },
      listas: {
        type: 'array',
        description: 'De 0 a 2 listas que ajudam no plano (material, o que comprar, o que levar), com até 8 itens curtos cada',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['nome', 'itens'],
          properties: { nome: { type: 'string', description: 'Curto, ex.: "Material"' }, itens: { type: 'array', items: { type: 'string' } } },
        },
      },
      anotacoes: { type: 'array', items: { type: 'string' }, description: 'De 0 a 2 anotações para guardar (um lembrete, um cuidado), uma frase cada' },
      dicas: { type: 'array', items: { type: 'string' } },
    },
  },
};

/* "O que o Nivo sabe de você"; null quando a tabela ainda não existe no banco (aí o Nivo conversa sem memória) */
async function lerMemoria(db: SupabaseClient): Promise<ItemMemoria[] | null> {
  const { data, error } = await db.from('memoria').select('id, texto, assunto, area').order('criado_em').limit(MEMORIA_MAX);
  if (error) return null;
  return (data as { id: string; texto: string; assunto: string; area?: string | null }[]).map((m, i) => ({
    area: m.area ?? null,
    id: m.id,
    ref: `m${i + 1}`,
    texto: String(m.texto),
    assunto: ASSUNTOS.includes(m.assunto as Assunto) ? (m.assunto as Assunto) : 'outro',
  }));
}

/* as áreas da pessoa: o app manda a lista (vale também o que ainda não subiu); sem ela, lê a tabela areas */
async function lerAreas(db: SupabaseClient, doApp: unknown, saude: boolean): Promise<Area[]> {
  const num = (v: unknown) => (typeof v === 'number' && v >= 0 && v <= 10 ? Math.round(v) : undefined);
  const limpar = (l: { id?: unknown; nome?: unknown; roda?: unknown; nota?: unknown; como?: unknown }[]) =>
    l
      .filter(a => typeof a.id === 'string' && typeof a.nome === 'string' && a.nome.trim())
      .slice(0, 30)
      .map((a, i) => {
        const como = limparComo(a.como, saude);
        return { id: a.id as string, ref: `a${i + 1}`, nome: (a.nome as string).trim().slice(0, 40), roda: num(a.roda), nota: num(a.nota), ...(como ? { como } : null) };
      });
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

  let corpo: { mensagens?: { role: string; content: string }[]; area?: unknown; areas?: unknown; doDia?: unknown; plano?: unknown; aoVivo?: unknown };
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

  /* a IA é do Plus (Marcel, 26/12/2026). No grátis (Marcel, 27/12/2026): o plano do onboarding com 5 ajustes, depois 1 plano
     por mês com 3 ajustes cada, e menos mensagens por dia. A trava fica no banco (acesso_ia, usar_ia_mes, privado.plus_limites);
     sem a função, segue livre, como antes. */
  const acesso = await lerAcesso(db);
  if (acesso.nivel === 'fechado') return json({ erro: 'plus' }, 402);
  const { data: cabe, error: e } = await db.rpc('usar_ia', { p_limite: acesso.nivel === 'amostra' ? LIMITE_AMOSTRA : LIMITE_DIA });
  if (e) return json({ erro: 'limite' }, 500);
  if (!cabe) return json({ erro: 'limite do dia' }, 429);
  /* conversas do mês (frente 08): confere antes; conta só quando a resposta sai (pedido parado ou com erro não conta) */
  const conversa0 = await usarMes(db, 'conversa', false);
  if (!conversa0.cabe) return json({ erro: 'limite do mês', tipo: 'conversa', usadas: conversa0.usadas, limite: conversa0.limite, acesso }, 429);

  /* ao vivo (o app pede): a resposta vem em partes (text/event-stream), uma linha "data:" por fase e a última com { fim }.
     Sem ele, um JSON só, como antes (o app antigo continua funcionando). */
  if (corpo.aoVivo === true) {
    const cod = new TextEncoder();
    const fluxo = new ReadableStream({
      async start(c) {
        const mandar = (o: unknown) => {
          try {
            c.enqueue(cod.encode(`data: ${JSON.stringify(o)}\n\n`));
          } catch {
            /* o app parou de ouvir */
          }
        };
        const r = await trabalhar(db, corpo, mensagens, acesso, req.signal, f => mandar(f));
        mandar({ fim: r.corpo, status: r.status });
        c.close();
      },
    });
    return new Response(fluxo, { headers: { ...cors, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } });
  }
  const r = await trabalhar(db, corpo, mensagens, acesso, req.signal, () => {});
  return json(r.corpo, r.status);
});

async function trabalhar(
  db: SupabaseClient,
  corpo: { area?: unknown; areas?: unknown; doDia?: unknown; plano?: unknown },
  mensagens: Anthropic.MessageParam[],
  acesso: Acesso,
  sinal: AbortSignal,
  fase: (f: Fase) => void,
): Promise<{ corpo: Record<string, unknown>; status: number }> {
  /* aceite de dados de saúde (frente 09): sem ele, a memória de saúde (assunto cuidado) não vai para a IA nem é guardada */
  const { data: aceite } = await db.from('aceites').select('saude_em').maybeSingle();
  const saude = !!(aceite as { saude_em?: string | null } | null)?.saude_em;
  const memoria = (await lerMemoria(db))?.filter(m => saude || m.assunto !== 'cuidado').map((m, i) => ({ ...m, ref: `m${i + 1}` })) ?? null;
  const areas = await lerAreas(db, corpo.areas, saude);
  const daConversa = areas.find(a => a.id === corpo.area) ?? null;
  const bs = blocosAtivos(memoria !== null);
  const hoje = hojeSP();
  const doDia = limparDoDia(corpo.doDia);
  /* a conversa de um plano (Mudar com o Nivo): o plano como está, curto; o que sair dela é ajuste, não plano novo */
  const doPlano = typeof corpo.plano === 'string' && corpo.plano.trim() ? corpo.plano.slice(0, 2500) : null;
  const ctx: Contexto = {
    db,
    memoria: memoria ?? [],
    saida: { lembrou: [], esqueceu: [], pedidoPlano: null, marcou: [], criar: [], opcoes: [] },
    ativos: bs,
    doDia,
    areas,
    daConversa,
    hoje: hoje.dia,
    saude,
    doPlano: !!doPlano,
  };
  /* toda resposta que sai conta uma conversa do mês e leva o uso, para o app mostrar quantas faltam (frente 08) */
  const resposta = async (texto: string, plano: unknown = null, extra: Record<string, unknown> = {}) => {
    const uso = await usarMes(db, 'conversa', true);
    return {
      corpo: {
        texto,
        plano,
        lembrou: ctx.saida.lembrou,
        esqueceu: ctx.saida.esqueceu,
        marcou: ctx.saida.marcou,
        criar: ctx.saida.criar,
        opcoes: plano ? [] : ctx.saida.opcoes,
        acesso,
        uso: { conversas: { usadas: uso.usadas, limite: uso.limite } },
        ...extra,
      },
      status: 200,
    };
  };
  const erro = (erro: string, status: number) => ({ corpo: { erro }, status });

  const claude = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
  /* o começo fixo fica no cache; a memória e o dia vêm depois, num bloco que também guarda o cache da pessoa entre mensagens */
  const sistema = (fixo: string, pessoa: string) => [
    { type: 'text' as const, text: fixo, cache_control: { type: 'ephemeral' as const } },
    { type: 'text' as const, text: pessoa, cache_control: { type: 'ephemeral' as const } },
  ];
  /* parar: o app cancela o pedido e a geração para junto */
  const op = { signal: sinal };
  const recusa = 'Não posso ajudar com isso. Quer montar um plano para outra coisa?';
  try {
    // 1) a conversa, no Haiku, com os blocos (sem fallback no servidor para o Haiku; a recusa vira uma frase)
    const conversa = [...mensagens];
    const fixo = sistemaConversa(bs);
    const tools = ferramentas(bs);
    let textoConversa = '';
    let falhas = 0;
    /* o system fica igual em todas as voltas: o pensamento da volta anterior é assinado com ele, e um lembrar no meio mudaria a
       memória do contexto (a API recusa com 400, "Invalid signature in thinking block"; achado no teste de 31/12/2026). O que foi
       guardado na volta já aparece no resultado do lembrar. */
    const sistemaDaConversa = sistema(fixo, contextoDaPessoa(memoria && [...ctx.memoria], hoje.dia, hoje.semana, undefined, areas, daConversa, ctx.doDia, doPlano));
    for (let volta = 0; volta < VOLTAS; volta++) {
      /* em partes: cada pedaço de texto vai para o app na hora (ao vivo); sem ao vivo, fase não faz nada */
      const antes = textoConversa;
      const s = claude.messages.stream(
        {
          model: CONVERSA,
          max_tokens: 4000,
          output_config: { effort: 'low' },
          system: sistemaDaConversa,
          tools,
          messages: conversa,
        },
        op,
      );
      let escrito = '';
      s.on('text', d => {
        escrito += d;
        const t = escrito.trim();
        if (t) fase({ fase: 'texto', texto: antes ? `${antes}\n\n${t}` : t });
      });
      const c = await s.finalMessage();
      await anotarCusto(db, CONVERSA, c.usage);
      if (c.stop_reason === 'refusal') return resposta(recusa);
      /* saída fora do formato: descarta (nenhum bloco roda) e pede de novo uma vez */
      if (c.stop_reason === 'schema_enforcement_failed') {
        if (escrito.trim()) fase({ fase: 'texto', texto: antes }); // o texto desta volta foi descartado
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
      /* as respostas prontas fecham a mensagem: a pergunta já veio no texto, sem gastar outra volta */
      if (ctx.saida.opcoes.length && textoConversa) break;
    }
    if (!ctx.saida.pedidoPlano) return resposta(textoConversa || 'Pode me contar um pouco mais?');

    /* frente 08: no Plus, 3 planos novos e 10 refeitos por mês; no grátis, o do onboarding e 1 por mês, com os ajustes de cada um.
       Confere antes de gastar o Sonnet, conta quando o plano sai */
    const tipoPlano = ctx.saida.refazer || doPlano ? 'refazer' : 'plano';
    const plano0 = await usarMes(db, tipoPlano, false);
    if (!plano0.cabe) {
      const t = textoDoLimite(tipoPlano, plano0, acesso.nivel === 'amostra');
      return resposta(textoConversa ? `${textoConversa}\n\n${t}` : t, null, { limite: { tipo: tipoPlano, usadas: plano0.usadas, limite: plano0.limite } });
    }

    // 2) o plano, no Sonnet, com a busca na web; a saída fora do formato (schema_enforcement_failed) é descartada e pedida uma vez de novo
    fase({ fase: 'montando' });
    const pessoa = contextoDaPessoa(memoria && ctx.memoria, hoje.dia, hoje.semana, ctx.saida.pedidoPlano, areas, daConversa, [], doPlano);
    /* no grátis, a busca na web só ao montar o plano, não nos ajustes (coordenador, 27/12/2026; o Marcel pode mudar) */
    const buscar = !(acesso.nivel === 'amostra' && tipoPlano === 'refazer');
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      const r = await montar(claude, sistema(SISTEMA_PLANO, pessoa), mensagens, op, fase, (m, u) => anotarCusto(db, m, u), buscar);
      if (r.stop_reason === 'refusal') return resposta(recusa);
      if (r.stop_reason === 'schema_enforcement_failed') continue;
      let texto = '';
      let plano: Record<string, unknown> | null = null;
      for (const b of r.content) {
        if (b.type === 'text') texto = b.text; // fica a última fala (antes da busca vem um "vou procurar…")
        else if (b.type === 'tool_use' && b.name === 'propor_plano' && r.stop_reason === 'tool_use') plano = b.input as Record<string, unknown>;
      }
      if (!plano) return resposta(texto.trim() || textoConversa);
      /* datas no código: as semanas do plano são a soma das etapas, e a chegada conta a partir de hoje */
      const gasto = await usarMes(db, tipoPlano, true);
      /* no grátis, o app mostra na hora quantos planos e ajustes ainda cabem */
      if (acesso.nivel === 'amostra') {
        if (tipoPlano === 'plano') acesso.restam = Math.max(0, (acesso.restam ?? 1) - 1);
        if (typeof gasto.ajustes === 'number') acesso.ajustes = gasto.ajustes;
        if (gasto.de === 'onboarding') acesso.onboarding = false;
      }
      const semanas = semanasDoPlano(plano as { semanas?: unknown; etapas?: { semanas?: unknown }[] });
      /* o começo do contador (parar de…): a data sai no código, até hoje; sem data, o app conta do dia em que o plano começar */
      const habitos = Array.isArray(plano.habitos)
        ? (plano.habitos as Record<string, unknown>[]).map(({ desde, ...h }) => {
            const d = h.jeito === 'parar' ? desdeDoTexto(hoje.dia, desde) : null;
            return d ? { ...h, desde: d } : h;
          })
        : plano.habitos;
      plano = { ...plano, semanas, habitos };
      return resposta(texto.trim() || textoConversa, plano, {
        chegada: chegada(hoje.dia, semanas),
        usou: plano.usou ?? [],
        area: areaDoPlano(plano.area, areas, daConversa),
      });
    }
    return resposta('Não consegui montar o plano agora. Tente de novo em um instante.');
  } catch (err) {
    if (err instanceof Anthropic.APIUserAbortError || sinal.aborted) return erro('parado', 499);
    /* nos registros da função: só o status e a mensagem da API (nunca o que a pessoa escreveu) */
    console.error('nivo-ia falhou', err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : String(err));
    if (err instanceof Anthropic.RateLimitError) return erro('ocupado', 503);
    if (err instanceof Anthropic.APIError) return erro(`ia ${err.status}`, 502);
    return erro('falha', 500);
  }
}

/* a frase de quando não cabe mais um plano ou um ajuste: no Plus, o limite do mês; no grátis, o que ainda dá para fazer */
export function textoDoLimite(tipo: 'plano' | 'refazer', u: Uso, gratis: boolean) {
  if (!gratis)
    return tipo === 'plano'
      ? `Este mês você já começou ${u.limite} planos novos. No dia 1º libera de novo. Enquanto isso, posso ajustar um plano que você já tem.`
      : `Este mês você já refez planos ${u.limite} vezes. No dia 1º libera de novo. Você pode mudar o plano à mão em Editar.`;
  if (tipo === 'plano')
    return (u.ajustes ?? 0) > 0
      ? 'No grátis, eu monto 1 plano novo por mês, e o deste mês já saiu. No dia 1º libera outro. Enquanto isso, posso ajustar o plano que você já tem, ou você monta um à mão.'
      : 'No grátis, eu monto 1 plano novo por mês, e o deste mês já saiu. No dia 1º libera outro. Você também pode montar um plano à mão, ou conhecer o Plus.';
  /* no grátis, os ajustes vêm com o plano que o Nivo monta: o plano feito à mão não tem, e isso não é "acabaram" */
  return 'No grátis, os ajustes com o Nivo vêm com os planos que ele monta, e este plano não tem mais nenhum. Você pode mudar o plano à mão em Editar, ou pedir ao Nivo um plano novo.';
}

/* monta o plano no Sonnet, em partes: cada busca na web e cada grupo do plano (etapas, hábitos, tarefas, listas) vira uma fase.
   pause_turn (a busca demorou): continua de onde parou, até 3 vezes. */
async function montar(
  claude: Anthropic,
  system: { type: 'text'; text: string; cache_control: { type: 'ephemeral' } }[],
  mensagens: Anthropic.MessageParam[],
  op: { signal: AbortSignal },
  fase: (f: Fase) => void,
  custo: (modelo: string, u: Partial<Anthropic.Usage> | undefined) => Promise<void>,
  buscar = true,
) {
  const msgs = [...mensagens];
  for (let i = 0; ; i++) {
    const s = claude.beta.messages.stream(
      {
        model: PLANOS,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium' },
        system,
        tools: buscar ? [buscaNaWeb as never, proporPlano as never] : [proporPlano as never],
        messages: msgs as never,
      },
      op,
    );
    /* o que cada bloco que chega é: a busca (a pergunta chega aos poucos) e o plano (os grupos aparecem na ordem do esquema) */
    let bloco: { tipo: string; nome?: string; json: string } | null = null;
    const vistos = new Set<string>();
    s.on('streamEvent', ev => {
      if (ev.type === 'content_block_start') {
        const b = ev.content_block as { type: string; name?: string };
        bloco = { tipo: b.type, nome: b.name, json: '' };
        if (b.type === 'tool_use' && b.name === 'propor_plano') fase({ fase: 'juntando' });
      } else if (ev.type === 'content_block_delta' && bloco && ev.delta.type === 'input_json_delta') {
        bloco.json += ev.delta.partial_json;
        if (bloco.tipo === 'tool_use')
          for (const g of GRUPOS)
            if (!vistos.has(g) && bloco.json.includes(`"${g}"`)) {
              vistos.add(g);
              fase({ fase: 'grupo', grupo: g });
            }
      } else if (ev.type === 'content_block_stop' && bloco) {
        if (bloco.tipo === 'server_tool_use' && bloco.nome === 'web_search') {
          try {
            const q = String(JSON.parse(bloco.json || '{}').query ?? '').trim();
            if (q) fase({ fase: 'buscando', busca: q.slice(0, 80) });
          } catch {
            /* a pergunta da busca veio incompleta: segue sem mostrar */
          }
        }
        bloco = null;
      }
    });
    const r = await s.finalMessage();
    await custo(String(r.model || PLANOS), r.usage as Partial<Anthropic.Usage>);
    if (r.stop_reason !== 'pause_turn' || i >= 2) return r;
    msgs.push({ role: 'assistant', content: r.content as never });
  }
}
