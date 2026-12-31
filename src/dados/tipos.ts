/* O modelo do Nivo (Gus, 24/12/2026): as áreas organizam, o Hoje executa. Uma Área (Estudo, Saúde, Leitura…) guarda blocos
   (Planos, Hábitos e os que as frentes acrescentarem em src/blocos/registro.ts). Um Plano mora numa área: o Nivo propõe, a pessoa
   aceita, e o plano vira os hábitos, as tarefas e a rotina do dia.
   Datas em texto AAAA-MM-DD, no fuso do aparelho. dias da semana: 0 = domingo … 6 = sábado. */
import type { CorArea } from '../tema/useCores';
import type { TreinoDaIA } from '../blocos/habitos/treino';

/* notas: a nota que a pessoa deu à área, de 0 a 10 ("como está hoje?", a Roda da Vida clássica), da mais antiga para a mais nova.
   É o que ela sente; o nível (src/dados/roda.ts) é o que ela já fez nos planos. As duas coisas ficam separadas. */
/* respostas: as frases de "Como está a área" que a pessoa respondeu nesse dia (id da pergunta → índice de RESPOSTAS, ver
   src/dados/comoEsta.ts); a nota é a média delas, ajustada por ela. Ids com "s:" são de saúde (só com o aceite) */
export type NotaArea = { dia: string; nota: number; respostas?: Record<string, number> };
export type Area = { id: string; nome: string; cor: CorArea; criada: number; atualizado: number; notas?: NotaArea[] };
/* Medida: o hábito que se mede (água em ml, leitura em páginas, estudo em minutos, corrida em km, sono em horas), como os hábitos
   prontos do Pessoal do Homya. alvo = quanto por dia; passo = quanto soma cada toque no "+". Sem medida, o hábito só se marca. */
export type Medida = { unidade: string; alvo: number; passo: number };
/* etapa: o id da etapa do plano a que o hábito ou a tarefa pertence (sem etapa = o plano inteiro; ver src/dados/etapas.ts) */
export type Habito = { id: string; nome: string; alvo: string | null; dias: number[]; hora: string | null; medida?: Medida | null; etapa?: string; tipo?: 'quit' | 'numero' | 'gym'; desde?: string }; // tipo: Parar de… (dias sem), peso ou treino (fichas e séries), que não têm medida
export type Tarefa = { id: string; nome: string; dia: number; etapa?: string }; // dia = quantos dias depois do início (0 = no primeiro dia)
export type Bloco = { hora: string; nome: string };
export type Status = 'proposta' | 'ativo' | 'pausado' | 'concluido';

export type Plano = {
  id: string;
  nome: string;
  objetivo: string;
  semanas: number;
  inicio: string;
  status: Status;
  habitos: Habito[];
  tarefas: Tarefa[];
  rotina: Bloco[];
  dicas: string[];
  /* a área onde o plano mora; sem área, aparece em "Sem área" (os planos antigos ganham uma ao abrir, ver loja.tsx) */
  area?: string;
  /* área nova que o Nivo sugeriu para a proposta (só o nome): o app cria quando a pessoa começa o plano */
  areaSugerida?: string;
  /* frente 05: o último dia em que a pessoa escolheu um caminho no "Você ficou N dias fora" (conta os dias fora a partir dele) */
  revisto?: string;
  /* frente 05 (Marcel, 27/12/2026: o de fora com o de dentro): o caminho em etapas, o que o Nivo achou na web (fontes), onde usou o
     que sabe da pessoa (usou), e as listas e anotações que nascem com o plano (criadas na frente 03 ao começar) */
  etapas?: Etapa[];
  fontes?: Fonte[];
  usou?: string[];
  listas?: { nome: string; itens: string[] }[];
  anotacoes?: string[];
  /* compromissos com data que vêm de fora (o dia da prova, a inscrição), criados na agenda da frente 03 ao começar */
  compromissos?: CompromissoDoPlano[];
  /* objetivo de dinheiro (Marcel, 27/12/2026: "Juntar R$ 5 mil até junho" é um objetivo como passar num concurso; o resto do
     Dinheiro saiu das telas): quanto juntar, até que mês e o que a pessoa já guardou. Valores em centavos; ver src/dados/juntar.ts */
  juntar?: Juntar;
  /* Roda da Vida (Marcel, 30/12/2026: "áreas podem conversar entre si e se interligarem"): as outras áreas que este objetivo também ajuda.
     Só mostra a ligação (a área diz "Ajudam esta área"); os pontos da roda continuam só na área do objetivo. */
  ajuda?: string[];
  atualizado: number;
};
export type Juntar = { alvo: number; ate: string | null; lancamentos: { dia: string; valor: number }[] }; // ate = 'AAAA-MM'; valor negativo = tirou
export type CompromissoDoPlano = { nome: string; dia: string; hora: string | null };
/* inicio e fim (AAAA-MM-DD) entram quando o plano começa e se mudam em Editar; chegou = o dia do "cheguei" (null = ainda não) */
export type Etapa = { id?: string; nome: string; cheguei: string; semanas: number; inicio?: string; fim?: string; chegou?: string | null; juntado?: number | null }; // juntado: no objetivo de dinheiro, quanto ter guardado ao fim da etapa (centavos)
export type Fonte = { texto: string; fonte: string; url: string };

