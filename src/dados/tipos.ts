/* O modelo do Nivo (Gus, 24/12/2026): as áreas organizam, o Hoje executa. Uma Área (Estudo, Saúde, Leitura…) guarda blocos
   (Planos, Hábitos e os que as frentes acrescentarem em src/blocos/registro.ts). Um Plano mora numa área: o Nivo propõe, a pessoa
   aceita, e o plano vira os hábitos, as tarefas e a rotina do dia.
   Datas em texto AAAA-MM-DD, no fuso do aparelho. dias da semana: 0 = domingo … 6 = sábado. */
import type { CorArea } from '../tema/useCores';

export type Area = { id: string; nome: string; cor: CorArea; criada: number; atualizado: number };
/* Medida: o hábito que se mede (água em ml, leitura em páginas, estudo em minutos, corrida em km, sono em horas), como os hábitos
   prontos do Pessoal do Homya. alvo = quanto por dia; passo = quanto soma cada toque no "+". Sem medida, o hábito só se marca. */
export type Medida = { unidade: string; alvo: number; passo: number };
export type Habito = { id: string; nome: string; alvo: string | null; dias: number[]; hora: string | null; medida?: Medida | null };
export type Tarefa = { id: string; nome: string; dia: number }; // dia = quantos dias depois do início (0 = no primeiro dia)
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
  atualizado: number;
};
export type CompromissoDoPlano = { nome: string; dia: string; hora: string | null };
export type Etapa = { nome: string; cheguei: string; semanas: number };
export type Fonte = { texto: string; fonte: string; url: string };

/* o que a IA devolve na ferramenta propor_plano (sem ids nem datas: o app completa) */
export type PropostaIA = {
  nome: string;
  objetivo: string;
  semanas: number;
  habitos: { nome: string; alvo: string | null; dias: number[]; hora: string | null; medida?: Medida | null }[];
  tarefas: { nome: string; dia: number }[];
  rotina: Bloco[];
  dicas: string[];
  etapas?: Etapa[];
  fontes?: Fonte[];
  usou?: string[];
  listas?: { nome: string; itens: string[] }[];
  anotacoes?: string[];
  compromissos?: CompromissoDoPlano[];
};

export type Mensagem = { id: string; quem: 'eu' | 'ia'; texto: string; plano?: string; area?: string; criar?: CriarPorFrase[]; opcoes?: string[] };
/* o que o Nivo preparou para criar por frase (prévia com Criar); criado = a pessoa já tocou em Criar */
export type CriarPorFrase = { tipo: 'tarefa' | 'anotacao' | 'compra'; nome: string; dia: string | null; hora: string | null; area: string | null; criado?: boolean }; // plano = id da proposta mostrada no cartão; area = a conversa daquela área (sem area = a conversa geral)
