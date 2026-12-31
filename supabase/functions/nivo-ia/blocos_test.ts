// Testes do Nivo sem rede nem banco: deno test -A --node-modules-dir=none supabase/functions/nivo-ia
import { type Criar, diaDe, limparDoDia } from './acoes.ts';
import { assert, assertEquals, assertStringIncludes } from 'jsr:@std/assert@1';
import { BLOCOS, type Contexto, SEM_BLOCO, blocosAtivos, capacidades, ferramentas, rodar } from './blocos.ts';
import { areaDoPlano, limparComo } from './areas.ts';
import { chegada, hojeSP, semanasDoPlano } from './datas.ts';
import { contextoDaPessoa, sistemaConversa } from './instrucoes.ts';

const MIGRACOES = new URL('../../migrations/', import.meta.url);

Deno.test('cobertura: toda tabela do Nivo tem um bloco da IA ou um motivo escrito', async () => {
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

Deno.test('sem a tabela da memória, o Nivo não oferece lembrar nem esquecer', () => {
  const nomes = blocosAtivos(false).map(b => b.nome);
  assert(!nomes.includes('lembrar') && !nomes.includes('esquecer'));
  assert(!sistemaConversa(blocosAtivos(false)).includes('O que o Nivo sabe de você (a memória'));
});

Deno.test('ferramentas: esquema estrito (menos o criar, grande demais), nomes únicos e ordem fixa (o cache depende dela)', () => {
  const f = ferramentas(blocosAtivos(true));
  assertEquals(new Set(f.map(t => t.name)).size, f.length);
  for (const t of f) {
    assertEquals(!!t.strict, t.name !== 'criar');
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
  const ctx = { db, memoria: [], saida: { lembrou: [], esqueceu: [], pedidoPlano: null, marcou: [], criar: [] }, ativos: blocosAtivos(true), doDia: [], areas: [], daConversa: null, hoje: '2026-12-26' } as unknown as Contexto;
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

Deno.test('marcar por frase: só linhas do dia, soma no que se mede e devolve para o app aplicar', async () => {
  const { ctx } = ctxFalso();
  ctx.doDia = limparDoDia([
    { chave: 'h:agua', tipo: 'habito', titulo: 'Beber água', feito: false, medida: { unidade: 'ml', alvo: 2000, valor: 500 } },
    { chave: 't:1', tipo: 'tarefa', titulo: 'Ligar para o banco', feito: false, medida: null },
    { chave: 'r:1', tipo: 'remedio', titulo: 'Remédio', feito: false, medida: null },
  ]);
  assertEquals(ctx.doDia.length, 2, 'remédio não vai para o Nivo');
  const bs = blocosAtivos(true);
  await rodar(bs, 'marcar', { itens: [{ ref: 'd1', somar: 500, desfazer: false }, { ref: 'd2', somar: null, desfazer: false }, { ref: 'd9', somar: null, desfazer: false }], confirmado: true }, ctx);
  assertEquals(ctx.saida.marcou.map(m => [m.chave, m.somar]), [['h:agua', 500], ['t:1', null]]);
  await rodar(bs, 'marcar', { itens: [{ ref: 'd2', somar: null, desfazer: false }], confirmado: false }, ctx);
  assertEquals(ctx.saida.marcou.length, 2, 'o que já está feito não marca de novo');
});

Deno.test('criar por frase: só prévia, com a data calculada no código', async () => {
  const { ctx } = ctxFalso();
  ctx.areas = [{ id: 'A1', ref: 'a1', nome: 'Saúde' }];
  await rodar(blocosAtivos(true), 'criar', {
    coisas: [
      { tipo: 'tarefa', nome: 'Dentista', em_dias: null, dia_da_semana: 4, hora: '14:00', area: 'a1', area_nova: null, itens: null, repete: null, dias: null, medida: null, jeito: null, lugar: null, aviso: null, escala: null, rotina: null, comida: null, kcal: null, remedio: null, ciclo: null },
      { tipo: 'compra', nome: 'Leite', em_dias: 0, dia_da_semana: null, hora: '9h', area: null, area_nova: null, itens: null, repete: null, dias: null, medida: null, jeito: null, lugar: null, aviso: null, escala: null, rotina: null, comida: null, kcal: null, remedio: null, ciclo: null },
      { tipo: 'anotacao', nome: '  ', em_dias: null, dia_da_semana: null, hora: null, area: null, area_nova: null, itens: null, repete: null, dias: null, medida: null, jeito: null, lugar: null, aviso: null, escala: null, rotina: null, comida: null, kcal: null, remedio: null, ciclo: null },
    ],
  }, ctx);
  // 26/12/2026 é sábado: a quinta seguinte é 31/12
  assertEquals(ctx.saida.criar, [
    { tipo: 'tarefa', nome: 'Dentista', dia: '2026-12-31', hora: '14:00', area: 'A1' },
    { tipo: 'compra', nome: 'Leite', dia: null, hora: null, area: null },
  ]);
  assertEquals(diaDe('2026-12-26', null, 6), '2026-12-26');
});

Deno.test('criar por frase: hábito solto de qualquer medida, parar de, compromisso, projeto e área nova', async () => {
  const { ctx } = ctxFalso();
  ctx.areas = [{ id: 'A1', ref: 'a1', nome: 'Saúde' }];
  const vazio = { em_dias: null, dia_da_semana: null, hora: null, area: null, area_nova: null, itens: null, repete: null, dias: null, medida: null, jeito: null, lugar: null, aviso: null, escala: null, rotina: null, comida: null, kcal: null, remedio: null, ciclo: null };
  const r = await rodar(blocosAtivos(true), 'criar', {
    coisas: [
      { ...vazio, tipo: 'habito', nome: 'Flexões', dias: [1, 3, 5, 5, 9], medida: { unidade: 'flexões', alvo: 30, passo: 0 }, area_nova: 'Treino' },
      { ...vazio, tipo: 'habito', nome: 'Parar de fumar', jeito: 'parar', medida: { unidade: 'vezes', alvo: 1, passo: 1 }, area: 'a1' },
      { ...vazio, tipo: 'compromisso', nome: 'Prova', em_dias: 3, hora: '08:00', lugar: 'Escola', aviso: 1440 },
      { ...vazio, tipo: 'compromisso', nome: 'Consulta' },
      { ...vazio, tipo: 'projeto', nome: 'Mudar de casa', itens: ['Ver casas', ' ', 'Fechar'] },
      { ...vazio, tipo: 'tarefa', nome: 'Regar', em_dias: 0, repete: { tipo: 'semana', dias: [6, 2], cada: null, dia: null } },
      { ...vazio, tipo: 'area', nome: 'saúde' },
    ],
  }, ctx);
  assertEquals(ctx.saida.criar, [
    { tipo: 'habito', nome: 'Flexões', dia: null, hora: null, area: null, areaNova: 'Treino', dias: [1, 3, 5], medida: { unidade: 'flexões', alvo: 30, passo: 8 } },
    { tipo: 'habito', nome: 'Parar de fumar', dia: null, hora: null, area: 'A1', dias: [0, 1, 2, 3, 4, 5, 6], jeito: 'parar', medida: null },
    { tipo: 'compromisso', nome: 'Prova', dia: '2026-12-29', hora: '08:00', area: null, lugar: 'Escola', aviso: 1440 },
    { tipo: 'projeto', nome: 'Mudar de casa', dia: null, hora: null, area: null, itens: ['Ver casas', 'Fechar'] },
    { tipo: 'tarefa', nome: 'Regar', dia: '2026-12-26', hora: null, area: null, repete: { tipo: 'semana', dias: [2, 6], cada: 1 } },
  ]);
  assert(r.texto.includes('Consulta: compromisso precisa do dia'));
  assert(r.texto.includes('saúde: a área já existe'));
});

Deno.test('criar por frase: escala, rotina, comida e meta de calorias', async () => {
  const { ctx } = ctxFalso();
  const vazio = { em_dias: null, dia_da_semana: null, hora: null, area: 'a1', area_nova: 'X', itens: null, repete: null, dias: null, medida: null, jeito: null, lugar: null, aviso: null, escala: null, rotina: null, comida: null, kcal: null, remedio: null, ciclo: null };
  const r = await rodar(blocosAtivos(true), 'criar', {
    coisas: [
      { ...vazio, tipo: 'escala', nome: '12x36', escala: { pronta: '12x36', primeiro_em_dias: -1, entrada: '19:00', saida: '07:00' } },
      { ...vazio, tipo: 'escala', nome: 'Sem horário', escala: { pronta: '6x1', primeiro_em_dias: 0, entrada: '7h', saida: '15:00' } },
      { ...vazio, tipo: 'rotina', nome: 'Folga', rotina: { dia: 'folga', acordar: '09:00', dormir: null, blocos: [{ hora: '18:00', fim: '19:00', nome: 'Academia' }, { hora: 'x', fim: null, nome: 'Nada' }] } },
      { ...vazio, tipo: 'comida', nome: 'arroz', comida: { gramas: 150.4, refeicao: 'almoco' } },
      { ...vazio, tipo: 'comida', nome: 'pão', comida: { gramas: 0, refeicao: 'cafe' } },
      { ...vazio, tipo: 'meta_calorias', nome: 'Meta de calorias', kcal: 1800 },
    ],
  }, ctx);
  assertEquals(ctx.saida.criar, [
    { tipo: 'escala', nome: '12x36', dia: null, hora: null, area: null, escala: { pronta: '12x36', primeiro: '2026-12-25', entrada: '19:00', saida: '07:00' } },
    { tipo: 'rotina', nome: 'Folga', dia: null, hora: null, area: null, rotina: { dia: 'folga', acordar: '09:00', dormir: null, blocos: [{ hora: '18:00', fim: '19:00', nome: 'Academia' }] } },
    { tipo: 'comida', nome: 'arroz', dia: null, hora: null, area: null, comida: { gramas: 150, refeicao: 'almoco' } },
    { tipo: 'meta_calorias', nome: 'Meta de calorias', dia: null, hora: null, area: null, kcal: 1800 },
  ]);
  assertEquals(r.texto.includes('Sem horário'), true);
  assertEquals(r.texto.includes('pão'), true);
});

Deno.test('criar por frase: remédio e ciclo', async () => {
  const { ctx } = ctxFalso();
  const vazio = { em_dias: null, dia_da_semana: null, hora: null, area: null, area_nova: null, itens: null, repete: null, dias: null, medida: null, jeito: null, lugar: null, aviso: null, escala: null, rotina: null, comida: null, kcal: null, remedio: null, ciclo: null };
  const r = await rodar(blocosAtivos(true), 'criar', {
    coisas: [
      { ...vazio, tipo: 'remedio', nome: 'Amoxicilina', remedio: { dose: '1 cápsula', horarios: ['20:00', '08:00', '8h'], por_dias: 7 } },
      { ...vazio, tipo: 'remedio', nome: 'Sem hora', remedio: { dose: null, horarios: [], por_dias: null } },
      { ...vazio, tipo: 'ciclo', nome: 'Menstruação', em_dias: -1, ciclo: 'comecou', area: 'a1' },
    ],
  }, ctx);
  assertEquals(ctx.saida.criar, [
    { tipo: 'remedio', nome: 'Amoxicilina', dia: null, hora: null, area: null, remedio: { dose: '1 cápsula', horarios: ['08:00', '20:00'], ate: '2027-01-01' } },
    { tipo: 'ciclo', nome: 'Menstruação', dia: '2026-12-25', hora: null, area: null, ciclo: 'comecou' },
  ]);
  assert(r.texto.includes('Sem hora'));
});

Deno.test('criar por frase: widget no Hoje (contador desde e até uma data, hábito, semana)', async () => {
  const { ctx } = ctxFalso();
  const vazio = { em_dias: null, dia_da_semana: null, hora: null, area: null, area_nova: null, itens: null, repete: null, dias: null, medida: null, jeito: null, desde: null, lugar: null, aviso: null, escala: null, rotina: null, comida: null, kcal: null, remedio: null, ciclo: null, widget: null };
  const r = await rodar(blocosAtivos(true), 'criar', {
    coisas: [
      { ...vazio, tipo: 'widget', nome: 'Juntos', desde: { dia: 10, mes: 3, ano: 2023, dias_atras: null }, widget: { tipo: 'contador', de: null }, area: 'a1' },
      { ...vazio, tipo: 'widget', nome: 'Até a viagem', em_dias: 30, widget: { tipo: 'contador', de: null } },
      { ...vazio, tipo: 'widget', nome: 'Água', widget: { tipo: 'habito', de: 'Beber água' } },
      { ...vazio, tipo: 'widget', nome: 'Sua semana', widget: { tipo: 'semana', de: null } },
      { ...vazio, tipo: 'widget', nome: 'Sem data', widget: { tipo: 'contador', de: null } },
      { ...vazio, tipo: 'widget', nome: 'Sem hábito', widget: { tipo: 'habito', de: null } },
    ],
  }, ctx);
  assertEquals(ctx.saida.criar, [
    { tipo: 'widget', nome: 'Juntos', dia: '2023-03-10', hora: null, area: null, widget: { tipo: 'contador', de: null } },
    { tipo: 'widget', nome: 'Até a viagem', dia: '2027-01-25', hora: null, area: null, widget: { tipo: 'contador', de: null } },
    { tipo: 'widget', nome: 'Água', dia: null, hora: null, area: null, widget: { tipo: 'habito', de: 'Beber água' } },
    { tipo: 'widget', nome: 'Sua semana', dia: null, hora: null, area: null, widget: { tipo: 'semana', de: null } },
  ]);
  assert(r.texto.includes('Sem data') && r.texto.includes('Sem hábito'));
});

Deno.test('lembrar: sem o aceite de saúde, não guarda o que é de saúde', async () => {
  const { ctx, linhas } = ctxFalso();
  ctx.saude = false;
  const r = await rodar(blocosAtivos(true), 'lembrar', { texto: 'Tem asma', assunto: 'cuidado', troca: null }, ctx);
  assertEquals(linhas.length, 0);
  assert(r.texto.includes('aceite'));
  await rodar(blocosAtivos(true), 'lembrar', { texto: 'Rende de manhã', assunto: 'preferencia', troca: null }, ctx);
  assertEquals(linhas.length, 1);
});

/* a API recusa enum junto com tipo em lista (['string', 'null']): use anyOf. Isso derrubou todas as conversas (27/12/2026). */
Deno.test('esquemas: nenhum enum junto com tipo em lista', async () => {
  const ruins: string[] = [];
  const andar = (n: unknown, onde: string) => {
    if (!n || typeof n !== 'object') return;
    const o = n as Record<string, unknown>;
    if (Array.isArray(o.type) && 'enum' in o) ruins.push(onde);
    for (const [k, v] of Object.entries(o)) andar(v, `${onde}.${k}`);
  };
  for (const b of BLOCOS) andar(b.esquema, b.nome);
  const index = await Deno.readTextFile(new URL('./index.ts', import.meta.url));
  if (/type: \[[^\]]*\], enum:/.test(index)) ruins.push('index.ts');
  if (ruins.length) throw new Error(`enum com tipo em lista: ${ruins.join(', ')}`);
});

/* a API aceita no máximo 16 campos com tipo em lista ou anyOf somando as ferramentas strict de um pedido (27/12/2026) */
const unioes = (n: unknown): number => {
  if (!n || typeof n !== 'object') return 0;
  const o = n as Record<string, unknown>;
  const aqui = Array.isArray(o.type) || Array.isArray(o.anyOf) ? 1 : 0;
  return aqui + Object.values(o).reduce((t: number, v) => t + unioes(v), 0);
};
Deno.test('esquemas: no máximo 16 campos com união nas ferramentas strict', async () => {
  const strict = ferramentas(BLOCOS).filter(f => f.strict);
  const conversa = strict.reduce((t, f) => t + unioes(f.input_schema), 0);
  assert(conversa <= 16, `conversa: ${conversa} campos com união`);
  const index = await Deno.readTextFile(new URL('./index.ts', import.meta.url));
  const plano = index.slice(index.indexOf('const proporPlano'), index.indexOf('/* \"O que o Nivo sabe'));
  const n = (plano.match(/type: \[|anyOf: \[/g) ?? []).length;
  assert(n <= 16, `propor_plano: ${n} campos com união`);
});

Deno.test('roda: o número e a nota de cada área vão no contexto', () => {
  const areas = [{ id: 'x', ref: 'a1', nome: 'Lazer', roda: 3, nota: 3 }, { id: 'y', ref: 'a2', nome: 'Saúde', roda: 7 }];
  const t = contextoDaPessoa(null, '2026-12-30', 'quarta', undefined, areas);
  assertStringIncludes(t, 'a1: Lazer (na roda: 3; nota dela: 3)');
  assertStringIncludes(t, 'a2: Saúde (na roda: 7; ainda sem nota)');
});

Deno.test('criar no plano: só na conversa de um plano a tarefa vai com noPlano', async () => {
  const ctx = { db: {}, memoria: [], saida: { lembrou: [], esqueceu: [], pedidoPlano: null, marcou: [], criar: [], opcoes: [] }, ativos: blocosAtivos(true), doDia: [], areas: [], daConversa: null, hoje: '2026-12-30' } as unknown as Contexto;
  const b = BLOCOS.find(x => x.nome === 'criar')!;
  const coisa = { tipo: 'tarefa', nome: 'Comprar tênis', em_dias: 2, no_plano: true, area_nova: 'Corrida' };
  const fora = { ...ctx, saida: { ...ctx.saida, criar: [] as Criar[] }, doPlano: false };
  await b.executar!({ coisas: [coisa] }, fora);
  assertEquals(fora.saida.criar[0].noPlano, undefined);
  const dentro = { ...ctx, saida: { ...ctx.saida, criar: [] as Criar[] }, doPlano: true };
  await b.executar!({ coisas: [coisa] }, dentro);
  assertEquals(dentro.saida.criar[0].noPlano, true);
  assertEquals(dentro.saida.criar[0].areaNova, undefined);
});

Deno.test('memória por área: na conversa de uma área, o fato de outra área fica de fora', () => {
  const areas = [{ id: 'x', ref: 'a1', nome: 'Saúde' }, { id: 'y', ref: 'a2', nome: 'Estudo' }];
  const mem = [
    { id: '1', ref: 'm1', texto: 'Trabalha das 9 às 18', assunto: 'rotina' as const, area: null },
    { id: '2', ref: 'm2', texto: 'Corre melhor de manhã', assunto: 'preferencia' as const, area: 'x' },
    { id: '3', ref: 'm3', texto: 'Trava em matemática', assunto: 'nao_funcionou' as const, area: 'y' },
  ];
  const t = contextoDaPessoa(mem, '2026-12-30', 'quarta', undefined, areas, areas[0]);
  assertStringIncludes(t, 'm1 [rotina]: Trabalha');
  assertStringIncludes(t, 'm2 [preferencia, só de a1 Saúde]: Corre');
  assert(!t.includes('matemática'));
  assertStringIncludes(contextoDaPessoa(mem, '2026-12-30', 'quarta', undefined, areas), 'matemática');
});

Deno.test('cuidar das áreas: mudar e apagar pedem uma área que existe; mover e ligar só na conversa do plano', async () => {
  const areas = [{ id: 'x', ref: 'a1', nome: 'Saúde' }, { id: 'y', ref: 'a2', nome: 'Estudo' }, { id: 'z', ref: 'a3', nome: 'Dinheiro' }];
  const novo = (doPlano: boolean) => ({ db: {}, memoria: [], saida: { lembrou: [], esqueceu: [], pedidoPlano: null, marcou: [], criar: [] as Criar[], opcoes: [] }, ativos: blocosAtivos(true), doDia: [], areas, daConversa: null, hoje: '2026-12-30', doPlano }) as unknown as Contexto;
  const b = BLOCOS.find(x => x.nome === 'criar')!;
  const c1 = novo(false);
  await b.executar!({ coisas: [
    { tipo: 'mudar_area', nome: 'Corpo', area: 'a1' },
    { tipo: 'mudar_area', nome: 'Saúde', area: 'a1' },
    { tipo: 'apagar_area', nome: 'Estudo', area: 'a2' },
    { tipo: 'apagar_area', nome: 'Viagem', area: 'a9' },
    { tipo: 'ligar', nome: 'Dinheiro', itens: ['a3'] },
  ] }, c1);
  assertEquals(c1.saida.criar.map(c => [c.tipo, c.nome, c.area]), [['mudar_area', 'Corpo', 'x'], ['apagar_area', 'Estudo', 'y']]);
  const c2 = novo(true);
  await b.executar!({ coisas: [{ tipo: 'ligar', nome: 'x', itens: ['a3', 'a7'] }, { tipo: 'mover_objetivo', nome: 'x', area: null, area_nova: 'Carreira' }] }, c2);
  assertEquals(c2.saida.criar[0].itens, ['z']);
  assertEquals(c2.saida.criar[0].nome, 'Dinheiro');
  assertEquals(c2.saida.criar[1].areaNova, 'Carreira');
});

Deno.test('como está a área: as respostas vão no contexto; saúde só com o aceite; na conversa de uma área, só as dela', () => {
  const como = { dia: '2026-12-30', gerais: ['Tenho uma reserva para imprevistos: Nada'], saude: ['Nenhuma dor ou doença atrapalha o meu dia: Pouco'] };
  assertEquals(limparComo(como, false), { dia: '2026-12-30', gerais: ['Tenho uma reserva para imprevistos: Nada'] });
  assertEquals(limparComo(como, true)?.saude?.length, 1);
  assertEquals(limparComo({ dia: 'ontem', gerais: ['x'] }, true), undefined);
  assertEquals(limparComo({ dia: '2026-12-30', gerais: [], saude: ['x'] }, false), undefined);
  const areas = [
    { id: 'x', ref: 'a1', nome: 'Dinheiro', roda: 2, nota: 2, como: limparComo(como, false) },
    { id: 'y', ref: 'a2', nome: 'Saúde', roda: 4, nota: 4, como: limparComo({ ...como, dia: '2026-10-01' }, true) },
  ];
  const t = contextoDaPessoa(null, '2026-12-30', 'quarta', undefined, areas);
  assertStringIncludes(t, 'a1 Dinheiro, em 30/12: Tenho uma reserva para imprevistos: Nada');
  assertStringIncludes(t, 'a2 Saúde, em 01/10 (faz tempo)');
  assertStringIncludes(t, 'dado sensível');
  const daArea = contextoDaPessoa(null, '2026-12-30', 'quarta', undefined, areas, areas[0]);
  assertStringIncludes(daArea, 'reserva para imprevistos: Nada');
  assert(!daArea.includes('dado sensível'));
  assert(!contextoDaPessoa(null, '2026-12-30', 'quarta', undefined, [{ id: 'z', ref: 'a1', nome: 'Lazer' }]).includes('Como ela disse'));
});
