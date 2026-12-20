/* Adzuna (developer.adzuna.com): API oficial (DESLIGADA por padrão: uso comercial pede licença paga; veja bot/coletar.mjs), com vagas do Brasil e salário em campos próprios.
   Precisa de ADZUNA_APP_ID, ADZUNA_APP_KEY e ADZUNA_LICENCA=sim.
   Só entra salário informado pela empresa: salary_is_predicted = 1 é estimativa da Adzuna e fica de fora.
   O link é sempre o redirect_url da Adzuna (a vaga original), como os termos pedem. */
const BUSCAS = ['desenvolvedor', 'programador', 'analista de dados', 'suporte técnico', 'estágio ti', 'front-end', 'back-end'];

export const nome = 'Adzuna';

export async function coletar({ env, log }) {
  const id = env.ADZUNA_APP_ID, chave = env.ADZUNA_APP_KEY;
  if (!id || !chave) {
    log('Adzuna: pulada (faltam ADZUNA_APP_ID e ADZUNA_APP_KEY no .env)');
    return [];
  }
  const vistas = new Map();
  for (const what of BUSCAS) {
    for (let pagina = 1; pagina <= 2; pagina++) {
      const q = new URLSearchParams({ app_id: id, app_key: chave, what, results_per_page: '50', max_days_old: '30', sort_by: 'date', 'content-type': 'application/json' });
      const r = await fetch(`https://api.adzuna.com/v1/api/jobs/br/search/${pagina}?${q}`);
      if (!r.ok) {
        log(`Adzuna: "${what}" página ${pagina} respondeu ${r.status}`);
        break;
      }
      const { results = [] } = await r.json();
      for (const j of results) {
        if (vistas.has(j.id)) continue;
        if (Number(j.salary_is_predicted) === 1 || !j.salary_min) continue;
        vistas.set(j.id, {
          idFonte: `adzuna-${j.id}`,
          titulo: j.title,
          empresa: j.company?.display_name || 'Empresa não informada',
          cidade: j.location?.display_name || 'Brasil',
          descricao: j.description || '',
          salario: [Math.round(j.salary_min), Math.round(j.salary_max || j.salary_min)],
          periodo: 'informado',
          url: j.redirect_url,
          publicada: j.created,
          contratoBruto: `${j.contract_type || ''} ${j.contract_time || ''}`,
        });
      }
      if (results.length < 50) break;
      await new Promise(ok => setTimeout(ok, 1200)); // devagar com a API
    }
  }
  return [...vistas.values()];
}
