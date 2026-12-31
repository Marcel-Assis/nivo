// Criar e marcar por frase (frente 05, com as frentes 02 e 03 na main).
// O Nivo não grava direto nessas tabelas: devolve a ação e o app aplica pela loja dele (a fila, o Desfazer, o aparelho sem internet).
// Marcar ("bebi 500 ml", "fiz a corrida") o app aplica na hora, com Desfazer. Criar ("dentista quinta 14h") vira uma prévia com
// "Criar": nada é criado sem o sim da pessoa. Datas no código: o Nivo diz "daqui a N dias" ou o dia da semana, nunca a data.
// Remédios e ciclo (Marcel, 27/12/2026): o Nivo prepara, e o app só cria com o aceite de saúde (frente 09). O que já existe deles não vem para o Nivo.
import type { Bloco, Contexto } from './blocos.ts';
import { desdeQuando, ESQUEMA_DESDE, somarDias } from './datas.ts';

/* uma linha do dia que o app manda (o que aparece no Hoje e se marca); ref é o apelido curto (d1, d2…) */
export type DoDia = {
  ref: string;
  chave: string;
  tipo: 'habito' | 'tarefa' | 'nota' | 'lista' | 'projeto';
  titulo: string;
  feito: boolean;
  medida: { unidade: string; alvo: number; valor: number } | null;
};

export type Marcou = { chave: string; tipo: DoDia['tipo']; titulo: string; somar: number | null; desfazer: boolean };
/* o que o app cria quando a pessoa toca em Criar. Os campos além do básico só vêm quando valem para o tipo.
   area = id de uma área que já existe; areaNova = nome de uma área nova (o app cria junto, ou usa a de mesmo nome) */
export type Repete = { tipo: 'dias' | 'depois'; cada: number } | { tipo: 'semana'; dias: number[]; cada: number } | { tipo: 'mes'; dia: number } | { tipo: 'ano' };
export type MedidaCriar = { unidade: string; alvo: number; passo: number };
export type Criar = {
  tipo: 'tarefa' | 'anotacao' | 'compra' | 'compromisso' | 'lista' | 'projeto' | 'habito' | 'area' | 'escala' | 'rotina' | 'comida' | 'meta_calorias' | 'remedio' | 'ciclo' | 'widget' | 'mudar_area' | 'apagar_area' | 'mover_objetivo' | 'ligar';
  nome: string;
  dia: string | null;
  hora: string | null;
  area: string | null;
  areaNova?: string;
  itens?: string[]; // itens da lista, etapas do projeto, linhas da anotação
  repete?: Repete; // tarefa que se repete
  dias?: number[]; // hábito: dias da semana (0 = domingo)
  medida?: MedidaCriar | null; // hábito que se mede (qualquer unidade)
  jeito?: 'parar' | 'peso'; // hábito "Parar de…" (dias sem) ou de anotar o peso
  desde?: string; // hábito "Parar de…": o dia em que a contagem começa (AAAA-MM-DD, até hoje), quando a pessoa disse
  lugar?: string; // compromisso
  aviso?: number; // compromisso: minutos antes (1440 = na véspera)
  escala?: EscalaCriar; // escala de trabalho (uma das prontas da frente 02)
  rotina?: RotinaCriar; // um tipo de dia da rotina (acordar, dormir, blocos)
  comida?: { gramas: number; refeicao: Refeicao }; // dieta: o que comeu (nome = o alimento; o app acha na TACO)
  kcal?: number; // dieta: meta de calorias do dia
  remedio?: { dose: string | null; horarios: string[]; ate: string | null }; // remédio que a pessoa disse que toma (dias = dias da semana)
  ciclo?: 'comecou' | 'terminou'; // ciclo menstrual: no dia de "dia"
  widget?: { tipo: (typeof TIPOS_WIDGET)[number]; de: string | null }; // um número no alto do Hoje (contador: a data vai em "dia"; hábito e juntar: de = o nome)
  noPlano?: boolean; // tarefa ou hábito que entra no plano desta conversa (na etapa de agora), sem refazer o plano (Roda da Vida, 30/12/2026)
};
export const TIPOS_WIDGET = ['contador', 'habito', 'semana', 'juntar'] as const;
export const PRONTAS_ESCALA = ['5x2', '12x36', '24x48', '6x1', '5x1', '4x4'] as const;
export type EscalaCriar = { pronta: (typeof PRONTAS_ESCALA)[number]; primeiro: string; entrada: string; saida: string };
export const DIAS_ROTINA = ['trabalho', 'folga', 'descanso'] as const;
export type RotinaCriar = { dia: (typeof DIAS_ROTINA)[number]; acordar: string | null; dormir: string | null; blocos: { hora: string; fim: string | null; nome: string }[] | null };
export const REFEICOES = ['cafe', 'almoco', 'lanche', 'jantar', 'extra'] as const;
export type Refeicao = (typeof REFEICOES)[number];

