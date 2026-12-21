#!/usr/bin/env node
/* Bot de vagas do Nivo: rodado à mão (npm run bot:vagas, ou o botão "Run workflow" em Actions › Bot de vagas no GitHub).
   Busca vagas de tecnologia em fontes que permitem a coleta (as que informam salário primeiro), sugere para cada uma as
   competências do Nivo e grava src/dados/vagas-coletadas.json. O site lê esse arquivo; o push na main publica.
   Fontes: bot/fontes/*.mjs. Sempre apontamos para a vaga original e dizemos de onde veio (visão geral: riscos do bot). */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { competenciasDe, contratoDe, ehTecnologia, modeloDe } from './competencias.mjs';
import * as adzuna from './fontes/adzuna.mjs';
import { cidadesDe, limparDescricao, limparTitulo } from './limpar.mjs';
import * as carreiras from './fontes/carreiras.mjs';
import * as github from './fontes/github.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAIDA = join(RAIZ, 'src/dados/vagas-coletadas.json');
/* A Adzuna fica desligada: a chave grátis é só para avaliar, e uso comercial (o Nivo) pede licença paga depois de 14 dias
   de teste (Marcel, 20/12/2026). Para ligar com licença: ADZUNA_LICENCA=sim no .env, além das chaves. */
const FONTES = env => [env.ADZUNA_LICENCA === 'sim' ? adzuna : null, github, carreiras].filter(Boolean);
const MAXIMO = 400;

if (existsSync(join(RAIZ, '.env'))) process.loadEnvFile(join(RAIZ, '.env'));
const env = process.env;
const log = (...a) => console.log(...a);

const chave = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

async function main() {
  const todas = [];
  const porFonte = {};
  for (const f of FONTES(env)) {
    try {
      const vs = await f.coletar({ env, log });
      porFonte[f.nome] = vs.length;
      todas.push(...vs.map(v => ({ ...v, fonte: v.fonteDetalhe ? `${f.nome}: ${v.fonteDetalhe}` : f.nome })));
      log(`${f.nome}: ${vs.length} vaga(s), ${vs.filter(v => v.salario).length} com salário`);
    } catch (e) {
      log(`${f.nome}: erro, pulada (${e.message})`);
      porFonte[f.nome] = 0;
    }
  }

  const vistas = new Set();
  const vagas = [];
  /* com salário primeiro; dentro de cada grupo, as mais novas */
  const ordem = (a, b) => (b.salario ? 1 : 0) - (a.salario ? 1 : 0) || String(b.publicada).localeCompare(String(a.publicada));
  for (const v of todas.sort(ordem)) {
    const texto = `${v.titulo}\n${v.descricao}`;
    if (!ehTecnologia(v.titulo)) continue; // por enquanto o Nivo é só de tecnologia
    const exige = competenciasDe(texto, v.titulo);
    if (!exige.length) continue;
    const dup = chave(`${v.titulo}${v.empresa}${v.cidade}`);
    if (vistas.has(dup)) continue;
    vistas.add(dup);
    const modelo = modeloDe(`${texto} ${v.cidade} ${v.contratoBruto}`);
    const cidades = cidadesDe(v.cidade);
    vagas.push({
      id: v.idFonte,
      area: 'tecnologia',
      titulo: limparTitulo(v.titulo, v.empresa).slice(0, 120),
      empresa: v.empresa.slice(0, 80),
      cidade: cidades.length ? cidades.join(' · ') : modelo === 'Remoto' ? 'Remoto, Brasil' : 'Brasil',
      cidades, // para o filtro do site
      modelo,
      contrato: contratoDe(`${v.titulo} ${v.contratoBruto}`), // pelo título: a descrição cita estágio e PJ à toa
      salario: v.salario ?? null, // null: a empresa não informou
      descricao: limparDescricao(v.descricao.replace(/<[^>]+>/g, ' '), v.empresa),
      exige, // competências SUGERIDAS pelo Nivo (vaga externa: a empresa não as definiu aqui)
      ...(v.nivelFonte ? { nivelFonte: v.nivelFonte.slice(0, 200) } : {}), // o que a fonte diz do nível (src/dados/senioridade.ts lê)
      fonte: v.fonte,
      url: v.url,
      publicada: v.publicada,
    });
    if (vagas.length >= MAXIMO) break;
  }

  const anterior = existsSync(SAIDA) ? JSON.parse(readFileSync(SAIDA, 'utf8')) : { vagas: [] };
  /* trava contra rodada ruim: se uma fonte falhou e veio menos da metade de antes, mantém o arquivo (npm run bot:vagas -- --forcar) */
  if (anterior.vagas.length >= 20 && vagas.length < anterior.vagas.length / 2 && !process.argv.includes('--forcar')) {
    log(`\nVieram só ${vagas.length} vagas (antes eram ${anterior.vagas.length}). Mantive o arquivo como estava; rode de novo ou use --forcar.`);
    return;
  }
  const novas = vagas.filter(v => !anterior.vagas.some(a => a.id === v.id)).length;
  writeFileSync(SAIDA, JSON.stringify({ coletadoEm: new Date().toISOString(), porFonte, vagas }, null, 2) + '\n');
  log(`\nPronto: ${vagas.length} vaga(s) externas (${vagas.filter(v => v.salario).length} com salário, ${novas} nova(s)), gravadas em src/dados/vagas-coletadas.json.`);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
