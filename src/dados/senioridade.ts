/* O nível da vaga, lido do título (e do contrato, no estágio). Pedido do Marcel em 20/12/2026: quem procura vaga júnior não quer
   uma lista cheia de sênior. Os sites quase nunca têm um campo para isso, então o Nivo lê o título; o que não diz fica "Não informado".
   As etiquetas da fonte (nivelFonte, nas vagas do GitHub) contam junto com o título. Um título pode ter dois níveis ("Júnior/Pleno"): a vaga aparece nos dois filtros. */
import type { Vaga } from './exemplos';

export const NIVEIS = ['Estágio', 'Júnior', 'Pleno', 'Sênior', 'Especialista ou liderança', 'Não informado'] as const;
export type Nivel = (typeof NIVEIS)[number];

const sem = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const PALAVRAS: [Nivel, RegExp][] = [
  ['Estágio', /\b(estagi|intern\b|internship|estudante)/],
  ['Júnior', /\b(junior|jr\.?|trainee|aprendiz|assistente|entry[- ]level|iniciante|n1)(\b|$)/],
  ['Pleno', /\b(pleno|mid(-level)?)\b|\bpl\b(?!\/sql)/],
  ['Sênior', /\b(senior|sr\.?)(\b|$)/],
  ['Especialista ou liderança', /\b(especialista|specialist|spec\b|staff|principal|lead|lider|lideranca|manager|gerente|head|coordenador|coordinator|arquitet|architect|diretor|director)/],
];
/* "Analyst I, II, III": só quando o título não tem a palavra (em "Senior Mainframe I .Net", o I não é nível) */
const ROMANOS: [Nivel, RegExp][] = [
  ['Sênior', /\b(III|IV)\b/],
  ['Pleno', /\bII\b/],
  ['Júnior', /\bI\b/],
];

export function niveisDe(v: Pick<Vaga, 'titulo' | 'contrato' | 'nivelFonte'>): Nivel[] {
  const t = sem(`${v.titulo} ${v.nivelFonte ?? ''}`);
  const achados = new Set<Nivel>(PALAVRAS.filter(([, re]) => re.test(t)).map(([n]) => n));
  if (v.contrato === 'Estágio') achados.add('Estágio');
  if (v.contrato === 'Aprendiz') achados.add('Júnior');
  if (!achados.size) {
    const r = ROMANOS.find(([, re]) => re.test(v.titulo));
    if (r) achados.add(r[0]);
  }
  return achados.size ? NIVEIS.filter(n => achados.has(n)) : ['Não informado'];
}
