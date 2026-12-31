/* A IA de demonstração: sem login (ou sem a função no ar), o Nivo responde daqui, para dar para usar e tirar prints.
   Reconhece alguns assuntos comuns e propõe um plano pronto; o resto ganha uma resposta que explica como pedir. */
import type { PropostaIA } from './tipos';
import { hoje, somarDias } from './datas';

const TODO_DIA = [0, 1, 2, 3, 4, 5, 6];
const UTEIS = [1, 2, 3, 4, 5];

/* area: a área que o Nivo de demonstração sugere (como a função nivo-ia faz) */
const MODELOS: { chaves: string[]; area: string; texto: string; plano: PropostaIA }[] = [
  {
    chaves: ['corr', 'caminh', '5 km', '5km'], area: 'Saúde',
    texto: 'Alternando corrida e caminhada, você chega aos 5 km em 8 semanas sem se machucar:',
    plano: {
      nome: 'Voltar a correr: 5 km em 8 semanas',
      objetivo: 'Correr 5 km sem parar',
      semanas: 8,
      habitos: [
        { nome: 'Treino de corrida', alvo: '30 min (alterne 1 min correndo, 2 andando)', dias: [1, 3, 6], hora: '07:00', medida: { unidade: 'min', alvo: 30, passo: 10 } },
        { nome: 'Alongar', alvo: '10 min', dias: TODO_DIA, hora: '21:30', medida: null },
        { nome: 'Beber água', alvo: '2 litros', dias: TODO_DIA, hora: null, medida: { unidade: 'ml', alvo: 2000, passo: 250 } },
      ],
      tarefas: [
        { nome: 'Separar um tênis confortável', dia: 0 },
        { nome: 'Escolher um percurso plano de 1 km', dia: 1 },
        { nome: 'Teste: correr 10 min sem parar', dia: 27 },
        { nome: 'Teste final: 5 km', dia: 55 },
      ],
      rotina: [
        { hora: '06:45', nome: 'Acordar e beber um copo de água' },
        { hora: '07:00', nome: 'Treino (seg, qua, sáb)' },
        { hora: '22:30', nome: 'Dormir: o descanso conta como treino' },
      ],
      dicas: ['Dor que passa de 2 dias é sinal para pausar uma semana.', 'Se a semana foi difícil, repita a semana em vez de avançar.'],
    },
  },
  {
    chaves: ['academia', 'musculação', 'musculacao', 'treino', 'ficha', 'hipertrofia', 'ganhar massa'], area: 'Saúde',
    texto: 'Montei duas fichas, A e B, três vezes por semana, com descanso no meio. Cada exercício já vem com as séries e as repetições; a carga você anota no primeiro treino:',
    plano: {
      nome: 'Musculação 3 vezes por semana',
      objetivo: 'Treinar 3 vezes por semana e subir a carga aos poucos',
      semanas: 8,
      habitos: [
        {
          nome: 'Treino', alvo: null, dias: [1, 3, 5], hora: '18:30', medida: null, jeito: 'treino',
          treino: {
            descanso_s: 90,
            fichas: [
              { nome: 'Treino A · Pernas', dias: [1, 5], exercicios: [
                { nome: 'Agachamento', series: 4, reps: 10 }, { nome: 'Leg press', series: 3, reps: 12 },
                { nome: 'Cadeira extensora', series: 3, reps: 12 }, { nome: 'Panturrilha em pé', series: 3, reps: 15 },
              ] },
              { nome: 'Treino B · Superiores', dias: [3], exercicios: [
                { nome: 'Supino reto', series: 4, reps: 10 }, { nome: 'Remada curvada', series: 3, reps: 10 },
                { nome: 'Desenvolvimento', series: 3, reps: 12 }, { nome: 'Puxada na frente', series: 3, reps: 12 },
              ] },
            ],
          },
        },
        { nome: 'Beber água', alvo: '2 litros', dias: TODO_DIA, hora: null, medida: { unidade: 'ml', alvo: 2000, passo: 250 } },
      ],
      tarefas: [
        { nome: 'Primeiro treino: anotar a carga de cada exercício', dia: 0 },
        { nome: 'Rever as cargas e subir o que ficou fácil', dia: 27 },
      ],
      rotina: [{ hora: '18:30', nome: 'Treino (seg, qua, sex)' }],
      dicas: ['Fez todas as repetições em todas as séries? Na próxima, o Nivo sugere subir 2,5 kg.', 'Dor no joelho ou nas costas é sinal para baixar a carga.'],
    },
  },
  {
    chaves: ['estud', 'prova', 'concurso', 'vestibular', 'enem'], area: 'Estudo',
    texto: 'Blocos curtos todo dia e revisão no fim de semana, por 6 semanas:',
    plano: {
      nome: 'Estudar para a prova',
      objetivo: 'Cobrir todo o conteúdo e revisar duas vezes',
      semanas: 6,
      habitos: [
        { nome: 'Bloco de estudo', alvo: '2 × 50 min com pausa de 10', dias: UTEIS, hora: '19:00', medida: { unidade: 'min', alvo: 100, passo: 50 } },
        { nome: 'Revisão da semana', alvo: '1 h', dias: [6], hora: '10:00' },
        { nome: 'Questões de provas antigas', alvo: '20 questões', dias: [0], hora: '10:00' },
      ],
      tarefas: [
        { nome: 'Listar os assuntos da prova', dia: 0, etapa: 1 },
        { nome: 'Dividir os assuntos pelas 6 semanas', dia: 1, etapa: 1 },
        { nome: 'Simulado completo', dia: 27, etapa: 2 },
        { nome: 'Simulado final', dia: 38, etapa: 3 },
      ],
      rotina: [
        { hora: '19:00', nome: 'Estudo (celular em outro cômodo)' },
        { hora: '21:00', nome: 'Anotar o que ficou difícil' },
      ],
      dicas: ['Estude o que mais cai primeiro.', 'Errou uma questão? Anote o motivo, não só a resposta.'],
      etapas: [
        { nome: 'Ver todo o conteúdo', cheguei: 'cada assunto da lista estudado uma vez', semanas: 3 },
        { nome: 'Revisar e treinar', cheguei: 'acertar 7 de 10 num simulado', semanas: 2 },
        { nome: 'Reta final', cheguei: 'simulado final sem consultar nada', semanas: 1 },
      ],
      listas: [{ nome: 'Material', itens: ['Resumo de cada assunto', 'Provas antigas', 'Caderno de erros'] }],
      anotacoes: ['Errou uma questão? Anote o motivo, não só a resposta.'],
      compromissos: [{ nome: 'Prova', dia: somarDias(hoje(), 42), hora: '08:00' }],
    },
  },
  {
    chaves: ['dorm', 'sono', 'insônia', 'cansad'], area: 'Saúde',
    texto: 'Horário fixo e menos tela à noite, em 4 semanas:',
    plano: {
      nome: 'Dormir melhor',
      objetivo: 'Dormir 7 h ou mais na maioria das noites',
      semanas: 4,
      habitos: [
        { nome: 'Deitar no mesmo horário', alvo: '23:00', dias: TODO_DIA, hora: '23:00', medida: null },
        { nome: 'Sem tela na cama', alvo: '30 min antes de dormir', dias: TODO_DIA, hora: '22:30', medida: null },
        { nome: 'Sol pela manhã', alvo: '10 min', dias: TODO_DIA, hora: '08:00' },
      ],
      tarefas: [
        { nome: 'Deixar o quarto escuro (cortina ou máscara)', dia: 0 },
        { nome: 'Tirar o café depois das 16h', dia: 2 },
      ],
      rotina: [
        { hora: '22:30', nome: 'Desligar as telas, luz baixa' },
        { hora: '23:00', nome: 'Deitar' },
        { hora: '07:00', nome: 'Acordar, mesmo no fim de semana' },
      ],
      dicas: ['Acordar sempre no mesmo horário ajuda mais do que deitar cedo.'],
    },
  },
  {
    chaves: ['ler', 'livro', 'leitura'], area: 'Leitura',
    texto: 'Ler vira hábito quando é pouco e todo dia. Montei 4 semanas:',
    plano: {
      nome: 'Ler todo dia',
      objetivo: 'Terminar 2 livros no mês',
      semanas: 4,
      habitos: [{ nome: 'Ler', alvo: '20 páginas', dias: TODO_DIA, hora: '22:00' }],
      tarefas: [
        { nome: 'Escolher os 2 livros', dia: 0 },
        { nome: 'Deixar o livro ao lado da cama', dia: 0 },
      ],
      rotina: [{ hora: '22:00', nome: 'Ler antes de dormir' }],
      dicas: ['Não gostou do livro? Troque. O hábito importa mais que o título.'],
    },
  },
  {
    chaves: ['juntar', 'guardar dinheiro', 'economizar', 'reserva', 'poupar'], area: 'Dinheiro',
    texto: 'Dá, com um valor certo por mês separado logo que o dinheiro entra. Dividi em 3 etapas até junho:',
    plano: {
      nome: 'Juntar R$ 5 mil até junho',
      objetivo: 'Ter R$ 5.000 guardados no fim de junho',
      semanas: 26,
      juntar: { alvo_reais: 5000, ate: '2027-06' },
      etapas: [
        { nome: 'Começar a separar', cheguei: 'Ter R$ 1.500 guardados', semanas: 8, juntado_reais: 1500 },
        { nome: 'Pegar o ritmo', cheguei: 'Ter R$ 3.500 guardados', semanas: 9, juntado_reais: 3500 },
        { nome: 'Fechar o valor', cheguei: 'Ter R$ 5.000 guardados', semanas: 9, juntado_reais: 5000 },
      ],
      habitos: [{ nome: 'Separar o valor da semana', alvo: null, dias: [1], hora: '09:00', medida: null, etapa: 1 }],
      tarefas: [
        { nome: 'Abrir uma conta só para este dinheiro', dia: 0, etapa: 1 },
        { nome: 'Rever as assinaturas que não usa', dia: 3, etapa: 1 },
      ],
      rotina: [],
      dicas: ['Separe no dia em que o dinheiro entra, não no que sobra.', 'Mês apertado? Guarde menos, mas guarde: o ritmo volta depois.'],
    },
  },
];

export function responderExemplo(texto: string): { texto: string; plano: PropostaIA | null; area?: { id: null; nome: string; nova: true } } {
  const t = texto.toLowerCase();
  const m = MODELOS.find(x => x.chaves.some(c => t.includes(c)));
  if (m) return { texto: m.texto, plano: m.plano, area: { id: null, nome: m.area, nova: true } };
  return {
    texto:
      'Me conte o que você quer mudar e em quanto tempo, por exemplo "quero voltar a correr", "preciso estudar para uma prova em março" ou "quero dormir melhor". Eu monto o objetivo com hábitos, tarefas e a rotina do dia.',
    plano: null,
  };
}

export const SUGESTOES = ['Quero voltar a correr', 'Monte meu treino de academia', 'Preciso estudar para uma prova', 'Quero dormir melhor', 'Quero ler mais'];
