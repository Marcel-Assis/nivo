/* "Como você está" (Roda da Vida, Marcel 30/12/2026: o Nivo "perguntaria como o usuário se sente em relação a x, y, z coisas" e
   mostraria a pontuação de cada área, que a pessoa pode mudar). Uma frase por área no começo (curto: 8 toques); o resto das
   perguntas fica para quando a pessoa entra na área. É autoavaliação, não diagnóstico: nada aqui é dado de saúde (a frase de
   Saúde fala de energia e disposição). Perguntas de saúde de verdade (doenças, remédios) só com o aceite de saúde, na área.
   A conta é fixa e se explica numa linha: cada resposta vale 0, 3, 5, 8 ou 10, e a nota da área é a média das respostas dela. */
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
