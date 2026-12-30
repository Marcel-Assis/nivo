// Os blocos do Nivo: cada coisa que ele vê, cria ou muda no Nivo é um bloco registrado aqui (como a Mya faz no Homya).
// Um bloco = nome, frase simples do que faz, esquema dos campos, as tabelas que toca e o que fazer quando é chamado.
// As instruções do Nivo e o "o que você sabe fazer?" saem desta lista (instrucoes.ts): bloco novo entra sozinho.
// Frente nova com tabela nova acrescenta o bloco dela aqui, ou um motivo em SEM_BLOCO (o teste de cobertura confere).
// Os blocos gravam com o cliente da pessoa (o RLS do banco vale), nunca por fora.
import type Anthropic from 'npm:@anthropic-ai/sdk';
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import type { Area } from './areas.ts';
import { type Criar, type DoDia, type Marcou, criar, marcar } from './acoes.ts';
// frente 04: ver_dinheiro e anotar_gasto (./dinheiro.ts) ficam fora dos BLOCOS na 1.0 (Marcel, 27/12/2026: do dinheiro, só o
// objetivo de juntar, como plano). Para voltar: import { anotarGasto, verDinheiro } from './dinheiro.ts' e os dois de volta nos BLOCOS.

export type Assunto = 'rotina' | 'preferencia' | 'nao_funcionou' | 'cuidado' | 'outro';
export const ASSUNTOS: Assunto[] = ['rotina', 'preferencia', 'nao_funcionou', 'cuidado', 'outro'];

/* um item de "O que o Nivo sabe de você"; ref é o apelido curto (m1, m2…) que o Nivo usa, para não gastar com o id inteiro */
/* area: o id da área quando o fato é só dela (Roda da Vida, 30/12/2026); null = vale para tudo */
export type ItemMemoria = { id: string; ref: string; texto: string; assunto: Assunto; area?: string | null };

/* o que a resposta leva para o app além do texto: o app mostra "Guardei: …" com Desfazer */
export type Saida = {
  lembrou: { id: string; texto: string; assunto: Assunto; trocou: string | null }[];
  esqueceu: { id: string; texto: string; assunto: Assunto }[];
  pedidoPlano: string | null;
  /* o que o app aplica: marcar (na hora, com Desfazer) e criar (prévia com Criar) */
  marcou: Marcou[];
  criar: Criar[];
  /* frente 08: o pedido é para mudar um plano que já existe (conta no "refazer" do mês, não nos planos novos) */
  refazer?: boolean;
  /* respostas prontas para a pergunta do Nivo: o app mostra para tocar (o campo continua livre) */
  opcoes: string[];
};

export type Contexto = {
  db: SupabaseClient;
  memoria: ItemMemoria[];
  saida: Saida;
  ativos: Bloco[];
  /* o dia da pessoa (o app manda), as áreas e a de esta conversa, e hoje em AAAA-MM-DD (São Paulo) */
  doDia: DoDia[];
  areas: Area[];
  daConversa: Area | null;
  hoje: string;
  /* a pessoa deu o aceite de dados de saúde (tabela aceites); false = o Nivo não guarda nem lê memória de saúde (assunto cuidado) */
  saude?: boolean;
  /* a conversa é de um plano (Mudar com o Nivo): uma tarefa ou um hábito pedido pode entrar nele (criar.no_plano), sem refazer o plano */
  doPlano?: boolean;
};

export type Bloco = {
  nome: string;
  /* frase simples, em "eu", para a lista do que o Nivo alcança */
  resumo: string;
  descricao: string;
  esquema: Anthropic.Tool['input_schema'];
  /* ver = só lê; gravar = cria, muda ou apaga; passar = entrega a vez para o modelo que monta planos */
  tipo: 'ver' | 'gravar' | 'passar';
  tabelas: string[];
  /* só aparece quando a tabela já existe no banco (a migração pode ainda não ter sido colada) */
  precisaMemoria?: boolean;
  /* quantas coisas o pedido apaga ou muda: 3 ou mais pedem confirmação antes (a regra é de todos os blocos) */
  alcance?: (e: Record<string, unknown>) => number;
  /* false = sem strict na API: a API aceita no máximo 16 campos com tipo em lista ou anyOf somando os blocos strict
     (o criar tem bem mais); o executar do bloco confere cada campo, então o que vier errado cai fora ali */
  estrito?: boolean;
  executar: (e: Record<string, unknown>, ctx: Contexto) => Promise<string>;
};

export const MUITAS = 3;
export const MEMORIA_MAX = 80; // itens por pessoa (o banco também barra)

const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const assunto = (v: unknown): Assunto => (ASSUNTOS.includes(v as Assunto) ? (v as Assunto) : 'outro');
const porRef = (ctx: Contexto, ref: unknown) => ctx.memoria.find(m => m.ref === ref);

