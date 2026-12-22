// nivo-ia: a conversa do Nivo com o Claude. Recebe as últimas mensagens da pessoa (com login), responde em pt-BR e,
// quando faz sentido, chama a ferramenta propor_plano: o app mostra o plano num cartão para a pessoa aceitar ou mudar.
// Segredo: ANTHROPIC_API_KEY nas variáveis da função (supabase secrets set), nunca no app nem no repositório.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODELO = 'claude-opus-5-6';
const LIMITE_DIA = 30; // mensagens por pessoa por dia
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const SISTEMA = `Você é o Nivo, um assistente pessoal de produtividade e bem-estar. Fala português do Brasil, com frases curtas, em "você".
Seu trabalho: entender o que a pessoa quer mudar na vida dela (saúde, estudo, sono, rotina, trabalho, hábitos) e montar um plano que ela consiga seguir.
Como agir:
- Se faltar algo que muda o plano (prazo, nível atual, dias livres, horário), faça no máximo 2 perguntas curtas, numa mensagem só.
- Quando der para montar, chame propor_plano e escreva antes uma ou duas frases dizendo a ideia do plano. Não repita o plano em texto: o app mostra o cartão.
- Plano bom é pequeno: no máximo 4 hábitos, poucas tarefas com data, uma rotina do dia curta. Comece leve e suba aos poucos.
- Se a pessoa pedir para mudar, chame propor_plano de novo com o plano inteiro já mudado.
- Dúvidas gerais (como fazer, quanto, por quê) você responde direto, sem plano.
- Saúde: dê orientações gerais e seguras; para dor, remédio, dieta restritiva ou doença, diga para procurar um profissional. Nunca diagnostique.
- Se a pessoa falar em se machucar ou em não querer viver, acolha, diga que ela não está sozinha e indique o CVV (ligue 188, de graça, 24 horas).`;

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
          required: ['nome', 'alvo', 'dias', 'hora'],
          properties: {
            nome: { type: 'string' },
            alvo: { type: ['string', 'null'], description: 'Quanto, por exemplo "20 páginas" ou "30 min"' },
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
  try {
    const r = await claude.beta.messages.create({
      model: MODELO,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: [{ type: 'text', text: SISTEMA, cache_control: { type: 'ephemeral' } }],
      tools: [proporPlano],
      messages: mensagens,
    });
    if (r.stop_reason === 'refusal') return json({ texto: 'Não posso ajudar com isso. Quer montar um plano para outra coisa?', plano: null });
    let texto = '';
    let plano: unknown = null;
    for (const b of r.content) {
      if (b.type === 'text') texto += b.text;
      else if (b.type === 'tool_use' && b.name === 'propor_plano' && r.stop_reason === 'tool_use') plano = b.input;
    }
    return json({ texto: texto.trim(), plano });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ erro: 'ocupado' }, 503);
    if (err instanceof Anthropic.APIError) return json({ erro: `ia ${err.status}` }, 502);
    return json({ erro: 'falha' }, 500);
  }
});
