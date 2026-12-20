/* As trilhas (roadmaps): o caminho de uma área até a primeira vaga, em etapas na ordem de estudo (pedido do Marcel, 20/12/2026).
   Cada etapa é uma COMPETÊNCIA do Nivo (src/dados/exemplos.ts): os cursos gratuitos e a prova vêm de lá, então a mesma prova
   vale na trilha, na vaga e no Aprender. "porque" diz por que a etapa está ali (princípio: explicar o motivo). */
import type { Curso } from './exemplos';

export type Etapa = { competencia: string; porque: string };

export type Trilha = {
  id: string;
  area: string;
  nome: string;
  resumo: string;
  cargos: string[]; // as vagas de entrada que a trilha prepara
  etapas: Etapa[];
};

export const TRILHAS: Trilha[] = [
  {
    id: 'front-end',
    area: 'tecnologia',
    nome: 'Desenvolvimento front-end',
    resumo: 'Construir as telas de sites e aplicativos: o que a pessoa vê e clica.',
    cargos: ['Desenvolvedor(a) front-end júnior', 'Estágio em desenvolvimento web'],
    etapas: [
      { competencia: 'logica', porque: 'A base de qualquer linguagem: sem ela, o resto vira decoreba.' },
      { competencia: 'html-css', porque: 'Toda página começa aqui. É o primeiro resultado que dá para mostrar.' },
      { competencia: 'javascript', porque: 'Dá vida à página e é a linguagem que as vagas de front-end mais pedem.' },
      { competencia: 'git', porque: 'Todo time usa. Seus projetos no GitHub viram o seu portfólio.' },
      { competencia: 'react', porque: 'A biblioteca que aparece na maioria das vagas de front-end júnior.' },
    ],
  },
  {
    id: 'back-end',
    area: 'tecnologia',
    nome: 'Desenvolvimento back-end',
    resumo: 'Fazer o que roda por trás: regras do sistema, banco de dados e APIs.',
    cargos: ['Desenvolvedor(a) back-end júnior', 'Estágio em desenvolvimento'],
    etapas: [
      { competencia: 'logica', porque: 'A base de qualquer linguagem: sem ela, o resto vira decoreba.' },
      { competencia: 'python', porque: 'Uma linguagem fácil de começar e muito usada em back-end e automação.' },
      { competencia: 'poo', porque: 'Quase todo sistema de empresa é organizado em classes e objetos.' },
      { competencia: 'sql', porque: 'Todo sistema guarda dados. Saber consultar é pedido em quase toda vaga.' },
      { competencia: 'apis', porque: 'O back-end conversa com o site e o app por APIs. É o dia a dia da vaga.' },
      { competencia: 'git', porque: 'Todo time usa. Seus projetos no GitHub viram o seu portfólio.' },
      { competencia: 'linux', porque: 'Os servidores rodam Linux: publicar e investigar erro passa pelo terminal.' },
    ],
  },
  {
    id: 'dados',
    area: 'tecnologia',
    nome: 'Análise de dados',
    resumo: 'Transformar planilhas e bancos em respostas para a empresa decidir.',
    cargos: ['Analista de dados júnior', 'Assistente de BI', 'Estágio em dados'],
    etapas: [
      { competencia: 'excel', porque: 'A porta de entrada: quase toda área usa, e muitas vagas de dados começam por ele.' },
      { competencia: 'logica', porque: 'Ajuda a montar fórmulas e consultas sem se perder.' },
      { competencia: 'sql', porque: 'A habilidade mais pedida em vagas de dados: é como se tira a informação do banco.' },
      { competencia: 'power-bi', porque: 'É onde a análise vira painel. Muito pedido em vagas de BI.' },
      { competencia: 'python', porque: 'Para ir além da planilha: automatizar e tratar bases grandes.' },
    ],
  },
  {
    id: 'suporte-infra',
    area: 'tecnologia',
    nome: 'Suporte e infraestrutura',
    resumo: 'Manter computadores, rede e acessos funcionando. Costuma ser a entrada mais rápida em TI.',
    cargos: ['Técnico(a) de suporte N1', 'Help desk', 'Analista de infraestrutura júnior'],
    etapas: [
      { competencia: 'suporte', porque: 'O trabalho do N1: atender bem e resolver problemas de computador.' },
      { competencia: 'redes', porque: 'Metade dos chamados é "sem internet". Entender IP e DNS resolve a maioria.' },
      { competencia: 'seguranca', porque: 'O suporte é a primeira barreira contra golpe e vazamento na empresa.' },
      { competencia: 'linux', porque: 'Abre o caminho para infraestrutura e servidores, o próximo passo depois do N1.' },
    ],
  },
];

/* Para fechar qualquer trilha: preparar a candidatura. Não têm prova (não são competência técnica). */
const CEV = 'Curso em Vídeo (Gustavo Guanabara)';
export const EXTRAS_DA_TRILHA: Curso[] = [
  { id: 'x-jornada-emprego', competencia: 'carreira', titulo: 'Jornada do Emprego', fonte: CEV, url: 'https://www.cursoemvideo.com/curso/jornada-do-emprego/' },
  {
    id: 'x-ingles-1',
    competencia: 'carreira',
    titulo: 'Inglês para Iniciantes, Módulo 01',
    fonte: CEV,
    url: 'https://www.cursoemvideo.com/curso/curso-de-ingles-para-iniciantes-modulo-1-beginners-gratis-e-completo/',
    horas: 20,
  },
];

export const trilha = (id: string) => TRILHAS.find(t => t.id === id);
