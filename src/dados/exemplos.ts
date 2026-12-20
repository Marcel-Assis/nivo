/* Os dados de exemplo da primeira versão (área: tecnologia, decisão do Marcel em 20/12/2026).
   As vagas são FICTÍCIAS (empresas de exemplo) e aparecem com o selo "Vaga de exemplo": servem para testar o fluxo
   vaga → cursos → prova → candidatura. Os cursos apontam para catálogos gratuitos reais; o catálogo curado (com o curso
   exato e os termos de uso de cada fonte conferidos) é um dos próximos passos da visão geral.
   A prova é ligada à COMPETÊNCIA, não ao curso: se um link sair do ar, a prova continua valendo. */

export type Area = { id: string; nome: string; ativa: boolean };

import COLETA from './vagas-coletadas.json';

export type Competencia = {
  id: string;
  area: string;
  nome: string;
  resumo: string;
};

export type Curso = {
  id: string;
  competencia: string;
  titulo: string;
  fonte: string;
  url: string;
  horas?: number; // só quando a fonte informa
};

export type Questao = {
  id: string;
  competencia: string;
  enunciado: string;
  opcoes: string[];
  certa: number;
};

export type Contrato = 'CLT' | 'PJ' | 'Estágio' | 'Aprendiz';

export type Vaga = {
  id: string;
  area: string;
  titulo: string;
  empresa: string;
  endereco?: string; // as vagas coletadas nem sempre trazem: aparece "Endereço não informado pela fonte"
  bairro?: string;
  cidade: string;
  modelo: 'Presencial' | 'Híbrido' | 'Remoto';
  salario: [number, number] | null; // null só em vaga externa: a empresa não informou (o site avisa)
  contrato: Contrato;
  descricao: string;
  /* nivo: publicada no Nivo, a empresa escolhe as competências e a candidatura só libera com as provas.
     externa: trazida pelo bot de outro site; as competências são só sugestão do Nivo e a candidatura é na vaga original. */
  origem: 'nivo' | 'externa';
  exige: string[]; // ids de competência (na externa, sugeridas pelo Nivo a partir do texto)
  exemplo?: true;
  fonte?: string; // de onde o bot trouxe (bot/coletar.mjs)
  url?: string; // a vaga original: a candidatura é feita lá
  publicada?: string;
};

/* O Nivo é para várias áreas (Marcel, 20/12/2026); por enquanto só tecnologia tem conteúdo. Área nova: ativa: true e as
   competências, cursos, questões e vagas com area igual ao id. */
export const AREAS: Area[] = [
  { id: 'tecnologia', nome: 'Tecnologia', ativa: true },
  { id: 'mecanica', nome: 'Mecânica', ativa: false },
  { id: 'administrativo', nome: 'Administrativo', ativa: false },
  { id: 'logistica', nome: 'Logística', ativa: false },
  { id: 'saude', nome: 'Saúde', ativa: false },
];

export const COMPETENCIAS: Competencia[] = [
  { id: 'logica', area: 'tecnologia', nome: 'Lógica de programação', resumo: 'Variáveis, condições, repetições e como quebrar um problema em passos.' },
  { id: 'html-css', area: 'tecnologia', nome: 'HTML e CSS', resumo: 'Montar e estilizar páginas que funcionam no celular.' },
  { id: 'javascript', area: 'tecnologia', nome: 'JavaScript', resumo: 'Dar comportamento à página: eventos, funções e dados.' },
  { id: 'sql', area: 'tecnologia', nome: 'SQL', resumo: 'Consultar e organizar dados em bancos relacionais.' },
  { id: 'python', area: 'tecnologia', nome: 'Python', resumo: 'A linguagem mais usada para começar: variáveis, condições, laços e funções.' },
  { id: 'git', area: 'tecnologia', nome: 'Git', resumo: 'Versionar o código e trabalhar em equipe.' },
  { id: 'suporte', area: 'tecnologia', nome: 'Suporte técnico', resumo: 'Atender o usuário, diagnosticar e resolver problemas de computador e rede.' },
];

