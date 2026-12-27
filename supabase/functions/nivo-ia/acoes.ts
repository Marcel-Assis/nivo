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
export type Criar = { tipo: 'tarefa' | 'anotacao' | 'compra'; nome: string; dia: string | null; hora: string | null; area: string | null };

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

export const criar: Bloco = {
  nome: 'criar',
  resumo: 'anoto por frase uma tarefa (com dia e hora), uma anotação ou um item da lista de compras; você vê e toca em Criar',
  descricao:
    'Prepara para criar o que a pessoa pediu numa frase: tarefa (algo a fazer, com dia e hora se ela disse), anotação (uma ideia, algo para lembrar) ou compra (item da lista de compras). Não cria sozinho: o app mostra a prévia e a pessoa toca em Criar. Datas: em_dias (0 = hoje, 1 = amanhã) ou dia_da_semana (0 = domingo … 6 = sábado), nunca a data. Hábito novo entra num plano (montar_plano), não aqui. Remédio não: diga que se põe pelo + do app. Depois, diga numa frase curta o que preparou.',
  tipo: 'gravar',
  tabelas: ['itens'],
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
          required: ['tipo', 'nome', 'em_dias', 'dia_da_semana', 'hora', 'area'],
          properties: {
            tipo: { type: 'string', enum: ['tarefa', 'anotacao', 'compra'] },
            nome: { type: 'string', description: 'Curto, até 80 caracteres, nas palavras da pessoa' },
            em_dias: { type: ['integer', 'null'], description: 'Daqui a quantos dias (0 = hoje); null se não disse' },
            dia_da_semana: { type: ['integer', 'null'], description: '0 = domingo … 6 = sábado, quando ela disse o dia da semana; senão null' },
            hora: { type: ['string', 'null'], description: 'HH:MM, ou null' },
            area: { type: ['string', 'null'], description: 'Apelido da área (a1, a2…) quando a coisa é claramente de uma; senão null' },
          },
        },
      },
    },
  },
  async executar(e, ctx) {
    const coisas = (Array.isArray(e.coisas) ? e.coisas : []).slice(0, 8) as Record<string, unknown>[];
    const prontas: string[] = [];
    for (const c of coisas) {
      const nome = curto(c.nome, 80);
      const tipo = c.tipo === 'anotacao' || c.tipo === 'compra' ? c.tipo : 'tarefa';
      if (!nome) continue;
      const dia = tipo === 'compra' ? null : diaDe(ctx.hoje, c.em_dias, c.dia_da_semana);
      const area = ctx.areas.find(a => a.ref === c.area)?.id ?? ctx.daConversa?.id ?? null;
      ctx.saida.criar.push({ tipo, nome, dia, hora: tipo === 'tarefa' ? horaOk(c.hora) : null, area });
      prontas.push(`${tipo}: ${nome}${dia ? ` (${dia})` : ''}`);
    }
    return prontas.length ? `Prévia pronta: ${prontas.join('; ')}. A pessoa toca em Criar no app.` : 'Nada preparado: veio sem nome.';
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
