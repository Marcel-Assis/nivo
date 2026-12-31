/* "Como você está" (Roda da Vida, Marcel 30/12/2026: o Nivo "perguntaria como o usuário se sente em relação a x, y, z coisas" e
   mostraria a pontuação de cada área, que a pessoa pode mudar). Uma frase por área no começo (curto: 8 toques); o resto das
   perguntas fica para quando a pessoa entra na área. É autoavaliação, não diagnóstico: nada aqui é dado de saúde (a frase de
   Saúde fala de energia e disposição). Perguntas de saúde de verdade (doenças, remédios) só com o aceite de saúde, na área.
   A conta é fixa e se explica numa linha: cada resposta vale 0, 3, 5, 8 ou 10, e a nota da área é a média das respostas dela. */
import type { Area } from './tipos';
export const RESPOSTAS = ['Nada', 'Pouco', 'Médio', 'Bastante', 'Muito'] as const;
export const VALOR = [0, 3, 5, 8, 10];

export const FRASES: { area: string; frase: string; ideias: string[] }[] = [
  { area: 'Saúde', frase: 'Tenho energia e disposição para o meu dia.', ideias: ['Voltar a correr', 'Dormir melhor', 'Comer melhor no almoço'] },
  { area: 'Saúde mental', frase: 'Me sinto em paz na maior parte do tempo.', ideias: ['Ter um momento de calma por dia', 'Diminuir o tempo no celular', 'Escrever como foi o dia'] },
  { area: 'Profissional', frase: 'Gosto do que faço no trabalho ou nos estudos.', ideias: ['Conseguir um emprego melhor', 'Montar um portfólio', 'Passar numa prova ou concurso'] },
  { area: 'Dinheiro', frase: 'O dinheiro do mês dá para o que eu preciso.', ideias: ['Criar uma reserva de emergência', 'Juntar dinheiro para uma viagem'] },
  { area: 'Relacionamentos', frase: 'Tenho pessoas com quem posso contar.', ideias: ['Ver os amigos toda semana', 'Conhecer gente nova'] },
  { area: 'Família', frase: 'Estou bem com a minha família.', ideias: ['Mais tempo com quem mora comigo', 'Ligar para os pais toda semana'] },
  { area: 'Lazer', frase: 'Tenho tempo para o que me diverte.', ideias: ['Ler mais livros', 'Um passeio por semana', 'Voltar a um hobby'] },
  { area: 'Espiritual', frase: 'Sinto que a minha vida tem sentido.', ideias: ['Meditar 10 minutos por dia', 'Um momento de gratidão à noite'] },
];

/* a nota de uma área pelas respostas (índices de RESPOSTAS); sem resposta = null */
export const notaDasRespostas = (r: number[]) => (r.length ? Math.round(r.reduce((s, i) => s + VALOR[i], 0) / r.length) : null);
export const ideiasDe = (area: string) => FRASES.find(f => f.area.toLocaleLowerCase('pt-BR') === area.trim().toLocaleLowerCase('pt-BR'))?.ideias ?? [];

/* o trabalho, na triagem do começo */
export const TRABALHOS = ['Trabalho em horário fixo', 'Trabalho em turnos ou escala', 'Trabalho por conta', 'Estudo', 'Não estou trabalhando agora'];

/* As perguntas de cada área (parte 5 da Roda da Vida, 30/12/2026): aparecem quando a pessoa entra na área, 3 ou 4 frases a mais, todas
   opcionais, com as mesmas 5 respostas. A nota da área é a média de tudo o que ela respondeu (a frase do começo entra junto, com o id
   "0"), e ela ainda ajusta antes de salvar. As respostas ficam dentro da nota (NotaArea.respostas), sem tabela nova.
   saude: pergunta de saúde de verdade (doença, exame, remédio): só aparece depois do aceite de saúde, e sai junto quando a pessoa
   desliga os dados de saúde (src/conta/desligarSaude.ts). Ids com "s:" na frente, para achar e apagar. */