const lembrar: Bloco = {
  nome: 'lembrar',
  resumo: 'guardo o que você me conta de você (rotina, horário em que rende, gostos, o que já não funcionou) para usar nos planos',
  descricao:
    'Guarda em "O que o Nivo sabe de você" um fato que a pessoa disse sobre ela mesma e que vale por mais tempo (rotina, escala, tempo livre, horário em que rende, gostos, o que já não funcionou, um limite de saúde). Use só com o que ela disse, nunca com um palpite seu. Fato que só vale para uma área ("na corrida, prefiro de manhã", "no estudo, travo em matemática") leva o apelido dela em area; o que vale para a vida toda (rotina, escala, tempo livre) vai com area null. Para atualizar algo que já está guardado, passe o apelido dele em troca. Depois, diga numa frase curta o que guardou.',
  tipo: 'gravar',
  tabelas: ['memoria'],
  precisaMemoria: true,
  esquema: {
    type: 'object',
    additionalProperties: false,
    required: ['texto', 'assunto', 'troca', 'area'],
    properties: {
      area: { type: ['string', 'null'], description: 'Apelido da área (a1, a2…) quando o fato é só dela; null quando vale para tudo' },
      texto: { type: 'string', description: 'Em terceira pessoa e curto, até 160 caracteres. Ex.: "Rende mais de manhã, antes das 9h"' },
      assunto: { type: 'string', enum: ASSUNTOS, description: 'rotina, preferencia, nao_funcionou, cuidado (saúde e limites) ou outro' },
      troca: { type: ['string', 'null'], description: 'Apelido (m1, m2…) do item que este substitui, ou null' },
    },
  },
  async executar(e, ctx) {
    const t = texto(e.texto, 160);
    if (!t) return 'Nada guardado: o texto veio vazio.';
    const a = assunto(e.assunto);
    const area = ctx.areas.find(x => x.ref === e.area)?.id ?? null;
    if (a === 'cuidado' && ctx.saude === false)
      return 'Não guardei: é dado de saúde, e a pessoa não deu o aceite de saúde. Diga que, para o Nivo lembrar disso, ela aceita em Você › Conta.';
    const velho = e.troca ? porRef(ctx, e.troca) : undefined;
    if (velho) {
      const { error } = await ctx.db.from('memoria').update({ texto: t, assunto: a, area, atualizado_em: new Date().toISOString() }).eq('id', velho.id);
      if (error) return 'Não consegui guardar agora.';
      ctx.saida.lembrou.push({ id: velho.id, texto: t, assunto: a, trocou: velho.texto });
      Object.assign(velho, { texto: t, assunto: a, area });
      return `Trocado ${velho.ref}: ${t}`;
    }
    if (ctx.memoria.length >= MEMORIA_MAX) return `Não guardei: já há ${MEMORIA_MAX} coisas guardadas. Sugira à pessoa apagar o que não vale mais.`;
    const { data, error } = await ctx.db.from('memoria').insert({ texto: t, assunto: a, origem: 'ivo', area }).select('id').single();
    if (error || !data) return 'Não consegui guardar agora.';
    const ref = `m${ctx.memoria.length + 1}`;
    ctx.memoria.push({ id: data.id, ref, texto: t, assunto: a, area });
    ctx.saida.lembrou.push({ id: data.id, texto: t, assunto: a, trocou: null });
    return `Guardado como ${ref}: ${t}`;
  },
};

const esquecer: Bloco = {
  nome: 'esquecer',
  resumo: 'apago o que você pedir de "O que o Nivo sabe de você"',
  descricao:
    'Apaga itens de "O que o Nivo sabe de você" quando a pessoa pede, ou quando ela diz que algo guardado não vale mais. Com 3 ou mais itens, pergunte antes e só chame com confirmado true depois do sim dela.',
  tipo: 'gravar',
  tabelas: ['memoria'],
  precisaMemoria: true,
  alcance: e => (Array.isArray(e.itens) ? e.itens.length : 0),
  esquema: {
    type: 'object',
    additionalProperties: false,
    required: ['itens', 'confirmado'],
    properties: {
      itens: { type: 'array', items: { type: 'string' }, description: 'Apelidos (m1, m2…) dos itens' },
      confirmado: { type: 'boolean', description: 'true só se a pessoa já disse sim para apagar tudo isso' },
    },
  },
  async executar(e, ctx) {
    const alvo = (Array.isArray(e.itens) ? e.itens : []).map(r => porRef(ctx, r)).filter((m): m is ItemMemoria => !!m);
    if (!alvo.length) return 'Nada apagado: não achei esses itens.';
    const { error } = await ctx.db.from('memoria').delete().in('id', alvo.map(m => m.id));
    if (error) return 'Não consegui apagar agora.';
    for (const m of alvo) ctx.saida.esqueceu.push({ id: m.id, texto: m.texto, assunto: m.assunto });
    ctx.memoria = ctx.memoria.filter(m => !alvo.includes(m));
    return `Apagado: ${alvo.map(m => m.ref).join(', ')}`;
  },
};

