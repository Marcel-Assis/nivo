/* Deixa a vaga externa legível: título sem código e sem caixa alta, cidade padronizada e descrição sem a apresentação
   padrão da empresa (que abre quase todas e não diz nada da vaga). */

const SIGLAS = new Set(['SRE', 'QA', 'UX', 'UI', 'TI', 'IT', 'SAP', 'BTP', 'ABAP', 'AI', 'IA', 'BI', 'CRM', 'AWS', 'GCP', 'SQL', 'API', 'iOS', 'PJ', 'CLT', 'ML', 'DBA', 'ERP', 'PME', 'B2B', 'B2C', 'II', 'III', 'IV', 'I', 'N1', 'N2', 'N3', 'SR', 'JR', 'PL', 'SECOPS', 'DEVOPS', 'FP&A', '.NET', 'RH', 'C#', 'PHP']);
const MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o', 'para', 'com', 'of', 'and', 'the', 'in', 'for']);

function semCaixaAlta(t) {
  const letras = t.replace(/[^A-Za-zÀ-ÿ]/g, '');
  if (!letras || letras !== letras.toUpperCase()) return t; // só mexe se estiver TODO em maiúsculas
  return t
    .split(/(\s+|[|/()-])/)
    .map((p, i) => {
      const u = p.toUpperCase();
      if (SIGLAS.has(u)) return u === 'IOS' ? 'iOS' : u;
      if (!/[A-Za-zÀ-ÿ]/.test(p)) return p;
      const l = p.toLowerCase();
      if (i > 0 && MINUSCULAS.has(l)) return l;
      return l.charAt(0).toUpperCase() + l.slice(1);
    })
    .join('');
}

export function limparTitulo(titulo, empresa) {
  let t = titulo.replace(/\s+/g, ' ').trim();
  t = t.replace(/^\s*\[[^\]]*\]\s*/, '').replace(/^[\s\-–|:]+/, ''); // [Job-33126] e o traço que sobra
  const emp = empresa.toLowerCase();
  t = t.replace(/^([^|]+)\|\s*/, (m, a) => (a.toLowerCase().includes(emp) || emp.includes(a.trim().toLowerCase()) ? '' : m)); // "Grupo QuintoAndar | ..."
  t = t.replace(/\s*[-–,]\s*(brazil|brasil)\s*$/i, '').replace(/[.\s]+$/, '');
  t = t.replace(/\s*[-–]\s*(BTG Pactual|Inter|C6 Bank|XP Inc\.?)\s*$/i, '');
  return semCaixaAlta(t);
}

const CIDADES = [
  ['São Paulo', /s[ãa]o paulo(?!.*(brasil|brazil)?\s*;)|\bsp\b/i],
  ['Rio de Janeiro', /rio de janeiro|\brj\b/i],
  ['Belo Horizonte', /belo horizonte/i],
  ['Curitiba', /curitiba/i],
  ['Campinas', /campinas/i],
  ['Florianópolis', /florian[oó]polis/i],
  ['Recife', /recife/i],
  ['Porto Alegre', /porto alegre/i],
  ['Brasília', /bras[ií]lia/i],
  ['Goiânia', /goi[aâ]nia/i],
  ['Salvador', /salvador/i],
  ['Fortaleza', /fortaleza/i],
];

/* "São Paulo, São Paulo, Brazil" → ["São Paulo"]; "Brazil (Remote)" → [] (o modelo diz Remoto) */
export function cidadesDe(local = '') {
  return CIDADES.filter(([nome, re]) => re.test(local) && !(nome === 'São Paulo' && /campinas/i.test(local) && !/s[ãa]o paulo,\s*s[ãa]o paulo|s[ãa]o paulo,\s*sp|;\s*s[ãa]o paulo/i.test(local) && local.match(/s[ãa]o paulo/gi)?.length === 1)).map(([n]) => n);
}

const INICIO_DA_VAGA = /(sobre a vaga|sobre a oportunidade|o que voc[êe] (vai|ir[áa]) fazer|responsabilidades|atribui[çc][õo]es|seu dia a dia|no dia a dia|desafios|what you'?ll do|about the role|the role|responsibilities|your mission|sobre o time|sobre a [áa]rea|sobre o desafio)\s*:?/i;

export function limparDescricao(texto, empresa) {
  let t = texto.replace(/\s+/g, ' ').trim();
  const m = t.match(INICIO_DA_VAGA);
  if (m && m.index > 0) t = t.slice(m.index);
  else {
    /* sem um título reconhecível: pula as frases do começo que só falam da empresa */
    const frases = t.split(/(?<=[.!?])\s+/);
    const emp = empresa.split(/\s+/)[0].toLowerCase();
    while (frases.length > 1 && frases[0].toLowerCase().includes(emp)) frases.shift();
    t = frases.join(' ');
  }
  t = t.replace(INICIO_DA_VAGA, '').replace(/^[^A-Za-zÀ-ÿ0-9]+/, '').trim();
  t = t.charAt(0).toUpperCase() + t.slice(1);
  return t.length > 320 ? t.slice(0, 320).replace(/\s+\S*$/, '') + '…' : t;
}
