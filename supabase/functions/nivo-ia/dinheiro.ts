// Os blocos do dinheiro (frente 04): o Nivo vê o mês (falta pagar, gastos por tipo, contas, dívidas) e anota um gasto por frase.
// Lê e grava a tabela dinheiro com o cliente da pessoa (o RLS vale), no mesmo formato de documento do app (src/blocos/dinheiro/regras.ts).
// As contas aqui são a parte mínima das regras do app (contas do mês, troca de valor, pagos); a conta completa continua no app.
// O gasto anotado pelo Nivo aparece no app na próxima leitura (o Dinheiro relê ao abrir). O Nivo nunca indica banco, empréstimo
// nem investimento: dívida grave, ele diz onde procurar ajuda.
import type { Bloco, Contexto } from './blocos.ts';

type Conta = { id: string; nome: string; tipo: string; valor: number | null; trocas?: { desde: string; valor: number | null }[]; dia: number; inicio: string; repete: 'mes' | 'uma' | { parcelas: number }; fim: string | null; pagos: Record<string, { valor?: number; deixada?: boolean }> };
type Gasto = { id: string; nome: string; valor: number; dia: string; tipo: string };
type Divida = { nome: string; saldo: number; pagamentos: { valor: number }[]; juros: number | null };

const TIPOS = ['moradia', 'contas', 'mercado', 'transporte', 'saude', 'educacao', 'restaurante', 'lazer', 'compras', 'assinaturas', 'outros'];
const reais = (c: number) => `R$ ${(c / 100).toFixed(2).replace('.', ',')}`;
const mesesEntre = (de: string, ate: string) => (Number(ate.slice(0, 4)) - Number(de.slice(0, 4))) * 12 + Number(ate.slice(5, 7)) - Number(de.slice(5, 7));
const vale = (c: Conta, mes: string) =>
  mes >= c.inicio && (!c.fim || mes <= c.fim) && (c.repete === 'uma' ? mes === c.inicio : typeof c.repete === 'object' ? mesesEntre(c.inicio, mes) < c.repete.parcelas : true);
const valorNoMes = (c: Conta, mes: string) => [...(c.trocas ?? [])].filter(t => t.desde > mes).sort((a, b) => a.desde.localeCompare(b.desde))[0]?.valor ?? c.valor;
const id = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

async function ler(ctx: Contexto) {
  const { data, error } = await ctx.db.from('dinheiro').select('tipo, documento').eq('apagado', false);
  if (error) return null;
  const de = <T>(t: string) => (data ?? []).filter(x => x.tipo === t).map(x => x.documento as T);
  return { contas: de<Conta>('conta'), gastos: de<Gasto>('gasto'), dividas: de<Divida>('divida') };
}