const montarPlano: Bloco = {
  nome: 'montar_plano',
  resumo: 'monto um plano para qualquer objetivo (estudo, saúde, carreira, dinheiro, uma competência, mudar de vida) e refaço quando a vida aperta; você vê a prévia e só começa se quiser',
  descricao:
    'Passa para a montagem do plano. Use quando já souber o objetivo e o bastante para começar (ponto de partida, prazo ou tempo livre), ou quando a pessoa pedir para mudar ou refazer um plano. Não escreva o plano você mesmo.',
  tipo: 'passar',
  tabelas: ['planos'],
  esquema: {
    type: 'object',
    additionalProperties: false,
    required: ['pedido', 'refazer'],
    properties: {
      pedido: { type: 'string', description: 'O que montar ou mudar, numa frase, com o que já se sabe (prazo, tempo livre, nível)' },
      refazer: { type: 'boolean', description: 'true quando é para mudar ou refazer um plano que já existe ou que acabou de ser proposto; false para um plano novo' },
    },
  },
  async executar(e, ctx) {
    ctx.saida.pedidoPlano = texto(e.pedido, 600) || 'Montar o plano da conversa';
    ctx.saida.refazer = e.refazer === true;
    return 'Ok, montando.';
  },
};

const verCapacidades: Bloco = {
  nome: 'ver_capacidades',
  resumo: 'conto o que eu sei fazer no Nivo',
  descricao: 'Lista o que você alcança no Nivo e o que ainda não faz. Use quando a pessoa perguntar o que você sabe fazer, ou antes de dizer que não dá.',
  tipo: 'ver',
  tabelas: [],
  esquema: { type: 'object', additionalProperties: false, required: [], properties: {} },
  async executar(_e, ctx) {
    return capacidades(ctx.ativos.filter(b => b.nome !== 'ver_capacidades'));
  },
};

/* respostas prontas (Marcel, 27/12/2026: responder fácil): uma pergunta por vez, com opções curtas para tocar */
const oferecerRespostas: Bloco = {
  nome: 'oferecer_respostas',
  resumo: 'quando pergunto algo, mostro respostas prontas para você tocar',
  descricao:
    'Mostra, embaixo da sua pergunta, de 2 a 4 respostas curtas para a pessoa tocar. Use sempre que fizer uma pergunta cuja resposta caiba em poucas opções (tempo livre, nível, prazo, qual área). Escreva a pergunta no texto antes de chamar. Uma pergunta por mensagem. O app já põe "Ainda não sei" e o campo continua livre; não repita essa opção.',
  tipo: 'ver',
  tabelas: [],
  esquema: {
    type: 'object',
    additionalProperties: false,
    required: ['opcoes'],
    properties: { opcoes: { type: 'array', items: { type: 'string' }, description: 'De 2 a 4 respostas, cada uma com até 40 caracteres, nas palavras da pessoa (ex.: "1 hora por dia", "Dia sim, dia não")' } },
  },
  async executar(e, ctx) {
    const op = (Array.isArray(e.opcoes) ? e.opcoes : []).map(o => texto(o, 40)).filter(Boolean);
    ctx.saida.opcoes = [...new Set(op)].filter(o => !/^ainda n[ãa]o sei$/i.test(o)).slice(0, 4);
    return ctx.saida.opcoes.length ? 'Opções mostradas.' : 'Nada mostrado: vieram vazias.';
  },
};

/* o que o Nivo não conseguiu fazer (Marcel, 27/12/2026: monitorar para saber o que vale criar). Guarda só a categoria e um resumo
   genérico da função que faltou, nunca a mensagem da pessoa; o painel do admin mostra o que mais se repete. */
