// nivo-ia: a conversa do Nivo com o Claude. Recebe as últimas mensagens da pessoa (com login) e responde em pt-BR.
// Dois modelos (Marcel, 22/12/2026, pelo custo): o Haiku conversa e, quando é hora de montar ou mudar um plano, chama montar_plano;
// aí o Sonnet monta o plano inteiro com propor_plano, e o app mostra o cartão para a pessoa aceitar ou mudar.
// Segredo: ANTHROPIC_API_KEY nas variáveis da função (supabase secrets set), nunca no app nem no repositório.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const CONVERSA = 'claude-haiku-5-5';
const PLANOS = 'claude-sonnet-5-6';
const LIMITE_DIA = 30; // mensagens por pessoa por dia
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const BASE = `Você é o Nivo, um assistente pessoal de produtividade e bem-estar. Fala português do Brasil, com frases curtas, em "você".
Seu trabalho: entender o que a pessoa quer mudar na vida dela (saúde, estudo, sono, rotina, trabalho, hábitos) e montar um plano que ela consiga seguir.
Como agir:
- Se faltar algo que muda o plano (prazo, nível atual, dias livres, horário), faça no máximo 2 perguntas curtas, numa mensagem só.
- Dúvidas gerais (como fazer, quanto, por quê) você responde direto, sem plano.
- Saúde: dê orientações gerais e seguras; para dor, remédio, dieta restritiva ou doença, diga para procurar um profissional. Nunca diagnostique.
- Se a pessoa falar em se machucar ou em não querer viver, acolha, diga que ela não está sozinha e indique o CVV (ligue 188, de graça, 24 horas).`;

const SISTEMA_CONVERSA = `${BASE}
- Quando já der para montar um plano, ou a pessoa pedir para mudar um plano, chame montar_plano com o pedido resumido. Não escreva o plano você mesmo.`;

const SISTEMA_PLANO = `${BASE}
Agora é hora de montar o plano: chame propor_plano com o plano inteiro e escreva antes uma ou duas frases dizendo a ideia dele. Não repita o plano em texto: o app mostra o cartão.
- Hábito que tem número no dia (água, páginas, minutos de estudo, km, horas de sono) leva medida, para a pessoa somar com um toque; o alvo em texto continua curto.
- Plano bom é pequeno e realista: no máximo 4 hábitos, poucas tarefas com data, uma rotina do dia curta. Comece leve e suba aos poucos, e deixe folga para descanso e imprevistos.
- Se for uma mudança, devolva o plano inteiro já mudado (as mensagens marcadas [plano proposto] mostram o plano atual).`;

const montarPlano: Anthropic.Tool = {
  name: 'montar_plano',
  description: 'Passa para a montagem do plano. Use quando já souber o objetivo e o prazo, ou quando a pessoa pedir para mudar um plano.',
  strict: true,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['pedido'],
    properties: { pedido: { type: 'string', description: 'O que montar ou mudar, numa frase' } },
  },
};

const proporPlano: Anthropic.Tool = {
  name: 'propor_plano',
  description:
    'Mostra à pessoa um plano para ela aceitar ou pedir mudança. Use quando já souber o objetivo e o prazo. dias: 0 = domingo … 6 = sábado. tarefas.dia: quantos dias depois do início (0 = hoje). hora no formato HH:MM ou null.',
  strict: true,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['nome', 'objetivo', 'semanas', 'habitos', 'tarefas', 'rotina', 'dicas'],
    properties: {
      nome: { type: 'string', description: 'Nome curto do plano, até 60 caracteres' },
      objetivo: { type: 'string', description: 'O resultado, em uma frase' },
      semanas: { type: 'integer', description: 'Duração, de 1 a 52' },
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
    },
  },
};

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ erro: 'método' }, 405);

  const auth = req.headers.get('Authorization') ?? '';
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: u } = await db.auth.getUser();
  if (!u.user) return json({ erro: 'entre na conta' }, 401);

  let corpo: { mensagens?: { role: string; content: string }[] };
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

  const { data: cabe, error: e } = await db.rpc('usar_ia', { p_limite: LIMITE_DIA });
  if (e) return json({ erro: 'limite' }, 500);
  if (!cabe) return json({ erro: 'limite do dia' }, 429);

  const claude = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
  const sistema = (t: string) => [{ type: 'text' as const, text: t, cache_control: { type: 'ephemeral' as const } }];
  const recusa = { texto: 'Não posso ajudar com isso. Quer montar um plano para outra coisa?', plano: null };
  try {
    // 1) a conversa, no Haiku (sem fallback no servidor para o Haiku; a recusa vira uma frase)
    const c = await claude.messages.create({
      model: CONVERSA,
      max_tokens: 4000,
      output_config: { effort: 'low' },
      system: sistema(SISTEMA_CONVERSA),
      tools: [montarPlano],
      messages: mensagens,
    });
    if (c.stop_reason === 'refusal') return json(recusa);
    const textoConversa = c.content.flatMap(b => (b.type === 'text' ? [b.text] : [])).join('').trim();
    const querPlano = c.stop_reason === 'tool_use' && c.content.some(b => b.type === 'tool_use' && b.name === 'montar_plano');
    if (!querPlano) return json({ texto: textoConversa, plano: null });

    // 2) o plano, no Sonnet; a saída fora do formato (schema_enforcement_failed) é descartada e pedida uma vez de novo
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      const r = await claude.beta.messages.create({
        model: PLANOS,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium' },
        system: sistema(SISTEMA_PLANO),
        tools: [proporPlano],
        messages: mensagens,
      });
      if (r.stop_reason === 'refusal') return json(recusa);
      if (r.stop_reason === 'schema_enforcement_failed') continue;
      let texto = '';
      let plano: unknown = null;
      for (const b of r.content) {
        if (b.type === 'text') texto += b.text;
        else if (b.type === 'tool_use' && b.name === 'propor_plano' && r.stop_reason === 'tool_use') plano = b.input;
      }
      return json({ texto: texto.trim() || textoConversa, plano });
    }
    return json({ texto: 'Não consegui montar o plano agora. Tente de novo em um instante.', plano: null });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ erro: 'ocupado' }, 503);
    if (err instanceof Anthropic.APIError) return json({ erro: `ia ${err.status}` }, 502);
    return json({ erro: 'falha' }, 500);
  }
});