export const verDinheiro: Bloco = {
  nome: 'ver_dinheiro',
  resumo: 'vejo o seu mês de dinheiro: quanto falta pagar, as contas, os gastos por tipo e as dívidas',
  descricao:
    'Lê o dinheiro do mês da pessoa: contas (pagas e a pagar, com vencimento), quanto falta pagar, gastos por tipo e dívidas. Use antes de responder qualquer pergunta sobre dinheiro, gastos ou contas. Valores em reais. Não indique banco, empréstimo nem investimento.',
  tipo: 'ver',
  tabelas: ['dinheiro'],
  esquema: { type: 'object', additionalProperties: false, required: [], properties: {} },
  async executar(_e, ctx) {
    const d = await ler(ctx);
    if (!d) return 'Não consegui ler o dinheiro agora.';
    const mes = ctx.hoje.slice(0, 7);
    const contas = d.contas.filter(c => vale(c, mes)).map(c => {
      const p = c.pagos?.[mes];
      const v = p?.valor ?? valorNoMes(c, mes);
      const venc = `${mes}-${String(c.dia).padStart(2, '0')}`;
      return { c, v, paga: p?.valor != null, deixada: !!p?.deixada, venc };
    });
    const falta = contas.filter(x => !x.paga && !x.deixada).reduce((s, x) => s + (x.v ?? 0), 0);
    const gastos = d.gastos.filter(g => g.dia.slice(0, 7) === mes);
    const porTipo: Record<string, number> = {};
    for (const g of gastos) porTipo[g.tipo] = (porTipo[g.tipo] ?? 0) + g.valor;
    const dividas = d.dividas.map(x => ({ nome: x.nome, falta: Math.max(0, x.saldo - x.pagamentos.reduce((s, p) => s + p.valor, 0)), juros: x.juros })).filter(x => x.falta > 0);
    if (!contas.length && !gastos.length && !dividas.length) return 'Nada de dinheiro anotado neste mês. A pessoa pode começar pelo Dinheiro (Você › Dinheiro): o que entra e as contas.';
    return [
      `Mês ${mes}. Falta pagar ${reais(falta)}.`,
      `Contas: ${contas.map(x => `${x.c.nome} (${x.v == null ? 'sem valor' : reais(x.v)}, ${x.paga ? 'paga' : x.deixada ? 'deixada' : `vence ${x.venc}${x.venc < ctx.hoje ? ', atrasada' : ''}`})`).join('; ') || 'nenhuma'}.`,
      `Gastos do mês: ${reais(gastos.reduce((s, g) => s + g.valor, 0))} (${Object.entries(porTipo).map(([k, v]) => `${k} ${reais(v)}`).join(', ') || 'nenhum'}).`,
      dividas.length ? `Dívidas: ${dividas.map(x => `${x.nome} faltam ${reais(x.falta)}${x.juros ? ` a ${x.juros}% ao mês` : ''}`).join('; ')}.` : 'Sem dívidas anotadas.',
    ].join('\n');
  },
};

export const anotarGasto: Bloco = {
  nome: 'anotar_gasto',
  resumo: 'anoto um gasto que você me conta ("gastei 45 no almoço")',
  descricao:
    'Anota um gasto que a pessoa disse que fez (só com valor dito por ela). Tipo: um de ' + TIPOS.join(', ') + '. Dia: daqui a quantos dias, negativo para trás (0 = hoje, -1 = ontem). Depois, diga em uma frase o que anotou; o app mostra no Dinheiro.',
  tipo: 'gravar',
  tabelas: ['dinheiro'],
  esquema: {
    type: 'object',
    additionalProperties: false,
    required: ['nome', 'valor', 'tipo', 'em_dias'],
    properties: {
      nome: { type: 'string', description: 'O que foi, curto. Ex.: "Almoço"' },
      valor: { type: 'number', description: 'Em reais, ex.: 45.9' },
      tipo: { type: 'string', enum: TIPOS },
      em_dias: { type: 'integer', description: '0 = hoje, -1 = ontem (no máximo -60)' },
    },
  },
  async executar(e, ctx) {
    const valor = Math.round(Number(e.valor) * 100);
    const nome = typeof e.nome === 'string' ? e.nome.trim().slice(0, 80) : '';
    if (!nome || !Number.isFinite(valor) || valor <= 0 || valor > 100_000_00) return 'Não anotei: faltou o nome ou um valor válido.';
    const n = Math.max(-60, Math.min(0, Math.round(Number(e.em_dias) || 0)));
    const d = new Date(`${ctx.hoje}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    const dia = d.toISOString().slice(0, 10);
    const agora = Date.now();
    const doc = { id: id(), nome, valor, dia, tipo: TIPOS.includes(String(e.tipo)) ? e.tipo : 'outros', forma: 'pix', cartao: null, area: null, atualizado: agora };
    const { error } = await ctx.db.from('dinheiro').insert({ tipo: 'gasto', id: doc.id, documento: doc, atualizado_em: new Date(agora).toISOString() });
    if (error) return 'Não consegui anotar agora.';
    return `Anotado: ${nome}, ${reais(valor)}, em ${dia}.`;
  },
};