export type Pergunta = { id: string; frase: string; saude?: boolean };
const MAIS: Record<string, Pergunta[]> = {
  saúde: [
    { id: 'sono', frase: 'Acordo com a sensação de que descansei.' },
    { id: 'mexer', frase: 'Me movimento ou faço exercício durante a semana.' },
    { id: 'comer', frase: 'Como bem na maior parte dos dias.' },
    { id: 's:exames', frase: 'Minhas consultas e exames estão em dia.', saude: true },
    { id: 's:dor', frase: 'Nenhuma dor ou doença atrapalha o meu dia.', saude: true },
    { id: 's:tratamento', frase: 'Consigo seguir os remédios ou tratamentos de que preciso.', saude: true },
  ],
  'saúde mental': [
    { id: 'estresse', frase: 'Consigo lidar com o estresse do dia a dia.' },
    { id: 'descanso', frase: 'Tenho momentos de descanso de verdade.' },
    { id: 'desligar', frase: 'Consigo me desligar do trabalho e do celular.' },
  ],
  profissional: [
    { id: 'rumo', frase: 'Sei aonde quero chegar no trabalho.' },
    { id: 'crescer', frase: 'Estou aprendendo e crescendo.' },
    { id: 'valor', frase: 'Sinto que o meu trabalho é reconhecido.' },
    { id: 'cabe', frase: 'O trabalho cabe na minha vida, sem me esgotar.' },
  ],
  dinheiro: [
    { id: 'reserva', frase: 'Tenho uma reserva para imprevistos.' },
    { id: 'saber', frase: 'Sei para onde vai o meu dinheiro.' },
    { id: 'dividas', frase: 'Minhas dívidas estão sob controle.' },
  ],
  relacionamentos: [
    { id: 'conversar', frase: 'Tenho com quem conversar sobre o que sinto.' },
    { id: 'amigos', frase: 'Vejo os meus amigos com a frequência que quero.' },
    { id: 'amor', frase: 'Estou bem com a minha vida amorosa, do jeito que ela está.' },
  ],
  família: [
    { id: 'tempo', frase: 'Passo tempo de qualidade com a minha família.' },
    { id: 'conversa', frase: 'Conseguimos conversar quando algo não vai bem.' },
    { id: 'apoio', frase: 'Sinto o apoio da minha família.' },
  ],
  lazer: [
    { id: 'semana', frase: 'Tenho pelo menos um momento por semana só para me divertir.' },
    { id: 'hobby', frase: 'Tenho um hobby que me faz bem.' },
    { id: 'culpa', frase: 'Descanso sem culpa.' },
  ],
  espiritual: [
    { id: 'silencio', frase: 'Tenho momentos de silêncio ou reflexão.' },
    { id: 'valores', frase: 'Vivo de acordo com o que acredito.' },
    { id: 'gratidao', frase: 'Sinto gratidão pelo que tenho.' },
  ],
  estudo: [
    { id: 'constancia', frase: 'Estudo com constância.' },
    { id: 'o-que', frase: 'Sei o que preciso estudar agora.' },
    { id: 'foco', frase: 'Consigo me concentrar quando estudo.' },
  ],
  casa: [
    { id: 'bom', frase: 'A minha casa é um lugar bom de estar.' },
    { id: 'ordem', frase: 'Consigo manter a casa em ordem.' },
    { id: 'justo', frase: 'As tarefas da casa são divididas de um jeito justo.' },
  ],
  leitura: [
    { id: 'frequencia', frase: 'Leio com a frequência que quero.' },
    { id: 'termino', frase: 'Termino os livros que começo.' },
    { id: 'proxima', frase: 'Sei qual vai ser a minha próxima leitura.' },
  ],
};
/* Área com outro nome (Marcel, 31/12/2026: "o nivo consegue abranger todas as areas com seus planos personalizados?"): o nome que
   quer dizer o mesmo que uma área pronta usa as perguntas dela ("Trabalho" = Profissional); o resto ganha as perguntas gerais, que
   servem para qualquer área (Minha banda, Pets, Fé…). */
