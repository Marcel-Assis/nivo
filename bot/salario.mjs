/* Acha o salário mensal em reais num texto livre (título e corpo de uma vaga).
   Aceita "R$ 5.000", "R$ 5.000,00 a R$ 7.000", "5k - 8k", "R$ 4.500/mês", "entre 3 e 4 mil".
   Só valores mensais plausíveis (de SALARIO_MIN a SALARIO_MAX); valor anual, por hora ou em dólar fica de fora. */
export const SALARIO_MIN = 1000;
export const SALARIO_MAX = 60000;

const numero = (txt, mil) => {
  let t = txt.trim().toLowerCase();
  const k = /k$/.test(t) || mil;
  t = t.replace(/k$/, '');
  // 5.000,00 → 5000 ; 5,5 (com k) → 5.5
  if (/,\d{1,2}$/.test(t) && !k) t = t.replace(/,\d{1,2}$/, '');
  t = k ? t.replace(/\./g, '').replace(',', '.') : t.replace(/[.,]/g, '');
  const n = Number(t);
  return Number.isFinite(n) ? (k ? n * 1000 : n) : NaN;
};

const plausivel = n => n >= SALARIO_MIN && n <= SALARIO_MAX;

export function acharSalario(texto = '') {
  const t = texto.replace(/\u00a0/g, ' ');
  if (/(us\$|usd|u\$|€|eur\b|por hora|\/h\b|\/hora|anual|por ano|\/ano)/i.test(t) && !/r\$/i.test(t)) return null;

  const N = String.raw`(\d{1,3}(?:[.,]\d{3})*(?:,\d{1,2})?k?|\d+(?:[.,]\d+)?k)`;
  // faixa: "R$ 5.000 a R$ 7.000", "5k - 8k", "entre 3 e 4 mil"
  const faixa = new RegExp(String.raw`(?:r\$\s*)?${N}\s*(?:mil\s*)?(?:a|até|-|–|e|~)\s*(?:r\$\s*)?${N}\s*(mil)?`, 'i');
  // um valor só, com R$ ou k na frente
  const um = new RegExp(String.raw`r\$\s*${N}\s*(mil)?|${String.raw`(\d+(?:[.,]\d+)?k)`}`, 'i');

  /* primeiro as linhas que falam de salário; depois as outras com R$ ou k (um "VR de R$ 1.200" solto não passa na frente) */
  const ls = t.split(/\n/);
  const fortes = ls.filter(l => /sal[aá]rio|remunera|faixa|bolsa|pretens/i.test(l));
  const fracas = ls.filter(l => !fortes.includes(l) && /r\$|\dk\b/i.test(l) && !/vale|vr\b|va\b|aux[ií]lio (?!est)|refei|alimenta|gympass|plano/i.test(l));
  const linhas = [...fortes, ...fracas];
  for (const l of linhas.length ? linhas : [t]) {
    const f = l.match(faixa);
    if (f && (/r\$|k\b|mil/i.test(f[0]))) {
      const mil = !!f[3];
      const a = numero(f[1], mil), b = numero(f[2], mil);
      if (plausivel(a) && plausivel(b) && b >= a) return [a, b];
    }
    const u = l.match(um);
    if (u) {
      const v = numero(u[1] ?? u[3], !!u[2]);
      if (plausivel(v)) return [v, v];
    }
  }
  return null;
}