export const CURSOS: Curso[] = [
  { id: 'c-logica-cev', competencia: 'logica', titulo: 'Algoritmos e Lógica de Programação', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/curso-de-algoritmo/' },
  { id: 'c-logica-ev', competencia: 'logica', titulo: 'Catálogo de cursos de TI', fonte: 'Escola Virtual Fundação Bradesco', url: 'https://www.ev.org.br' },
  { id: 'c-html-cev', competencia: 'html-css', titulo: 'HTML5 e CSS3, Módulo 1 de 5', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/html5-css3-modulo1/', horas: 40 },
  { id: 'c-html-mdn', competencia: 'html-css', titulo: 'Aprenda desenvolvimento web', fonte: 'MDN (Mozilla)', url: 'https://developer.mozilla.org/pt-BR/docs/Learn' },
  { id: 'c-js-cev', competencia: 'javascript', titulo: 'JavaScript', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/javascript/', horas: 40 },
  { id: 'c-js-fcc', competencia: 'javascript', titulo: 'Catálogo de JavaScript', fonte: 'freeCodeCamp', url: 'https://www.freecodecamp.org/portuguese/learn' },
  { id: 'c-py-cev', competencia: 'python', titulo: 'Python 3, Mundo 1', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/python-3-mundo-1/' },
  { id: 'c-sql-cev', competencia: 'sql', titulo: 'MySQL', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/mysql/', horas: 40 },
  { id: 'c-sql-ms', competencia: 'sql', titulo: 'Catálogo de dados e SQL', fonte: 'Microsoft Learn', url: 'https://learn.microsoft.com/pt-br/training/' },
  { id: 'c-git-cev', competencia: 'git', titulo: 'Git e GitHub', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/curso-de-git-e-github/' },
  { id: 'c-git-book', competencia: 'git', titulo: 'Pro Git (livro em português)', fonte: 'git-scm.com', url: 'https://git-scm.com/book/pt-br/v2' },
  { id: 'c-suporte-hw', competencia: 'suporte', titulo: 'Hardware', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/hardware/', horas: 20 },
  { id: 'c-suporte-redes', competencia: 'suporte', titulo: 'Redes de Computadores', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/redes-de-computadores/', horas: 20 },
];

/* Banco de questões por competência; a prova sorteia PERGUNTAS_POR_PROVA delas. */
export const QUESTOES: Questao[] = [
  // lógica
  { id: 'l1', competencia: 'logica', enunciado: 'Qual estrutura repete um bloco enquanto uma condição for verdadeira?', opcoes: ['if', 'while', 'return', 'const'], certa: 1 },
  { id: 'l2', competencia: 'logica', enunciado: 'Se x = 7, qual o resultado de x % 2?', opcoes: ['3', '3,5', '1', '0'], certa: 2 },
  { id: 'l3', competencia: 'logica', enunciado: 'O que é uma variável?', opcoes: ['Um erro do programa', 'Um nome que guarda um valor', 'Um tipo de computador', 'Uma linha em branco'], certa: 1 },
  { id: 'l4', competencia: 'logica', enunciado: 'A condição (idade >= 18 E tem_cnh) é verdadeira para quem tem 17 anos e CNH?', opcoes: ['Sim', 'Não', 'Depende da cidade', 'Só aos domingos'], certa: 1 },
  { id: 'l5', competencia: 'logica', enunciado: 'Quantas vezes o laço "para i de 1 até 5" executa?', opcoes: ['4', '5', '6', 'Infinitas'], certa: 1 },
  { id: 'l6', competencia: 'logica', enunciado: 'Para achar o maior número de uma lista, o mais simples é:', opcoes: ['Ordenar ao contrário e apagar tudo', 'Percorrer guardando o maior visto até agora', 'Somar todos', 'Pegar sempre o primeiro'], certa: 1 },
  // html-css
  { id: 'h1', competencia: 'html-css', enunciado: 'Qual tag cria um link?', opcoes: ['<link>', '<a>', '<href>', '<url>'], certa: 1 },
  { id: 'h2', competencia: 'html-css', enunciado: 'Qual propriedade do CSS muda a cor do texto?', opcoes: ['font-color', 'text-color', 'color', 'background'], certa: 2 },
  { id: 'h3', competencia: 'html-css', enunciado: 'Para a página se ajustar ao celular, usamos:', opcoes: ['Media queries', 'Tabelas', 'Imagens maiores', '<marquee>'], certa: 0 },
  { id: 'h4', competencia: 'html-css', enunciado: 'Qual seletor pega o elemento com id="topo"?', opcoes: ['.topo', '#topo', 'topo', '*topo'], certa: 1 },
  { id: 'h5', competencia: 'html-css', enunciado: 'display: flex serve para:', opcoes: ['Esconder o elemento', 'Organizar filhos em linha ou coluna', 'Mudar a fonte', 'Criar animação'], certa: 1 },
  { id: 'h6', competencia: 'html-css', enunciado: 'Qual atributo descreve uma imagem para leitores de tela?', opcoes: ['title', 'src', 'alt', 'name'], certa: 2 },
  // javascript
  { id: 'j1', competencia: 'javascript', enunciado: 'Qual o resultado de "2" + 2 em JavaScript?', opcoes: ['4', '"22"', 'Erro', 'undefined'], certa: 1 },
  { id: 'j2', competencia: 'javascript', enunciado: 'Qual declara uma variável que não pode ser reatribuída?', opcoes: ['var', 'let', 'const', 'fixed'], certa: 2 },
  { id: 'j3', competencia: 'javascript', enunciado: 'Qual método adiciona um item ao fim de um array?', opcoes: ['push', 'pop', 'shift', 'slice'], certa: 0 },
  { id: 'j4', competencia: 'javascript', enunciado: '[1, 2, 3].map(n => n * 2) resulta em:', opcoes: ['[1, 2, 3]', '[2, 4, 6]', '12', '[3, 2, 1]'], certa: 1 },
  { id: 'j5', competencia: 'javascript', enunciado: 'Para reagir ao clique num botão, usamos:', opcoes: ['addEventListener("click", …)', 'onLoad()', 'console.log', 'setTimeout'], certa: 0 },
  { id: 'j6', competencia: 'javascript', enunciado: 'O que "await" faz?', opcoes: ['Para o programa inteiro', 'Espera uma Promise terminar dentro de uma função async', 'Cria um laço', 'Apaga a variável'], certa: 1 },
  // sql
  { id: 's1', competencia: 'sql', enunciado: 'Qual comando lê dados de uma tabela?', opcoes: ['GET', 'SELECT', 'READ', 'OPEN'], certa: 1 },
  { id: 's2', competencia: 'sql', enunciado: 'Qual cláusula filtra as linhas?', opcoes: ['WHERE', 'ORDER BY', 'GROUP', 'FROM'], certa: 0 },
  { id: 's3', competencia: 'sql', enunciado: 'COUNT(*) devolve:', opcoes: ['A soma', 'O número de linhas', 'A maior linha', 'O nome das colunas'], certa: 1 },
  { id: 's4', competencia: 'sql', enunciado: 'Para juntar pedidos com os clientes deles, usamos:', opcoes: ['JOIN', 'UNION ALL sempre', 'DROP', 'LIMIT'], certa: 0 },
  { id: 's5', competencia: 'sql', enunciado: 'ORDER BY preco DESC ordena:', opcoes: ['Do mais barato ao mais caro', 'Do mais caro ao mais barato', 'Por nome', 'Aleatório'], certa: 1 },
  { id: 's6', competencia: 'sql', enunciado: 'Uma chave primária:', opcoes: ['Pode repetir', 'Identifica cada linha de forma única', 'É sempre texto', 'É opcional em toda linha'], certa: 1 },
  // python
  { id: 'y1', competencia: 'python', enunciado: 'O que print("Olá") faz em Python?', opcoes: ['Lê um valor do teclado', 'Mostra Olá na tela', 'Cria uma variável', 'Apaga a tela'], certa: 1 },
  { id: 'y2', competencia: 'python', enunciado: 'Qual o tipo de input() em Python 3?', opcoes: ['int', 'float', 'str', 'bool'], certa: 2 },
  { id: 'y3', competencia: 'python', enunciado: 'Qual o resultado de 7 // 2?', opcoes: ['3,5', '3', '4', '1'], certa: 1 },
  { id: 'y4', competencia: 'python', enunciado: 'Como o Python marca o bloco de um if?', opcoes: ['Com chaves { }', 'Com a indentação (recuo)', 'Com end', 'Com ponto e vírgula'], certa: 1 },
  { id: 'y5', competencia: 'python', enunciado: 'for i in range(3) repete com i igual a:', opcoes: ['1, 2, 3', '0, 1, 2', '0, 1, 2, 3', '3 vezes o mesmo valor'], certa: 1 },
  { id: 'y6', competencia: 'python', enunciado: 'Qual estrutura guarda pares chave e valor?', opcoes: ['list', 'tuple', 'dict', 'set'], certa: 2 },
  // git
  { id: 'g1', competencia: 'git', enunciado: 'Qual comando grava as mudanças preparadas no histórico?', opcoes: ['git push', 'git commit', 'git add', 'git log'], certa: 1 },
  { id: 'g2', competencia: 'git', enunciado: 'git add serve para:', opcoes: ['Preparar arquivos para o próximo commit', 'Enviar ao GitHub', 'Criar um repositório', 'Apagar arquivos'], certa: 0 },
  { id: 'g3', competencia: 'git', enunciado: 'Uma branch é:', opcoes: ['Um servidor', 'Uma linha de trabalho separada', 'Um arquivo de senha', 'Um erro'], certa: 1 },
  { id: 'g4', competencia: 'git', enunciado: 'Para trazer as mudanças do repositório remoto:', opcoes: ['git pull', 'git init', 'git stash', 'git tag'], certa: 0 },
  { id: 'g5', competencia: 'git', enunciado: 'Um conflito de merge acontece quando:', opcoes: ['A internet cai', 'Duas mudanças alteram as mesmas linhas', 'O commit é grande', 'Falta README'], certa: 1 },
  { id: 'g6', competencia: 'git', enunciado: 'git status mostra:', opcoes: ['O que mudou e o que está preparado', 'A senha', 'Os colaboradores', 'O tamanho do disco'], certa: 0 },
  // suporte
  { id: 'p1', competencia: 'suporte', enunciado: 'O computador não acessa a internet, mas outros da rede acessam. Primeiro passo:', opcoes: ['Formatar', 'Conferir cabo/Wi-Fi e o IP da máquina', 'Trocar o roteador', 'Ligar para a operadora'], certa: 1 },
  { id: 'p2', competencia: 'suporte', enunciado: 'Qual a função do DNS?', opcoes: ['Guardar arquivos', 'Traduzir nomes de sites em endereços IP', 'Proteger contra vírus', 'Aumentar a velocidade'], certa: 1 },
  { id: 'p3', competencia: 'suporte', enunciado: 'Memória RAM serve para:', opcoes: ['Guardar arquivos para sempre', 'Guardar dados enquanto os programas rodam', 'Ligar o monitor', 'Conectar à rede'], certa: 1 },
  { id: 'p4', competencia: 'suporte', enunciado: 'Ao atender um usuário irritado, o melhor é:', opcoes: ['Interromper', 'Ouvir, confirmar o problema e dizer o próximo passo', 'Encerrar o chamado', 'Usar termos técnicos'], certa: 1 },
  { id: 'p5', competencia: 'suporte', enunciado: 'Um e-mail pede sua senha "para manutenção". Isso é:', opcoes: ['Normal', 'Provável phishing: não responder e avisar', 'Obrigatório', 'Um backup'], certa: 1 },
  { id: 'p6', competencia: 'suporte', enunciado: 'ping 8.8.8.8 responde, mas sites por nome não abrem. Provável causa:', opcoes: ['DNS', 'Placa de vídeo', 'Teclado', 'Monitor'], certa: 0 },
];

const EXEMPLOS: Vaga[] = [
  {
    id: 'v1', area: 'tecnologia', origem: 'nivo', titulo: 'Desenvolvedor(a) front-end júnior', empresa: 'Empresa de exemplo A', endereco: 'Av. Paulista, 1000',
    bairro: 'Bela Vista', cidade: 'São Paulo, SP', modelo: 'Híbrido', salario: [3200, 4200], contrato: 'CLT',
    descricao: 'Construir telas do site e do app junto com o time de produto.', exige: ['html-css', 'javascript', 'git'], exemplo: true,
  },
  {
    id: 'v2', area: 'tecnologia', origem: 'nivo', titulo: 'Estágio em desenvolvimento', empresa: 'Empresa de exemplo B', endereco: 'Rua da Consolação, 250',
    bairro: 'Consolação', cidade: 'São Paulo, SP', modelo: 'Presencial', salario: [1600, 1800], contrato: 'Estágio',
    descricao: 'Primeiro contato com código de verdade, com acompanhamento de um mentor.', exige: ['logica', 'html-css'], exemplo: true,
  },
  {
    id: 'v3', area: 'tecnologia', origem: 'nivo', titulo: 'Analista de dados júnior', empresa: 'Empresa de exemplo C', endereco: 'Rua XV de Novembro, 80',
    bairro: 'Centro', cidade: 'Curitiba, PR', modelo: 'Remoto', salario: [3800, 4800], contrato: 'CLT',
    descricao: 'Montar consultas e relatórios para as áreas de vendas e financeiro.', exige: ['logica', 'sql'], exemplo: true,
  },
  {
    id: 'v4', area: 'tecnologia', origem: 'nivo', titulo: 'Técnico(a) de suporte N1', empresa: 'Empresa de exemplo D', endereco: 'Av. Afonso Pena, 1500',
    bairro: 'Centro', cidade: 'Belo Horizonte, MG', modelo: 'Presencial', salario: [2100, 2500], contrato: 'CLT',
    descricao: 'Atender chamados de usuários, resolver problemas de computador, rede e acesso.', exige: ['suporte'], exemplo: true,
  },
];

/* As vagas do Nivo (por enquanto, as de exemplo) e as externas que o bot trouxe (npm run bot:vagas). */
const coletadas = ((COLETA.vagas ?? []) as Omit<Vaga, 'origem'>[]).map(v => ({ ...v, origem: 'externa' as const }));
export const VAGAS: Vaga[] = [...EXEMPLOS, ...coletadas];
export const VAGAS_NIVO = VAGAS.filter(v => v.origem === 'nivo');
export const VAGAS_EXTERNAS = VAGAS.filter(v => v.origem === 'externa');
export const COLETADO_EM: string | null = coletadas.length ? COLETA.coletadoEm : null;

export const PERGUNTAS_POR_PROVA = 5;
export const NOTA_PARA_PASSAR = 0.7; // 70%
export const TENTATIVAS_POR_DIA = 3;
export const ESPERA_ENTRE_TENTATIVAS_MIN = 10;

export const competencia = (id: string) => COMPETENCIAS.find(c => c.id === id);
export const vaga = (id: string) => VAGAS.find(v => v.id === id);
export const cursosDe = (id: string) => CURSOS.filter(c => c.competencia === id);
export const questoesDe = (id: string) => QUESTOES.filter(q => q.competencia === id);