const TIPOS: DoDia['tipo'][] = ['habito', 'tarefa', 'nota', 'lista', 'projeto'];
const curto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');

/* o que o app mandou, limpo: no máximo 40 linhas, sem remédio e sem compromisso (não se marca) */
export function limparDoDia(v: unknown): DoDia[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(x => x && typeof x.chave === 'string' && typeof x.titulo === 'string' && TIPOS.includes(x.tipo))
    .slice(0, 40)
    .map((x, i) => {
      const m = x.medida;
      const medida =
        m && typeof m.unidade === 'string' && Number.isFinite(m.alvo) && Number.isFinite(m.valor) ? { unidade: m.unidade.slice(0, 12), alvo: Number(m.alvo), valor: Number(m.valor) } : null;
      return { ref: `d${i + 1}`, chave: x.chave.slice(0, 120), tipo: x.tipo, titulo: curto(x.titulo, 80), feito: !!x.feito, medida };
    });
}

/* "hoje", "amanhã", "quinta": o dia em AAAA-MM-DD a partir de hoje (dia da semana: o próximo, hoje conta se ainda é ele) */
export function diaDe(hoje: string, emDias: unknown, diaDaSemana: unknown): string | null {
  if (Number.isInteger(emDias) && (emDias as number) >= 0 && (emDias as number) <= 366) return somarDias(hoje, emDias as number);
  if (Number.isInteger(diaDaSemana) && (diaDaSemana as number) >= 0 && (diaDaSemana as number) <= 6) {
    const agora = new Date(`${hoje}T12:00:00Z`).getUTCDay();
    return somarDias(hoje, ((diaDaSemana as number) - agora + 7) % 7);
  }
  return null;
}
const horaOk = (h: unknown) => (typeof h === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h) ? h : null);

export const marcar: Bloco = {
  nome: 'marcar',
  resumo: 'marco como feito o que você me conta que fez hoje (um hábito, uma tarefa) e somo no que se mede, como água ou páginas',
  descricao:
    'Marca como feito, hoje, uma linha do dia da pessoa (os apelidos d1, d2… do contexto), quando ela conta que fez. Para hábito que se mede, passe em somar quanto ela fez agora, na unidade dele (ex.: 500 para 500 ml); senão somar é null. Para desmarcar algo que ela não fez, desfazer true. Só use linhas do contexto; o que não está lá, diga que não achou. Depois, diga numa frase curta o que marcou.',
  tipo: 'gravar',
  tabelas: ['feitos', 'registros'],
  alcance: e => (Array.isArray(e.itens) ? e.itens.length : 0),
  esquema: {
    type: 'object',
    additionalProperties: false,
    required: ['itens', 'confirmado'],
    properties: {
      itens: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['ref', 'somar', 'desfazer'],
          properties: {
            ref: { type: 'string', description: 'Apelido da linha do dia (d1, d2…)' },
            somar: { type: ['number', 'null'], description: 'Quanto somar no hábito que se mede, na unidade dele; null para só marcar' },
            desfazer: { type: 'boolean', description: 'true para desmarcar' },
          },
        },
      },
      confirmado: { type: 'boolean', description: 'true só se a pessoa já disse sim (com 3 ou mais linhas)' },
    },
  },
  async executar(e, ctx) {
    const itens = Array.isArray(e.itens) ? (e.itens as { ref?: unknown; somar?: unknown; desfazer?: unknown }[]) : [];
    const feitos: string[] = [];
    for (const it of itens) {
      const l = ctx.doDia.find(d => d.ref === it.ref);
      if (!l) continue;
      const somar = l.medida && Number.isFinite(it.somar) && (it.somar as number) > 0 ? Math.min(it.somar as number, l.medida.alvo * 10) : null;
      const desfazer = it.desfazer === true;
      if (!somar && (desfazer ? !l.feito : l.feito)) continue; // já está como ela disse
      ctx.saida.marcou.push({ chave: l.chave, tipo: l.tipo, titulo: l.titulo, somar, desfazer });
      if (somar && l.medida) l.medida.valor += somar;
      else l.feito = !desfazer;
      feitos.push(`${l.ref} ${l.titulo}${somar ? ` +${somar} ${l.medida?.unidade}` : desfazer ? ' (desmarcado)' : ''}`);
    }
    return feitos.length ? `Marcado: ${feitos.join('; ')}. O app mostra com Desfazer.` : 'Nada marcado: não achei essas linhas no dia, ou já estavam assim.';
  },
};

