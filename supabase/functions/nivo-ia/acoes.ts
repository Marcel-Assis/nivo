// Criar e marcar por frase (frente 05, com as frentes 02 e 03 na main).
// O Nivo não grava direto nessas tabelas: devolve a ação e o app aplica pela loja dele (a fila, o Desfazer, o aparelho sem internet).
// Marcar ("bebi 500 ml", "fiz a corrida") o app aplica na hora, com Desfazer. Criar ("dentista quinta 14h") vira uma prévia com
// "Criar": nada é criado sem o sim da pessoa. Datas no código: o Nivo diz "daqui a N dias" ou o dia da semana, nunca a data.
// Remédios ficam de fora: dado de saúde não vai para o Nivo (frente 03; aceite da frente 09).
import type { Bloco, Contexto } from './blocos.ts';
import { somarDias } from './datas.ts';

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
  tipo: 'tarefa' | 'anotacao' | 'compra' | 'compromisso' | 'lista' | 'projeto' | 'habito' | 'area';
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
  lugar?: string; // compromisso
  aviso?: number; // compromisso: minutos antes (1440 = na véspera)
};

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

const TIPOS_CRIAR = ['tarefa', 'anotacao', 'compra', 'compromisso', 'lista', 'projeto', 'habito', 'area'] as const;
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
    'crio por frase o que o app guarda: tarefa (com dia, hora e repetição), hábito solto (de qualquer medida, "Parar de…" ou peso), compromisso na agenda (com aviso), lista com itens, projeto com etapas, anotação, item de compras e área nova; você vê e toca em Criar',
  descricao:
    'Prepara para criar o que a pessoa pediu, fora de um plano. Não cria sozinho: o app mostra cada coisa e a pessoa toca em Criar. Tipos: ' +
    'tarefa (algo a fazer; dia, hora e repete se ela disse); anotacao (algo para lembrar; itens viram linhas); compra (item da lista de compras); ' +
    'compromisso (consulta, prova, aniversário: precisa de dia; hora, lugar e aviso opcionais); lista (nome e itens); projeto (nome e etapas em itens, em ordem); ' +
    'habito (algo para repetir: dias da semana, hora, e como acompanhar: medida com qualquer unidade e alvo por dia, ex. 30 flexões, 5 clientes, humor de 1 a 5; ' +
    'jeito "parar" para parar de algo, contando os dias sem; jeito "peso" para anotar o peso; sem medida nem jeito, só marcar); ' +
    'area (uma área nova da vida, só o nome). Datas: em_dias (0 = hoje, 1 = amanhã) ou dia_da_semana (0 = domingo … 6 = sábado), nunca a data. ' +
    'Área: o apelido de uma que já existe (a1, a2…) ou area_nova com o nome curto de uma nova; as coisas do mesmo pedido podem ir juntas para a mesma área nova. ' +
    'Tarefa e hábito com hora e compromisso com aviso viram lembrete no celular, quando a pessoa ligou os avisos. Plano com etapas e prazo é montar_plano, não aqui. Remédio não: diga que se põe pelo + do app. Campos que não valem para o tipo vão null. Depois, diga numa frase curta o que preparou.',
  tipo: 'gravar',
  tabelas: ['itens', 'planos', 'areas'],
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
          required: ['tipo', 'nome', 'em_dias', 'dia_da_semana', 'hora', 'area', 'area_nova', 'itens', 'repete', 'dias', 'medida', 'jeito', 'lugar', 'aviso'],
          properties: {
            tipo: { type: 'string', enum: [...TIPOS_CRIAR] },
            nome: { type: 'string', description: 'Curto, até 80 caracteres, nas palavras da pessoa' },
            em_dias: { type: ['integer', 'null'], description: 'Daqui a quantos dias (0 = hoje); null se não disse' },
            dia_da_semana: { type: ['integer', 'null'], description: '0 = domingo … 6 = sábado, quando ela disse o dia da semana; senão null' },
            hora: { type: ['string', 'null'], description: 'HH:MM, ou null' },
            area: { type: ['string', 'null'], description: 'Apelido da área (a1, a2…) quando a coisa é claramente de uma; senão null' },
            area_nova: { type: ['string', 'null'], description: 'Nome curto de uma área nova (Corrida, Estudo…) quando a pessoa pediu ou nenhuma serve; senão null' },
            itens: { type: ['array', 'null'], items: { type: 'string' }, description: 'Lista: os itens. Projeto: as etapas, em ordem. Anotação: linhas para marcar. Até 20, curtos.' },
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
            jeito: { type: ['string', 'null'], enum: ['parar', 'peso', null], description: 'Hábito: parar (dias sem) ou peso; senão null' },
            lugar: { type: ['string', 'null'], description: 'Compromisso: onde, curto' },
            aviso: { type: ['integer', 'null'], description: 'Compromisso: avisar quantos minutos antes (0, 15, 30, 60, 120 ou 1440 = na véspera)' },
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
      const comData = tipo === 'tarefa' || tipo === 'anotacao' || tipo === 'compromisso';
      const dia = comData ? diaDe(ctx.hoje, c.em_dias, c.dia_da_semana) : null;
      if (tipo === 'compromisso' && !dia) {
        faltou.push(`${nome}: compromisso precisa do dia; pergunte qual`);
        continue;
      }
      const daArea = tipo === 'area' ? null : (ctx.areas.find(a => a.ref === c.area)?.id ?? null);
      const novaNome = tipo === 'area' ? nome : curto(c.area_nova, 30);
      const igual = novaNome ? ctx.areas.find(a => a.nome.toLocaleLowerCase('pt-BR') === novaNome.toLocaleLowerCase('pt-BR')) : undefined;
      if (tipo === 'area' && igual) {
        faltou.push(`${nome}: a área já existe`);
        continue;
      }
      const area = tipo === 'area' ? null : (daArea ?? igual?.id ?? (novaNome ? null : (ctx.daConversa?.id ?? null)));
      const x: Criar = { tipo, nome, dia, hora: tipo === 'tarefa' || tipo === 'compromisso' || tipo === 'habito' ? horaOk(c.hora) : null, area };
      if (tipo === 'area' || (!area && novaNome)) x.areaNova = novaNome;
      const itens = (Array.isArray(c.itens) ? c.itens : []).map(i => curto(i, 80)).filter(Boolean).slice(0, 20);
      if (itens.length && (tipo === 'lista' || tipo === 'projeto' || tipo === 'anotacao')) x.itens = itens;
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
    return prontas.length ? `Prévia pronta: ${prontas.join('; ')}. A pessoa toca em Criar no app.${aviso}` : `Nada preparado.${aviso || ' Veio sem nome.'}`;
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
