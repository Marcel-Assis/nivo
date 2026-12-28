// Roda todos os testes do Nivo de uma vez: `npm test` (o CI "Testes" e o "Build das lojas" usam este mesmo comando).
// Acha os *.test.js e *.test.mjs em testes/ e src/ (teste novo entra sozinho) e liga o gancho que deixa o Node ler os .ts do app.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

function achar(pasta, lista = []) {
  for (const nome of readdirSync(pasta)) {
    if (nome === 'node_modules' || nome.startsWith('.')) continue;
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) achar(caminho, lista);
    else if (/\.test\.m?js$/.test(nome)) lista.push(caminho);
  }
  return lista;
}

const arquivos = [...achar('testes'), ...achar('src')].sort();
const r = spawnSync(
  process.execPath,
  ['--no-warnings', '--import', './testes/frente-02/ts.mjs', '--test', ...process.argv.slice(2), ...arquivos],
  { stdio: 'inherit' },
);
process.exit(r.status ?? 1);
