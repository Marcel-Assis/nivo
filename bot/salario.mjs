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

  /* Só linhas que falam de salário (ou a linha logo abaixo de um título "Salário"). Linhas de benefício, orçamento, meta ou
     valor de negócio ficam de fora: "orçamento anual de R$ 10.000", "tickets a partir de R$ 40 mil", "VR R$ 1.100" não são salário. */
  const CHAVE = /sal[aá]rio|remunera[çc][aã]o|\bfaixa\b|bolsa[- ]aux[ií]lio|bolsa de|pretens[aã]o|\bsalary\b/i;
  const FORA = /or[çc]amento|budget|ticket|a partir de|anual|annual|por ano|\/ano|vale|va\/vr|\bvr\b|\bva\b|refei|alimenta|comiss|b[ôo]nus|previd[êe]ncia|reembolso|limite|faturamento|cr[ée]dito|patrim[ôo]nio|carteira|plr|participa[çc][aã]o nos lucros|\d+\s*%/i;
  const ls = t.split(/\n/).map(l => l.trim());
  const linhas = [];
  ls.forEach((l, i) => {
    const anterior = ls.slice(0, i).reverse().find(x => x) ?? '';
    const sobTitulo = anterior.length <= 40 && CHAVE.test(anterior);
    if ((CHAVE.test(l) || sobTitulo) && !FORA.test(l)) linhas.push(l);
  });
  for (const l of linhas) {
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