/* o que a IA devolve na ferramenta propor_plano (sem ids nem datas: o app completa) */
export type PropostaIA = {
  nome: string;
  objetivo: string;
  semanas: number;
  /* etapa: o número da etapa (1 = a primeira) */
  /* jeito treino (31/12/2026): a IA monta as fichas pela conversa (treino: fichas com dias e exercícios, séries × repetições, descanso) */
  habitos: { nome: string; alvo: string | null; dias: number[]; hora: string | null; medida?: Medida | null; jeito?: 'parar' | 'peso' | 'treino' | null; desde?: string; etapa?: number; treino?: TreinoDaIA | null }[];
  tarefas: { nome: string; dia: number; etapa?: number }[];
  rotina: Bloco[];
  dicas: string[];
  etapas?: (Etapa & { juntado_reais?: number | null })[];
  fontes?: Fonte[];
  usou?: string[];
  listas?: { nome: string; itens: string[] }[];
  anotacoes?: string[];
  compromissos?: CompromissoDoPlano[];
  /* objetivo de dinheiro: em reais (o app passa para centavos) */
  juntar?: { alvo_reais: number; ate: string | null } | null;
};

export type Mensagem = { id: string; quem: 'eu' | 'ia'; texto: string; plano?: string; area?: string; conversa?: string; criar?: CriarPorFrase[]; opcoes?: string[] };
/* uma conversa com o Nivo, como uma thread (Marcel, 27/12/2026): a pessoa começa quantas quiser e volta a qualquer uma.
   area = a área de onde começou (o plano novo nasce nela); plano = o plano que esta conversa cuida (começado nela, ou aberto
   pelo "Mudar com o Nivo"): o que sai dela muda esse plano no lugar. nome = o começo da primeira frase. As mensagens ficam
   em Mensagem.conversa; tudo só no aparelho. */
export type Conversa = { id: string; nome: string; area?: string; plano?: string; criada: number; atualizada: number };
/* tudo o que o Nivo cria por frase: a mesma lista de TIPOS_CRIAR da função nivo-ia (acoes.ts). O app só mostra a prévia dos tipos
   daqui, então um tipo novo no servidor entra aqui também (src/dados/criarTipos.test.mjs confere que as duas listas são iguais) */
export const TIPOS_CRIAR = ['tarefa', 'anotacao', 'compra', 'compromisso', 'lista', 'projeto', 'habito', 'area', 'escala', 'rotina', 'comida', 'meta_calorias', 'remedio', 'ciclo', 'widget', 'mudar_area', 'apagar_area', 'mover_objetivo', 'ligar'] as const;
/* o que o Nivo preparou para criar por frase (prévia com Criar); criado = a pessoa já tocou em Criar */
export type CriarPorFrase = {
  tipo: (typeof TIPOS_CRIAR)[number];
  nome: string;
  dia: string | null;
  hora: string | null;
  area: string | null;
  areaNova?: string; // área nova (o app cria junto, ou usa a de mesmo nome)
  itens?: string[]; // itens da lista, etapas do projeto, linhas da anotação
  repete?: unknown; // tarefa que se repete (o app confere com repetirValido)
  dias?: number[];
  medida?: Medida | null;
  jeito?: 'parar' | 'peso';
  desde?: string; // hábito "Parar de…": o dia em que a contagem começa (AAAA-MM-DD, até hoje)
  lugar?: string;
  aviso?: number;
  escala?: { pronta: string; primeiro: string; entrada: string; saida: string }; // escala de trabalho (PRONTAS da frente 02)
  rotina?: { dia: 'trabalho' | 'folga' | 'descanso'; acordar: string | null; dormir: string | null; blocos: { hora: string; fim: string | null; nome: string }[] | null };
  comida?: { gramas: number; refeicao: string }; // dieta: nome = o alimento (o app acha na TACO); precisa do aceite de saúde
  kcal?: number; // dieta: meta de calorias
  remedio?: { dose: string | null; horarios: string[]; ate: string | null }; // dado de saúde: precisa do aceite
  ciclo?: 'comecou' | 'terminou'; // ciclo menstrual, no dia de "dia"; dado de saúde
  widget?: { tipo: 'contador' | 'habito' | 'semana' | 'juntar'; de: string | null }; // um número no alto do Hoje (src/blocos/widgets): contador com a data em "dia"; de = o nome do hábito ou do plano
  noPlano?: boolean; // tarefa ou hábito que entra no plano da conversa, na etapa de agora (sem refazer o plano)
  criado?: boolean;
}; // plano = id da proposta mostrada no cartão; area = a conversa daquela área (sem area = a conversa geral)