const TIPOS_CRIAR = ['tarefa', 'anotacao', 'compra', 'compromisso', 'lista', 'projeto', 'habito', 'area', 'escala', 'rotina', 'comida', 'meta_calorias', 'ciclo', 'widget', 'mudar_area', 'apagar_area', 'mover_objetivo', 'ligar'] as const;
const AVISOS = [0, 15, 30, 60, 120, 1440];
const inteiro = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
/* o mesmo que o app aceita (src/blocos/tarefas/repetir.ts, repetirValido) */
export function repeteOk(r: unknown): Repete | null {
  if (!r || typeof r !== 'object') return null;
  const x = r as Record<string, unknown>;
  if ((x.tipo === 'dias' || x.tipo === 'depois') && inteiro(x.cada, 1, 365)) return { tipo: x.tipo, cada: x.cada as number };
  if (x.tipo === 'semana' && Array.isArray(x.dias) && x.dias.length && x.dias.every(d => inteiro(d, 0, 6)))
    return { tipo: 'semana', dias: [...new Set(x.dias as number[])].sort(), cada: inteiro(x.cada, 1, 12) ? (x.cada as number) : 1 };
  if (x.tipo === 'mes' && (x.dia === -1 || inteiro(x.dia, 1, 31))) return { tipo: 'mes', dia: x.dia as number };
  if (x.tipo === 'ano') return { tipo: 'ano' };
  return null;
}
/* qualquer unidade (flexões, clientes, nota de humor de 1 a 5…), com alvo e passo que façam sentido */
export function medidaOk(m: unknown): MedidaCriar | null {
  if (!m || typeof m !== 'object') return null;
  const x = m as Record<string, unknown>;
  const unidade = curto(x.unidade, 16);
  const alvo = Number(x.alvo);
  if (!unidade || !(alvo > 0 && alvo < 1e6)) return null;
  const passo = Number(x.passo);
  return { unidade, alvo, passo: passo > 0 && passo <= alvo ? passo : Math.max(1, Math.min(alvo, Math.round(alvo / 4))) };
}