export const CATEGORIAS_FALTA = ['habito', 'tarefa', 'agenda', 'lista', 'projeto', 'anotacao', 'plano', 'dinheiro', 'saude', 'casa', 'aviso', 'conectar', 'outro'] as const;
const anotarFalta: Bloco = {
  nome: 'anotar_falta',
  resumo: 'quando você pede algo que eu ainda não sei fazer, aviso o time do Nivo (só o tipo do pedido, sem o que você escreveu)',
  descricao:
    'Registra, para o time do Nivo, uma função que faltou no app para atender o pedido. Use quando a pessoa pede algo que nenhum bloco faz, ou que você só fez pela metade (do jeito mais próximo). ' +
    'resumo: o nome genérico da função que faltou, até 60 caracteres, sem nada da pessoa (nada de nomes, valores, datas, saúde ou lugares). Ex.: "lembrete no celular para tarefa", "ler extrato do banco", "ranking com amigos". ' +
    'Uma vez por pedido. Não conte à pessoa que registrou, a não ser que ela pergunte; diga só o que não consegue e o que fez no lugar.',
  tipo: 'gravar',
  tabelas: ['faltas_ia'],
  esquema: {
    type: 'object',
    additionalProperties: false,
    required: ['categoria', 'resumo'],
    properties: {
      categoria: { type: 'string', enum: [...CATEGORIAS_FALTA] },
      resumo: { type: 'string', description: 'A função que faltou, genérica, até 60 caracteres' },
    },
  },
  async executar(e, ctx) {
    const resumo = texto(e.resumo, 60).toLocaleLowerCase('pt-BR').replace(/[.!]+$/, '');
    if (!resumo) return 'Nada registrado: veio sem resumo.';
    const categoria = (CATEGORIAS_FALTA as readonly string[]).includes(e.categoria as string) ? e.categoria : 'outro';
    const { error } = await ctx.db.rpc('anotar_falta_ia', { p_categoria: categoria, p_resumo: resumo });
    return error ? 'Não consegui registrar agora (siga a conversa).' : 'Registrado para o time.';
  },
};

export const BLOCOS: Bloco[] = [verCapacidades, montarPlano, lembrar, esquecer, marcar, criar,
  oferecerRespostas,
  anotarFalta,
];

/* o que o Nivo ainda não faz: ele diz que ainda não faz, sem inventar (cada frente tira daqui o que passa a ter bloco) */
export const AINDA_NAO = [
  'anotar gastos, contas, renda, dívidas ou orçamento: do dinheiro, o Nivo só monta e acompanha o plano para juntar um valor ("Juntar R$ 5 mil até junho")',
  'escala com turnos que giram (manhã, tarde, noite) ou mudar um dia da escala (folga extra, troca): a pessoa faz em Você › Rotina',
];

/* fora do Nivo: o que é da casa fica no Homya */
export const DA_CASA = 'compras da casa, contas da casa, tarefas de quem mora junto, ranking e liga da casa';

/* tabelas do Nivo que nenhum bloco toca, com o motivo (o teste de cobertura exige bloco ou motivo para cada tabela) */
export const SEM_BLOCO: Record<string, string> = {
  do_homya: 'o que vem do Homya para o Hoje junto (frente 07): o app mostra e marca, o Nivo não mexe',
  homya_trazido: 'registro do que já foi trazido do Homya (frente 07), só para não trazer duas vezes',
  areas: 'as áreas vão no contexto de cada conversa; a área de um plano novo o Nivo propõe na prévia (area), e o app cria quando a pessoa começa o plano',
  avisos_ia: 'o "Avisar sobre esta resposta" da pessoa: o app grava, o time lê; o Nivo não mexe',
  dinheiro: 'o Dinheiro completo (frente 04) saiu das telas e do Nivo na 1.0; a tabela e o que a pessoa anotou ficam guardados',
  dados02: 'rotina, escala e o jeito de cada hábito (frente 02): o Nivo recebe o dia já montado pelo app, sem ler a tabela',
};

export const capacidades = (bs: Bloco[]) =>
  `O que eu faço no Nivo:\n${bs.map(b => `- ${b.resumo}`).join('\n')}\nAinda não faço:\n${AINDA_NAO.map(a => `- ${a}`).join('\n')}\nIsso fica no Homya: ${DA_CASA}.`;

/* os blocos que valem nesta conversa, em ordem fixa (a ordem fixa deixa o cache do começo da conversa valer) */
export const blocosAtivos = (memoriaOk: boolean) => BLOCOS.filter(b => !b.precisaMemoria || memoriaOk);

export const ferramentas = (bs: Bloco[]): Anthropic.Tool[] =>
  bs.map(b => ({ name: b.nome, description: b.descricao, ...(b.estrito === false ? {} : { strict: true }), input_schema: b.esquema }));

/* roda um bloco pedido pelo modelo; mudança grande sem confirmação volta como pergunta */
export async function rodar(bs: Bloco[], nome: string, e: Record<string, unknown>, ctx: Contexto): Promise<{ texto: string; erro: boolean }> {
  const b = bs.find(x => x.nome === nome);
  if (!b) return { texto: `Não existe o bloco ${nome}.`, erro: true };
  if (b.alcance && b.alcance(e) >= MUITAS && e.confirmado !== true)
    return { texto: `Isso mexe em ${b.alcance(e)} coisas. Mostre à pessoa o que muda e pergunte antes; chame de novo com confirmado true depois do sim.`, erro: false };
  try {
    return { texto: await b.executar(e, ctx), erro: false };
  } catch {
    return { texto: 'Deu erro ao fazer isso agora.', erro: true };
  }
}