const SINONIMOS: Record<string, string> = {
  trabalho: 'profissional', carreira: 'profissional', emprego: 'profissional', negócio: 'profissional', negocio: 'profissional', empresa: 'profissional',
  finanças: 'dinheiro', financas: 'dinheiro', financeiro: 'dinheiro', 'vida financeira': 'dinheiro',
  corpo: 'saúde', saude: 'saúde', 'saúde física': 'saúde', 'saude fisica': 'saúde', forma: 'saúde', 'forma física': 'saúde',
  mente: 'saúde mental', 'saude mental': 'saúde mental', 'bem-estar': 'saúde mental', emocional: 'saúde mental', 'vida emocional': 'saúde mental',
  amigos: 'relacionamentos', amizades: 'relacionamentos', amor: 'relacionamentos', relacionamento: 'relacionamentos', 'vida amorosa': 'relacionamentos', social: 'relacionamentos',
  familia: 'família', filhos: 'família',
  diversão: 'lazer', diversao: 'lazer', hobby: 'lazer', hobbies: 'lazer', hobbys: 'lazer',
  'espiritualidade': 'espiritual', fé: 'espiritual', fe: 'espiritual', propósito: 'espiritual', proposito: 'espiritual',
  estudos: 'estudo', faculdade: 'estudo', escola: 'estudo', concurso: 'estudo', idiomas: 'estudo', inglês: 'estudo', ingles: 'estudo',
  lar: 'casa', livros: 'leitura',
};
const GERAIS: Pergunta[] = [
  { id: 'g:hoje', frase: 'Estou bem com esta parte da minha vida.' },
  { id: 'g:rumo', frase: 'Sei o que quero mudar aqui.' },
  { id: 'g:tempo', frase: 'Tenho tempo e energia para cuidar disto.' },
  { id: 'g:avanco', frase: 'Sinto que estou avançando.' },
];
const chaveDe = (nome: string) => {
  const k = nome.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
  return SINONIMOS[k] ?? k;
};

/* as perguntas da área pelo nome: a frase do começo (id "0") e as de MAIS; área com outro nome ganha as gerais */
export function perguntasDa(nome: string): Pergunta[] {
  const comeco = FRASES.find(f => chaveDe(f.area) === chaveDe(nome));
  const mais = MAIS[chaveDe(nome)];
  if (!comeco && !mais) return GERAIS;
  return [...(comeco ? [{ id: '0', frase: comeco.frase }] : []), ...(mais ?? [])];
}
export const ehDeSaude = (id: string) => id.startsWith('s:');
/* tira as respostas de saúde (desligar os dados de saúde): devolve as notas sem elas, ou null quando não havia nenhuma */
export function semSaude<N extends { respostas?: Record<string, number> }>(notas: N[]): N[] | null {
  if (!notas.some(n => Object.keys(n.respostas ?? {}).some(ehDeSaude))) return null;
  return notas.map(n => (n.respostas ? { ...n, respostas: Object.fromEntries(Object.entries(n.respostas).filter(([k]) => !ehDeSaude(k))) } : n));
}
/* para a IA do Nivo: as respostas da última nota em palavras ("Tenho uma reserva para imprevistos: Pouco"). As de saúde só com o
   aceite de saúde (comSaude), e à parte, para o servidor conferir o aceite de novo */
export function respostasEmTexto(nome: string, respostas: Record<string, number> | undefined, comSaude = false): string[] {
  const c = comoParaIA(nome, respostas, comSaude);
  return [...c.gerais, ...c.saude];
}
export function comoParaIA(nome: string, respostas: Record<string, number> | undefined, comSaude = false): { gerais: string[]; saude: string[] } {
  const ps = perguntasDa(nome);
  const gerais: string[] = [];
  const saude: string[] = [];
  for (const [k, i] of Object.entries(respostas ?? {})) {
    const p = ps.find(x => x.id === k);
    if (!p || !RESPOSTAS[i]) continue;
    if (ehDeSaude(k) && !comSaude) continue;
    (ehDeSaude(k) ? saude : gerais).push(`${p.frase.replace(/\.$/, '')}: ${RESPOSTAS[i]}`);
  }
  return { gerais, saude };
}
/* o que vai para o Nivo de uma área: o dia e as respostas da última vez que a pessoa respondeu (null quando não respondeu nada) */
export type ComoDaArea = { dia: string; gerais: string[]; saude?: string[] };
export function comoDaArea(area: Pick<Area, 'nome' | 'notas'>, comSaude = false): ComoDaArea | null {
  const ultima = [...(area.notas ?? [])].reverse().find(n => n.respostas && Object.keys(n.respostas).length);
  if (!ultima) return null;
  const c = comoParaIA(area.nome, ultima.respostas, comSaude);
  if (!c.gerais.length && !c.saude.length) return null;
  return { dia: ultima.dia, gerais: c.gerais, ...(c.saude.length ? { saude: c.saude } : null) };
}
