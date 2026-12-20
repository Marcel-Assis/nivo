/* Sugere competências do Nivo (src/dados/exemplos.ts) para uma vaga externa, pelo título e pela descrição.
   É só sugestão para o candidato se preparar: numa vaga externa a empresa não escolheu competências no Nivo.
   Vaga que não casa com nenhuma competência fica de fora: sem prova, o fluxo do Nivo não funciona para ela. */
const REGRAS = [
  ['javascript', /\b(javascript|typescript|react|node(\.js)?|vue|angular|next\.?js|front[- ]?end|full[- ]?stack)\b/i],
  ['html-css', /\b(html|css|front[- ]?end|tailwind|sass|ui developer|web designer)\b/i],
  ['sql', /\b(sql|postgres|mysql|banco de dados|database|dados|data analyst|analista de dados|bi\b|power bi|dba)\b/i],
  ['git', /\b(git|github|gitlab|devops|ci\/cd)\b/i],
  ['suporte', /\b(suporte|help ?desk|service ?desk|n1|n2|técnico de ti|tecnico de ti|infraestrutura|redes)\b/i],
  ['python', /\b(python|django|flask|fastapi|pandas)\b/i],
  ['logica', /\b(programador|desenvolvedor|developer|dev\b|estágio|estagio|trainee|júnior|junior|python|java\b|php|c#|\.net|golang|back[- ]?end)\b/i],
];

/* primeiro o que o título diz; a descrição só completa (e nunca puxa Suporte, que aparece em quase toda descrição) */
export function competenciasDe(texto, titulo = '') {
  const doTitulo = REGRAS.filter(([, re]) => re.test(titulo)).map(([id]) => id);
  const doTexto = REGRAS.filter(([id, re]) => id !== 'suporte' && re.test(texto)).map(([id]) => id);
  return [...new Set([...doTitulo, ...doTexto])].slice(0, 3);
}

export function modeloDe(texto) {
  if (/h[ií]brid|hybrid/i.test(texto)) return 'Híbrido';
  if (/remot|home ?office|anywhere/i.test(texto)) return 'Remoto';
  return 'Presencial';
}

export function contratoDe(texto) {
  if (/est[aá]gio|intern(ship)?\b/i.test(texto)) return 'Estágio';
  if (/aprendiz/i.test(texto)) return 'Aprendiz';
  if (/\bpj\b|pessoa jur[ií]dica|contractor/i.test(texto)) return 'PJ';
  return 'CLT';
}

/* A vaga é de tecnologia? Olha só o TÍTULO: a descrição de qualquer vaga fala em "dados" ou "suporte". */
export const ehTecnologia = titulo =>
  /\b(desenvolvedor|desenvolvedora|developer|engenheir[oa] de (software|dados|dados|machine)|software|engineer|programador|front[- ]?end|back[- ]?end|full[- ]?stack|mobile|android|ios|devops|sre|cloud|dados|data|analytics|bi\b|qa\b|quality assurance|testes|tester|suporte|help ?desk|service ?desk|infraestrutura|redes|seguran[çc]a da informa|cyber|sistemas|\bti\b|tech|tecnologia|ux|ui\b|product designer|machine learning|\bia\b|\bai\b|python|java|javascript|react|node|php|\.net|golang)\b/i.test(titulo);
