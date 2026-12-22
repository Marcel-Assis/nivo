/* O modelo do Nivo: tudo nasce de um Plano. A IA propõe, a pessoa aceita, e o plano vira os hábitos, as tarefas e a rotina do dia.
   Datas em texto AAAA-MM-DD, no fuso do aparelho. dias da semana: 0 = domingo … 6 = sábado. */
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
  atualizado: number;
};

/* o que a IA devolve na ferramenta propor_plano (sem ids nem datas: o app completa) */
export type PropostaIA = {
  nome: string;
  objetivo: string;
  semanas: number;
  habitos: { nome: string; alvo: string | null; dias: number[]; hora: string | null; medida?: Medida | null }[];
  tarefas: { nome: string; dia: number }[];
  rotina: Bloco[];
  dicas: string[];
};

export type Mensagem = { id: string; quem: 'eu' | 'ia'; texto: string; plano?: string }; // plano = id da proposta mostrada no cartão
