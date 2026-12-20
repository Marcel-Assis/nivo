/* Páginas de carreira de empresas que usam Greenhouse ou Lever. As duas plataformas têm uma API pública e gratuita feita
   justamente para outras páginas mostrarem as vagas (Greenhouse Job Board API e Lever Postings API), sem chave.
   Entram as vagas no Brasil (ou remotas para o Brasil). O salário vem do campo salaryRange da Lever, quando a empresa preenche,
   ou do que está escrito na descrição; sem ele, a vaga entra com salário nulo e o site avisa "Salário não informado pela empresa"
   (Marcel, 20/12/2026). A lista de empresas está em bot/empresas.json. */
import { readFileSync } from 'node:fs';
import { acharSalario } from '../salario.mjs';

const EMPRESAS = JSON.parse(readFileSync(new URL('../empresas.json', import.meta.url), 'utf8'));

export const nome = 'Páginas de carreira';

const BRASIL = /brasil|brazil|são paulo|sao paulo|rio de janeiro|belo horizonte|curitiba|porto alegre|florian[oó]polis|recife|campinas|bras[ií]lia|salvador|fortaleza|goi[aâ]nia|\bsp\b|\brj\b|\bmg\b|latam|latin america|am[eé]rica latina/i;

const semHtml = h =>
  h
    .replace(/&amp;/g, '&') // o Greenhouse manda o HTML escapado: primeiro desfaz o &amp;, depois o resto
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#\d+;/g, ' ')
    .replace(/<(br|\/p|\/li|\/h\d)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/[ \t]+/g, ' ');

async function greenhouse(token, empresa, log) {
  const r = await fetch(`https://boards-api.greenhouse.io/v1/boards/${token}/jobs?content=true`);
  if (!r.ok) return log(`  Greenhouse ${token}: ${r.status}`), [];
  const { jobs = [] } = await r.json();
  return jobs
    .filter(j => BRASIL.test(`${j.location?.name ?? ''} ${(j.offices ?? []).map(o => o.name).join(' ')}`))
    .map(j => {
      const texto = semHtml(j.content ?? '');
      return {
        idFonte: `gr-${token}-${j.id}`,
        titulo: j.title,
        empresa,
        cidade: j.location?.name || 'Brasil',
        descricao: texto,
        salario: acharSalario(texto),
        url: j.absolute_url,
        publicada: j.updated_at,
        contratoBruto: `${j.title} ${j.location?.name ?? ''}`,
        fonteDetalhe: `${empresa} (Greenhouse)`,
      };
    });
}

async function lever(site, empresa, log) {
  const r = await fetch(`https://api.lever.co/v0/postings/${site}?mode=json`);
  if (!r.ok) return log(`  Lever ${site}: ${r.status}`), [];
  const vagas = await r.json();
  return vagas
    .filter(j => BRASIL.test(`${j.categories?.location ?? ''} ${(j.categories?.allLocations ?? []).join(' ')} ${j.country ?? ''}`) || j.country === 'BR')
    .map(j => {
      const texto = [j.descriptionPlain, ...(j.lists ?? []).map(l => `${l.text}\n${semHtml(l.content ?? '')}`), j.additionalPlain].filter(Boolean).join('\n');
      const s = j.salaryRange;
      const doCampo = s && s.currency === 'BRL' && /month|mensal/i.test(s.interval ?? '') && s.min ? [Math.round(s.min), Math.round(s.max || s.min)] : null;
      return {
        idFonte: `lv-${site}-${j.id}`,
        titulo: j.text,
        empresa,
        cidade: j.categories?.location || 'Brasil',
        descricao: texto,
        salario: doCampo ?? acharSalario(texto),
        url: j.hostedUrl,
        publicada: j.createdAt ? new Date(j.createdAt).toISOString() : undefined,
        contratoBruto: `${j.categories?.commitment ?? ''} ${j.workplaceType ?? ''}`,
        fonteDetalhe: `${empresa} (Lever)`,
      };
    });
}

export async function coletar({ log }) {
  const todas = [];
  for (const e of EMPRESAS) {
    try {
      const vs = e.plataforma === 'lever' ? await lever(e.id, e.nome, log) : await greenhouse(e.id, e.nome, log);
      log(`  ${e.nome}: ${vs.length} vaga(s) no Brasil, ${vs.filter(v => v.salario).length} com salário`);
      todas.push(...vs);
    } catch (err) {
      log(`  ${e.nome}: erro (${err.message})`);
    }
    await new Promise(ok => setTimeout(ok, 300));
  }
  return todas;
}