export const criar: Bloco = {
  nome: 'criar',
  resumo:
    'crio por frase o que o app guarda: tarefa (com dia, hora e repetição), hábito solto (de qualquer medida, "Parar de…" ou peso), compromisso na agenda (com aviso), lista com itens, projeto com etapas, anotação, item de compras área nova, escala de trabalho, horários da rotina e, na dieta, o que comeu e a meta de calorias, remédio com horários e o começo ou o fim da menstruação; você vê e toca em Criar',
  descricao:
    'Prepara para criar o que a pessoa pediu, fora de um plano. Não cria sozinho: o app mostra cada coisa e a pessoa toca em Criar. Tipos: ' +
    'tarefa (algo a fazer; dia, hora e repete se ela disse); anotacao (algo para lembrar; itens viram linhas); compra (item da lista de compras); ' +
    'compromisso (consulta, prova, aniversário: precisa de dia; hora, lugar e aviso opcionais); lista (nome e itens); projeto (vira um objetivo com etapas: nome e as etapas em itens, em ordem); ' +
    'habito (algo para repetir: dias da semana, hora, e como acompanhar: medida com qualquer unidade e alvo por dia, ex. 30 flexões, 5 clientes, humor de 1 a 5; ' +
    'jeito "parar" para parar de algo ou contar os dias desde uma data (contador), com desde quando a pessoa diz uma data passada ou há quanto tempo, que pode ser qualquer dia antes de hoje; jeito "peso" para anotar o peso; sem medida nem jeito, só marcar); ' +
    'area (uma área nova da vida, só o nome); escala (a escala de trabalho: uma das prontas, o primeiro dia de trabalho e o horário; nome = a escala, ex. "12x36"); ' +
    'rotina (os horários de um tipo de dia: trabalho, folga ou descanso depois do plantão; acordar, dormir e blocos com hora, ex. academia 18:00–19:00; nome = o tipo de dia); ' +
    'comida (dieta: o que a pessoa comeu; nome = o alimento simples, ex. "arroz", "banana", com gramas e refeição; dado de saúde: o app só cria com o aceite de saúde); ' +
    'meta_calorias (dieta: a meta de kcal do dia em kcal; nome "Meta de calorias"); ' +
    'ciclo (menstruação: começou ou terminou, no dia em em_dias, 0 = hoje, -1 = ontem; nome "Menstruação"). ' +
    'widget (um número fixo no alto do Hoje, até 6: contador de dias desde uma data, com desde, ou até uma data que vem, com em_dias, e nome curto como "Juntos" ou "Até a viagem"; ' +
    'o número de um hábito que já existe, com widget.de = o nome dele; a semana, os passos dos últimos 7 dias; o dinheiro guardado de um objetivo de juntar, com widget.de = o nome do plano). ' +
    'Contador de dias sem algo que pode voltar a acontecer (fumar, beber) é hábito de jeito parar; contador só de uma data (desde que casou, até a prova) é widget. Quando a pessoa pede para ver um número no Hoje, é widget. Lembrete de remédio o app não guarda (fora por enquanto): se a pessoa pedir, diga isso e sugira o despertador do celular; nunca crie como tarefa nem hábito. O ciclo é dado de saúde: o app só cria com o aceite de saúde. Datas: em_dias (0 = hoje, 1 = amanhã) ou dia_da_semana (0 = domingo … 6 = sábado), nunca a data. ' +
    'Área: o apelido de uma que já existe (a1, a2…) ou area_nova com o nome curto de uma nova; as coisas do mesmo pedido podem ir juntas para a mesma área nova. ' +
    'Tarefa e hábito com hora e compromisso com aviso viram lembrete no celular, quando a pessoa ligou os avisos. Plano com etapas e prazo é montar_plano, não aqui. Na conversa de um plano, uma tarefa ou um hábito que a pessoa pede para pôr nele vai com no_plano = true (entra na etapa de agora, sem refazer o plano); mudar o plano inteiro continua sendo montar_plano. Cuidar das áreas (a pessoa vê a prévia e toca para fazer): mudar_area troca o nome da área em area pelo nome novo em nome; apagar_area apaga a área em area (nome = o nome dela; o app pergunta antes; os objetivos dela ficam sem área); só na conversa de um plano, mover_objetivo leva o plano para a área em area (ou area_nova) e ligar põe em itens os apelidos das outras áreas que o plano também ajuda (dinheiro ← trabalho ← estudo; nome = os nomes delas; ligar não dá ponto na roda, só mostra). Nunca apague nem mude área sem a pessoa pedir. Campos que não valem para o tipo vão null. Depois, diga numa frase curta o que preparou.',
  tipo: 'gravar',
  tabelas: ['itens', 'planos', 'areas'],
  estrito: false, // tem mais de 16 campos que podem ser null (o limite da API para strict); o executar confere tudo
  esquema: {
    type: 'object',
    additionalProperties: false,
    required: ['coisas'],
    properties: {
      coisas: {
        type: 'array',
        description: 'De 1 a 8 coisas',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['tipo', 'nome', 'em_dias', 'dia_da_semana', 'hora', 'area', 'area_nova', 'itens', 'repete', 'dias', 'medida', 'jeito', 'desde', 'lugar', 'aviso', 'escala', 'rotina', 'comida', 'kcal', 'remedio', 'ciclo', 'widget'],
          properties: {
            tipo: { type: 'string', enum: [...TIPOS_CRIAR] },
            nome: { type: 'string', description: 'Curto, até 80 caracteres, nas palavras da pessoa' },
            em_dias: { type: ['integer', 'null'], description: 'Daqui a quantos dias (0 = hoje); null se não disse' },
            dia_da_semana: { type: ['integer', 'null'], description: '0 = domingo … 6 = sábado, quando ela disse o dia da semana; senão null' },
            hora: { type: ['string', 'null'], description: 'HH:MM, ou null' },
            area: { type: ['string', 'null'], description: 'Apelido da área (a1, a2…) quando a coisa é claramente de uma; em mudar_area e apagar_area, a área que muda; em mover_objetivo, para onde vai; senão null' },
            no_plano: { type: ['boolean', 'null'], description: 'Só na conversa de um plano: true quando a tarefa ou o hábito é para entrar nesse plano; senão null' },
            area_nova: { type: ['string', 'null'], description: 'Nome curto de uma área nova (Corrida, Estudo…) quando a pessoa pediu ou nenhuma serve; senão null' },
            itens: { type: ['array', 'null'], items: { type: 'string' }, description: 'Lista: os itens. Projeto: as etapas, em ordem. Anotação: linhas para marcar. Ligar: os apelidos das áreas (a1, a2…). Até 20, curtos.' },
            repete: {
              type: ['object', 'null'],
              description: 'Tarefa que se repete: dias (a cada N dias), depois (N dias depois de feita), semana (dias da semana, a cada N semanas), mes (dia do mês, -1 = o último) ou ano',
              additionalProperties: false,
              required: ['tipo', 'cada', 'dias', 'dia'],
              properties: {
                tipo: { type: 'string', enum: ['dias', 'depois', 'semana', 'mes', 'ano'] },
                cada: { type: ['integer', 'null'] },
                dias: { type: ['array', 'null'], items: { type: 'integer' } },
                dia: { type: ['integer', 'null'] },
              },
            },
            dias: { type: ['array', 'null'], items: { type: 'integer' }, description: 'Hábito: dias da semana (0 = domingo … 6 = sábado); null = todo dia' },
            medida: {
              type: ['object', 'null'],
              description: 'Hábito que se mede: qualquer unidade (ml, páginas, min, km, h, passos, flexões, clientes, pontos…), alvo por dia e passo (quanto soma cada toque)',
              additionalProperties: false,
              required: ['unidade', 'alvo', 'passo'],
              properties: { unidade: { type: 'string' }, alvo: { type: 'number' }, passo: { type: 'number' } },
            },
            jeito: { anyOf: [{ type: 'string', enum: ['parar', 'peso'] }, { type: 'null' }], description: 'Hábito: parar (dias sem, ou contador de dias desde uma data) ou peso; senão null' },
            desde: { ...ESQUEMA_DESDE, description: `${ESQUEMA_DESDE.description} No widget contador, a data que já passou vai aqui do mesmo jeito.` },
            lugar: { type: ['string', 'null'], description: 'Compromisso: onde, curto' },
            aviso: { type: ['integer', 'null'], description: 'Compromisso: avisar quantos minutos antes (0, 15, 30, 60, 120 ou 1440 = na véspera)' },
            escala: {
              type: ['object', 'null'],
              description: 'Escala: 5x2 (segunda a sexta), 12x36, 24x48, 6x1, 5x1 ou 4x4; primeiro_em_dias = um dia de trabalho (0 = hoje, -1 = ontem); entrada e saida HH:MM',
              additionalProperties: false,
              required: ['pronta', 'primeiro_em_dias', 'entrada', 'saida'],
              properties: {
                pronta: { type: 'string', enum: [...PRONTAS_ESCALA] },
                primeiro_em_dias: { type: 'integer' },
                entrada: { type: 'string' },
                saida: { type: 'string' },
              },
            },
            rotina: {
              type: ['object', 'null'],
              description: 'Rotina: o tipo de dia, acordar e dormir HH:MM (null = fica como está) e os blocos (null = ficam como estão; o trabalho vem da escala)',
              additionalProperties: false,
              required: ['dia', 'acordar', 'dormir', 'blocos'],
              properties: {
                dia: { type: 'string', enum: [...DIAS_ROTINA] },
                acordar: { type: ['string', 'null'] },
                dormir: { type: ['string', 'null'] },
                blocos: {
                  type: ['array', 'null'],
                  items: {
                    type: 'object',
                    additionalProperties: false,
                    required: ['hora', 'fim', 'nome'],
                    properties: { hora: { type: 'string' }, fim: { type: ['string', 'null'] }, nome: { type: 'string' } },
                  },
                },
              },
            },
            comida: {
              type: ['object', 'null'],
              description: 'Comida: gramas (estime pela porção caseira se ela não disse) e a refeição',
              additionalProperties: false,
              required: ['gramas', 'refeicao'],
              properties: { gramas: { type: 'number' }, refeicao: { type: 'string', enum: [...REFEICOES] } },
            },
            kcal: { type: ['integer', 'null'], description: 'Meta de calorias: kcal por dia (1000 a 5000)' },
            remedio: {
              type: ['object', 'null'],
              description: 'Remédio: dose como a pessoa disse ("1 comprimido"), horários HH:MM e por quantos dias (null = uso contínuo); dias da semana vão em dias',
              additionalProperties: false,
              required: ['dose', 'horarios', 'por_dias'],
              properties: { dose: { type: ['string', 'null'] }, horarios: { type: 'array', items: { type: 'string' } }, por_dias: { type: ['integer', 'null'] } },
            },
            ciclo: { anyOf: [{ type: 'string', enum: ['comecou', 'terminou'] }, { type: 'null' }], description: 'Ciclo: comecou ou terminou (o dia vai em em_dias)' },
            widget: {
              anyOf: [
                {
                  type: 'object',
                  additionalProperties: false,
                  required: ['tipo', 'de'],
                  properties: {
                    tipo: { type: 'string', enum: [...TIPOS_WIDGET] },
                    de: { type: ['string', 'null'], description: 'Hábito: o nome do hábito; juntar: o nome do plano; senão null' },
                  },
                },
                { type: 'null' },
              ],
              description: 'Só no tipo widget: qual número mostrar no Hoje',
            },
          },
        },
      },
    },
  },
  async executar(e, ctx) {
    const coisas = (Array.isArray(e.coisas) ? e.coisas : []).slice(0, 8) as Record<string, unknown>[];
    const prontas: string[] = [];
    const faltou: string[] = [];
    for (const c of coisas) {
      const nome = curto(c.nome, 80);
      const tipo = (TIPOS_CRIAR as readonly string[]).includes(c.tipo as string) ? (c.tipo as Criar['tipo']) : 'tarefa';
      if (!nome) continue;
      if (c.tipo === 'remedio') { faltou.push(`${nome}: lembrete de remédio o app não guarda por enquanto; diga isso à pessoa`); continue; }
      const comData = tipo === 'tarefa' || tipo === 'anotacao' || tipo === 'compromisso';
      const dia = tipo === 'ciclo'
        ? (inteiro(c.em_dias, -30, 0) ? somarDias(ctx.hoje, c.em_dias as number) : ctx.hoje)
        : comData ? diaDe(ctx.hoje, c.em_dias, c.dia_da_semana) : null;
      if (tipo === 'compromisso' && !dia) {
        faltou.push(`${nome}: compromisso precisa do dia; pergunte qual`);
        continue;
      }
      const semArea = tipo === 'escala' || tipo === 'rotina' || tipo === 'comida' || tipo === 'meta_calorias' || tipo === 'ciclo' || tipo === 'widget';
      if (semArea) {
        c.area = null;
        c.area_nova = null;
      }
      /* cuidar das áreas: as que mexem numa área que já existe, ou no plano desta conversa */
      if (tipo === 'mudar_area' || tipo === 'apagar_area') {
        const a = ctx.areas.find(x => x.ref === c.area);
        if (!a) {
          faltou.push(`${nome}: diga qual área (o apelido)`);
          continue;
        }
        const novo = tipo === 'mudar_area' ? curto(c.nome, 40) : a.nome;
        if (tipo === 'mudar_area' && novo.toLocaleLowerCase('pt-BR') === a.nome.toLocaleLowerCase('pt-BR')) {
          faltou.push(`${nome}: já é o nome da área`);
          continue;
        }
        ctx.saida.criar.push({ tipo, nome: novo, dia: null, hora: null, area: a.id });
        prontas.push(`${tipo}: ${a.nome}${tipo === 'mudar_area' ? ` vira ${novo}` : ''}`);
        continue;
      }
      if (tipo === 'mover_objetivo' || tipo === 'ligar') {
        if (!ctx.doPlano) {
          faltou.push(`${nome}: só na conversa do objetivo (Mudar com o Nivo, na página dele)`);
          continue;
        }
        if (tipo === 'ligar') {
          const ligadas = ctx.areas.filter(a => (Array.isArray(c.itens) ? c.itens : []).includes(a.ref));
          if (!ligadas.length) {
            faltou.push(`${nome}: diga quais áreas (os apelidos em itens)`);
            continue;
          }
          const nomes = ligadas.map(a => a.nome).join(', ');
          ctx.saida.criar.push({ tipo, nome: nomes, dia: null, hora: null, area: null, itens: ligadas.map(a => a.id) });
          prontas.push(`ligar: o objetivo também ajuda ${nomes}`);
          continue;
        }
        const para = ctx.areas.find(a => a.ref === c.area);
        const nova = para ? '' : curto(c.area_nova, 30);
        if (!para && !nova) {
          faltou.push(`${nome}: diga para qual área`);
          continue;
        }
        const x: Criar = { tipo, nome: para?.nome ?? nova, dia: null, hora: null, area: para?.id ?? null };
        if (!para) x.areaNova = nova;
        ctx.saida.criar.push(x);
        prontas.push(`mover_objetivo: para ${x.nome}`);
        continue;
      }
      const daArea = tipo === 'area' ? null : (ctx.areas.find(a => a.ref === c.area)?.id ?? null);
      const novaNome = tipo === 'area' ? nome : curto(c.area_nova, 30);
      const igual = novaNome ? ctx.areas.find(a => a.nome.toLocaleLowerCase('pt-BR') === novaNome.toLocaleLowerCase('pt-BR')) : undefined;
      if (tipo === 'area' && igual) {
        faltou.push(`${nome}: a área já existe`);
        continue;
      }
      const area = tipo === 'area' || semArea ? null : (daArea ?? igual?.id ?? (novaNome ? null : (ctx.daConversa?.id ?? null)));
      const x: Criar = { tipo, nome, dia, hora: tipo === 'tarefa' || tipo === 'compromisso' || tipo === 'habito' ? horaOk(c.hora) : null, area };
      if (tipo === 'area' || (!area && novaNome)) x.areaNova = novaNome;
      const itens = (Array.isArray(c.itens) ? c.itens : []).map(i => curto(i, 80)).filter(Boolean).slice(0, 20);
      if (itens.length && (tipo === 'lista' || tipo === 'projeto' || tipo === 'anotacao')) x.itens = itens;
      if ((tipo === 'tarefa' || tipo === 'habito') && ctx.doPlano && c.no_plano === true) {
        x.noPlano = true;
        x.area = null; // fica na área do plano
        delete x.areaNova;
      }
      if (tipo === 'tarefa') {
        const r = repeteOk(c.repete);
        if (r) x.repete = r;
      }
      if (tipo === 'habito') {
        const dias = (Array.isArray(c.dias) ? c.dias : []).filter(d => inteiro(d, 0, 6)) as number[];
        x.dias = dias.length ? [...new Set(dias)].sort() : [0, 1, 2, 3, 4, 5, 6];
        const jeito = c.jeito === 'parar' || c.jeito === 'peso' ? c.jeito : null;
        if (jeito) x.jeito = jeito;
        x.medida = jeito ? null : medidaOk(c.medida);
        if (jeito === 'parar' && c.desde && typeof c.desde === 'object' && Object.values(c.desde).some(v => v !== null)) { // tudo null = a partir de hoje
          const desde = desdeQuando(ctx.hoje, c.desde);
          if (!desde) {
            faltou.push(`${nome}: a data de começo precisa ser hoje ou antes; confira o dia`);
            continue;
          }
          x.desde = desde;
        }
      }
      if (tipo === 'escala') {
        const e = (c.escala ?? {}) as Record<string, unknown>;
        const entrada = horaOk(e.entrada), saida = horaOk(e.saida);
        const pronta = (PRONTAS_ESCALA as readonly string[]).includes(e.pronta as string) ? (e.pronta as EscalaCriar['pronta']) : null;
        if (!pronta || !entrada || !saida || !inteiro(e.primeiro_em_dias, -60, 60)) {
          faltou.push(`${nome}: escala precisa de qual é, um dia de trabalho e o horário; pergunte`);
          continue;
        }
        x.escala = { pronta, primeiro: somarDias(ctx.hoje, e.primeiro_em_dias as number), entrada, saida };
      }
      if (tipo === 'rotina') {
        const ro = (c.rotina ?? {}) as Record<string, unknown>;
        const dia = (DIAS_ROTINA as readonly string[]).includes(ro.dia as string) ? (ro.dia as RotinaCriar['dia']) : 'trabalho';
        const blocos = Array.isArray(ro.blocos)
          ? (ro.blocos as Record<string, unknown>[])
              .map(b => ({ hora: horaOk(b.hora), fim: horaOk(b.fim), nome: curto(b.nome, 40) }))
              .filter(b => b.hora && b.nome)
              .slice(0, 12) as RotinaCriar['blocos']
          : null;
        const rotina: RotinaCriar = { dia, acordar: horaOk(ro.acordar), dormir: horaOk(ro.dormir), blocos: blocos?.length ? blocos : null };
        if (!rotina.acordar && !rotina.dormir && !rotina.blocos) {
          faltou.push(`${nome}: rotina sem horário; pergunte`);
          continue;
        }
        x.rotina = rotina;
      }
      if (tipo === 'comida') {
        const co = (c.comida ?? {}) as Record<string, unknown>;
        const g = Number(co.gramas);
        if (!(g > 0 && g < 3000)) {
          faltou.push(`${nome}: diga quantos gramas`);
          continue;
        }
        const refeicao = (REFEICOES as readonly string[]).includes(co.refeicao as string) ? (co.refeicao as Refeicao) : 'extra';
        x.comida = { gramas: Math.round(g), refeicao };
      }
      if (tipo === 'meta_calorias') {
        if (!inteiro(c.kcal, 1000, 5000)) {
          faltou.push(`${nome}: meta de calorias entre 1000 e 5000 kcal`);
          continue;
        }
        x.kcal = c.kcal as number;
      }
      if (tipo === 'remedio') {
        const re = (c.remedio ?? {}) as Record<string, unknown>;
        const horarios = [...new Set((Array.isArray(re.horarios) ? re.horarios : []).map(horaOk).filter(Boolean) as string[])].sort().slice(0, 8);
        if (!horarios.length) {
          faltou.push(`${nome}: remédio precisa dos horários; pergunte`);
          continue;
        }
        const dias = (Array.isArray(c.dias) ? c.dias : []).filter(d => inteiro(d, 0, 6)) as number[];
        if (dias.length && dias.length < 7) x.dias = [...new Set(dias)].sort();
        x.remedio = {
          dose: curto(re.dose, 40) || null,
          horarios,
          ate: inteiro(re.por_dias, 1, 365) ? somarDias(ctx.hoje, (re.por_dias as number) - 1) : null,
        };
      }
      if (tipo === 'ciclo') {
        if (c.ciclo !== 'comecou' && c.ciclo !== 'terminou') {
          faltou.push(`${nome}: diga se começou ou terminou`);
          continue;
        }
        x.ciclo = c.ciclo;
      }
      if (tipo === 'widget') {
        const w = (c.widget ?? {}) as Record<string, unknown>;
        const qual = (TIPOS_WIDGET as readonly string[]).includes(w.tipo as string) ? (w.tipo as (typeof TIPOS_WIDGET)[number]) : null;
        if (!qual) {
          faltou.push(`${nome}: diga qual número mostrar no Hoje`);
          continue;
        }
        const de = curto(w.de, 80) || null;
        if ((qual === 'habito' || qual === 'juntar') && !de) {
          faltou.push(`${nome}: diga de qual ${qual === 'habito' ? 'hábito' : 'objetivo'}`);
          continue;
        }
        if (qual === 'contador') {
          /* a data passada vem em desde (dia e mês ou dias atrás, o código calcula); a que vem, em em_dias (até 10 anos) */
          const passado = c.desde && typeof c.desde === 'object' && Object.values(c.desde).some(v => v !== null) ? desdeQuando(ctx.hoje, c.desde) : null;
          const futuro = inteiro(c.em_dias, 0, 3650) ? somarDias(ctx.hoje, c.em_dias as number) : null;
          if (!passado && !futuro) {
            faltou.push(`${nome}: contador precisa da data; pergunte qual`);
            continue;
          }
          x.dia = passado ?? futuro;
        }
        x.widget = { tipo: qual, de };
      }
      if (tipo === 'compromisso') {
        const lugar = curto(c.lugar, 80);
        if (lugar) x.lugar = lugar;
        if (AVISOS.includes(c.aviso as number)) x.aviso = c.aviso as number;
      }
      ctx.saida.criar.push(x);
      prontas.push(`${tipo}: ${nome}${dia ? ` (${dia})` : ''}${x.areaNova && tipo !== 'area' ? ` na área nova ${x.areaNova}` : ''}`);
    }
    const aviso = faltou.length ? ` Não preparei: ${faltou.join('; ')}.` : '';
    return prontas.length ? `Prévia pronta: ${prontas.join('; ')}. A pessoa vê a prévia logo abaixo da sua resposta e toca em Criar (diga só "toque em Criar").${aviso}` : `Nada preparado.${aviso || ' Veio sem nome.'}`;
  },
};

/* a parte do contexto com o dia (só quando o app mandou) */
export const textoDoDia = (doDia: DoDia[]) =>
  doDia.length
    ? `O dia da pessoa (apelido [tipo]: o quê, estado):\n${doDia
        .map(d => `${d.ref} [${d.tipo}]: ${d.titulo}, ${d.medida ? `${d.medida.valor} de ${d.medida.alvo} ${d.medida.unidade}` : d.feito ? 'feito' : 'a fazer'}`)
        .join('\n')}`
    : '';

export type { Contexto };
