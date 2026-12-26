// Testes do Ivo sem rede nem banco: deno test -A --node-modules-dir=none supabase/functions/nivo-ia
import { assert, assertEquals, assertStringIncludes } from 'jsr:@std/assert@1';
import { BLOCOS, type Contexto, SEM_BLOCO, blocosAtivos, capacidades, ferramentas, rodar } from './blocos.ts';
import { areaDoPlano } from './areas.ts';
import { chegada, hojeSP, semanasDoPlano } from './datas.ts';
import { contextoDaPessoa, sistemaConversa } from './instrucoes.ts';

const MIGRACOES = new URL('../../migrations/', import.meta.url);

Deno.test('cobertura: toda tabela do Nivo tem um bloco do Ivo ou um motivo escrito', async () => {
  const tabelas = new Set<string>();
  for await (const f of Deno.readDir(MIGRACOES)) {
    const sql = await Deno.readTextFile(new URL(f.name, MIGRACOES));
    for (const m of sql.matchAll(/create table public\.(\w+)/g)) tabelas.add(m[1]);
  }
  assert(tabelas.size > 0);
  const comBloco = new Set(BLOCOS.flatMap(b => b.tabelas));
  const faltam = [...tabelas].filter(t => !comBloco.has(t) && !SEM_BLOCO[t]);
  assertEquals(faltam, [], `tabela sem bloco nem motivo em SEM_BLOCO: ${faltam.join(', ')}`);
});

Deno.test('as instruções saem dos blocos: bloco novo entra sozinho', () => {
  const s = sistemaConversa(blocosAtivos(true));
  for (const b of BLOCOS) assertStringIncludes(s, b.nome);
  assertStringIncludes(capacidades(BLOCOS), 'Isso fica no Homya');
});

Deno.test('sem a tabela da memória, o Ivo não oferece lembrar nem esquecer', () => {
  const nomes = blocosAtivos(false).map(b => b.nome);
  assert(!nomes.includes('lembrar') && !nomes.includes('esquecer'));
  assert(!sistemaConversa(blocosAtivos(false)).includes('O que o Ivo sabe de você (a memória'));
});

Deno.test('ferramentas: esquema estrito, nomes únicos e ordem fixa (o cache depende dela)', () => {
  const f = ferramentas(blocosAtivos(true));
  assertEquals(new Set(f.map(t => t.name)).size, f.length);
  for (const t of f) {
    assert(t.strict);
    assertEquals((t.input_schema as { additionalProperties?: boolean }).additionalProperties, false);
  }
  assertEquals(JSON.stringify(ferramentas(blocosAtivos(true))), JSON.stringify(f));
});

/* banco de mentira: só o que lembrar e esquecer usam */
function ctxFalso() {
  const linhas: { id: string; texto: string }[] = [];
  let n = 0;
  const db = {
    from: () => ({
      insert: (r: { texto: string }) => ({
        select: () => ({ single: () => Promise.resolve((linhas.push({ id: `id${++n}`, texto: r.texto }), { data: { id: `id${n}` }, error: null })) }),
      }),
      update: () => ({ eq: () => Promise.resolve({ error: null }) }),
      delete: () => ({ in: (_c: string, ids: string[]) => Promise.resolve((ids.forEach(i => linhas.splice(linhas.findIndex(l => l.id === i), 1)), { error: null })) }),
    }),
  };
  const ctx = { db, memoria: [], saida: { lembrou: [], esqueceu: [], pedidoPlano: null }, ativos: blocosAtivos(true) } as unknown as Contexto;
  return { ctx, linhas };
}

Deno.test('lembrar guarda, troca e devolve para o app mostrar com Desfazer', async () => {
  const { ctx, linhas } = ctxFalso();
  const bs = blocosAtivos(true);
  await rodar(bs, 'lembrar', { texto: '  Rende   mais de manhã ', assunto: 'preferencia', troca: null }, ctx);
  assertEquals(linhas.length, 1);
  assertEquals(ctx.memoria[0].ref, 'm1');
  assertEquals(ctx.memoria[0].texto, 'Rende mais de manhã');
  await rodar(bs, 'lembrar', { texto: 'Rende mais à noite', assunto: 'preferencia', troca: 'm1' }, ctx);
  assertEquals(linhas.length, 1);
  assertEquals(ctx.saida.lembrou[1].trocou, 'Rende mais de manhã');
  assertStringIncludes(contextoDaPessoa(ctx.memoria, '2026-12-26', 'sábado'), 'm1 [preferencia]: Rende mais à noite');
});

Deno.test('apagar 3 ou mais pede o sim da pessoa antes', async () => {
  const { ctx, linhas } = ctxFalso();
  const bs = blocosAtivos(true);
  for (const t of ['a', 'b', 'c']) await rodar(bs, 'lembrar', { texto: t, assunto: 'outro', troca: null }, ctx);
  const r = await rodar(bs, 'esquecer', { itens: ['m1', 'm2', 'm3'], confirmado: false }, ctx);
  assertStringIncludes(r.texto, 'pergunte antes');
  assertEquals(linhas.length, 3);
  await rodar(bs, 'esquecer', { itens: ['m1', 'm2', 'm3'], confirmado: true }, ctx);
  assertEquals(linhas.length, 0);
  assertEquals(ctx.saida.esqueceu.length, 3);
});

Deno.test('montar_plano passa a vez com o pedido; bloco que não existe vira erro', async () => {
  const { ctx } = ctxFalso();
  await rodar(blocosAtivos(true), 'montar_plano', { pedido: 'Inglês para viagem em 3 meses' }, ctx);
  assertEquals(ctx.saida.pedidoPlano, 'Inglês para viagem em 3 meses');
  assert((await rodar(blocosAtivos(true), 'apagar_tudo', {}, ctx)).erro);
});

Deno.test('datas no código: hoje em São Paulo, semanas pelas etapas e data de chegada', () => {
  assertEquals(hojeSP(new Date('2026-12-27T02:00:00Z')), { dia: '2026-12-26', semana: 'sábado' });
  assertEquals(semanasDoPlano({ semanas: 12, etapas: [{ semanas: 4 }, { semanas: 6 }] }), 10);
  assertEquals(semanasDoPlano({ semanas: 8, etapas: [] }), 8);
  assertEquals(semanasDoPlano({ semanas: 400 }), 104);
  assertEquals(chegada('2026-12-26', 1), '2027-01-01');
  assertEquals(chegada('2026-12-26', 10), '2027-03-05');
});

Deno.test('área do plano: usa a que existe, evita repetir nome e cai na área da conversa', () => {
  const areas = [{ id: 'x1', ref: 'a1', nome: 'Estudo' }, { id: 'x2', ref: 'a2', nome: 'Saúde' }];
  assertEquals(areaDoPlano({ existente: 'a2', nova: null }, areas, null), { id: 'x2', nome: 'Saúde', nova: false });
  assertEquals(areaDoPlano({ existente: null, nova: 'estudo' }, areas, null), { id: 'x1', nome: 'Estudo', nova: false });
  assertEquals(areaDoPlano({ existente: null, nova: '  Carreira ' }, areas, null), { id: null, nome: 'Carreira', nova: true });
  assertEquals(areaDoPlano({ existente: 'a9', nova: null }, areas, areas[0]), { id: 'x1', nome: 'Estudo', nova: false });
  assertEquals(areaDoPlano(undefined, [], null), null);
  assertStringIncludes(contextoDaPessoa(null, '2026-12-26', 'sábado', undefined, areas, areas[1]), 'Esta conversa é da área a2 (Saúde)');
});
