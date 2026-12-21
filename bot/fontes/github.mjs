/* Repositórios da comunidade em que empresas publicam vagas como issues públicas (frontendbr/vagas, backend-br/vagas…).
   Lidos pela API pública do GitHub; o salário é achado no texto (sem ele, entra com salário nulo). O link é a issue original.
   GITHUB_TOKEN no .env é opcional (sem ele, a API permite 60 pedidos por hora, o que basta para rodar à mão). */
import { acharSalario } from '../salario.mjs';

const REPOS = ['frontendbr/vagas', 'backend-br/vagas', 'react-brasil/vagas', 'qa-brasil/vagas'];

export const nome = 'GitHub (comunidades de vagas)';

const cidadeDoTitulo = t => (t.match(/^\s*\[([^\]]+)\]/)?.[1] ?? '').trim();

export async function coletar({ env, log }) {
  const cab = { Accept: 'application/vnd.github+json', 'User-Agent': 'nivo-bot-vagas' };
  if (env.GITHUB_TOKEN) cab.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  const saida = [];
  for (const repo of REPOS) {
    const r = await fetch(`https://api.github.com/repos/${repo}/issues?state=open&per_page=100&sort=created`, { headers: cab });
    if (!r.ok) {
      log(`GitHub: ${repo} respondeu ${r.status}`);
      continue;
    }
    const issues = (await r.json()).filter(i => !i.pull_request);
    const recentes = issues.filter(i => Date.now() - new Date(i.created_at).getTime() < 60 * 24 * 3600 * 1000);
    for (const i of recentes) {
      const corpo = i.body || '';
      const etiquetas = i.labels.map(l => (typeof l === 'string' ? l : l.name)).join(' ');
      const salario = acharSalario(`${i.title}\n${corpo}`);
      const titulo = i.title.replace(/^\s*\[[^\]]+\]\s*/, '').trim();
      const empresa = titulo.match(/\b(?:na|no|at|@)\s+(.+)$/i)?.[1]?.replace(/[[\]]/g, '').trim() || 'Empresa não informada';
      saida.push({
        idFonte: `gh-${repo.replace('/', '-')}-${i.number}`,
        titulo: titulo.replace(/\s+(?:na|no|at|@)\s+.+$/i, '').trim() || titulo,
        empresa,
        cidade: cidadeDoTitulo(i.title) || 'Brasil',
        descricao: corpo.replace(/[#*_`>]/g, '').replace(/\n{2,}/g, '\n').slice(0, 600),
        salario,
        periodo: 'informado',
        url: i.html_url,
        publicada: i.created_at,
        contratoBruto: `${etiquetas} ${i.title}`,
        nivelFonte: etiquetas, // as etiquetas Júnior, Pleno, Sênior, Estágio do repositório completam o título
        fonteDetalhe: repo,
      });
    }
  }
  return saida;
}
