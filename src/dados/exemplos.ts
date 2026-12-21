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

export type Contrato = 'CLT' | 'PJ' | 'Estágio' | 'Aprendiz' | 'Temporário';

export type Vaga = {
  id: string;
  area: string;
  titulo: string;
  empresa: string;
  endereco?: string; // as vagas coletadas nem sempre trazem: aparece "Endereço não informado pela fonte"
  bairro?: string;
  cidade: string;
  cidades?: string[]; // cidades padronizadas (vaga externa), para o filtro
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
  nivelFonte?: string; // o que a fonte diz do nível, como as etiquetas do GitHub (src/dados/senioridade.ts)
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
  /* entraram com as trilhas (src/dados/trilhas.ts) */
  { id: 'react', area: 'tecnologia', nome: 'React', resumo: 'Montar telas com componentes, props e estado: a biblioteca mais pedida no front-end.' },
  { id: 'poo', area: 'tecnologia', nome: 'Orientação a objetos', resumo: 'Classes, objetos, herança e encapsulamento: como o código de back-end é organizado.' },
  { id: 'apis', area: 'tecnologia', nome: 'HTTP e APIs', resumo: 'Como o navegador conversa com o servidor: métodos, códigos de resposta e JSON.' },
  { id: 'linux', area: 'tecnologia', nome: 'Linux e terminal', resumo: 'Navegar, instalar e dar permissões pela linha de comando, onde rodam os servidores.' },
  { id: 'redes', area: 'tecnologia', nome: 'Redes e endereçamento IP', resumo: 'IP, máscara, gateway e DNS: configurar e achar o defeito numa rede.' },
  { id: 'seguranca', area: 'tecnologia', nome: 'Segurança da informação', resumo: 'Senhas, phishing, backup e os cuidados básicos para proteger a empresa.' },
  { id: 'excel', area: 'tecnologia', nome: 'Excel', resumo: 'Fórmulas, PROCV, filtros e tabelas dinâmicas: a primeira ferramenta de quem trabalha com dados.' },
  { id: 'power-bi', area: 'tecnologia', nome: 'Power BI', resumo: 'Tratar os dados e montar painéis e relatórios que a empresa entende.' },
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
  { id: 'c-suporte-redes', competencia: 'suporte', titulo: 'Redes de Computadores', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/redes-de-computadores/', horas: 20 },  /* entraram com as trilhas; links conferidos em 20/12/2026 no catálogo de cada fonte */
  { id: 'c-py2-cev', competencia: 'python', titulo: 'Python 3, Mundo 2', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/python-3-mundo-2/', horas: 40 },
  { id: 'c-py3-cev', competencia: 'python', titulo: 'Python 3, Mundo 3', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/python-3-mundo-3/', horas: 40 },
  { id: 'c-react-doc', competencia: 'react', titulo: 'Aprenda React (documentação oficial em português)', fonte: 'react.dev', url: 'https://pt-br.react.dev/learn' },
  { id: 'c-react-mdn', competencia: 'react', titulo: 'Começando com React', fonte: 'MDN (Mozilla)', url: 'https://developer.mozilla.org/pt-BR/docs/Learn_web_development/Core/Frameworks_libraries/React_getting_started' },
  { id: 'c-poo-java', competencia: 'poo', titulo: 'Java POO', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/java-poo/', horas: 40 },
  { id: 'c-poo-php', competencia: 'poo', titulo: 'PHP POO', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/php-poo/', horas: 40 },
  { id: 'c-apis-http', competencia: 'apis', titulo: 'Uma visão geral do HTTP', fonte: 'MDN (Mozilla)', url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Guides/Overview' },
  { id: 'c-apis-servidor', competencia: 'apis', titulo: 'O que é um servidor web', fonte: 'MDN (Mozilla)', url: 'https://developer.mozilla.org/pt-BR/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_web_server' },
  { id: 'c-linux-cev', competencia: 'linux', titulo: 'Linux', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/linux/', horas: 40 },
  { id: 'c-redes-pratico', competencia: 'redes', titulo: 'Curso Prático de Redes de Computadores e Internet', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/curso-pratico-de-redes-de-computadores-e-internet-20-horas/', horas: 20 },
  { id: 'c-redes-ipv4', competencia: 'redes', titulo: 'Endereçamento IPv4', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/curso-de-enderecamento-ipv4-20-horas/', horas: 20 },
  { id: 'c-seg-0', competencia: 'seguranca', titulo: 'Segurança da Informação, Módulo 00', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/seguranca-da-informacao-modulo-00/', horas: 20 },
  { id: 'c-seg-1', competencia: 'seguranca', titulo: 'Segurança da Informação, Módulo 01', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/seguranca-da-informacao-modulo-01-20-horas/', horas: 20 },
  { id: 'c-excel-cev', competencia: 'excel', titulo: 'Excel', fonte: 'Curso em Vídeo (Gustavo Guanabara)', url: 'https://www.cursoemvideo.com/curso/excell/', horas: 40 },
  { id: 'c-pbi-intro', competencia: 'power-bi', titulo: 'Introdução ao Power BI', fonte: 'Microsoft Learn', url: 'https://learn.microsoft.com/pt-br/training/paths/get-started-power-bi/' },
  { id: 'c-pbi-dados', competencia: 'power-bi', titulo: 'Introdução à análise de dados da Microsoft', fonte: 'Microsoft Learn', url: 'https://learn.microsoft.com/pt-br/training/paths/data-analytics-microsoft/' },
];

/* Banco de questões por competência (15 nas primeiras, 8 nas que vieram com as trilhas); a prova sorteia PERGUNTAS_POR_PROVA delas e embaralha as opções. */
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
  // mais lógica
  { id: 'l7', competencia: 'logica', enunciado: 'Qual o valor de x depois de: x = 3; x = x + 2; x = x * 2?', opcoes: ['10', '8', '7', '5'], certa: 0 },
  { id: 'l8', competencia: 'logica', enunciado: 'A expressão (verdadeiro OU falso) resulta em:', opcoes: ['Verdadeiro', 'Falso', 'Erro', 'Nulo'], certa: 0 },
  { id: 'l9', competencia: 'logica', enunciado: 'Um algoritmo é:', opcoes: ['Uma sequência finita de passos para resolver um problema', 'Um tipo de computador', 'Uma linguagem só de matemática', 'Um vírus'], certa: 0 },
  { id: 'l10', competencia: 'logica', enunciado: 'NÃO (5 > 3) resulta em:', opcoes: ['Verdadeiro', 'Falso', '2', '8'], certa: 1 },
  { id: 'l11', competencia: 'logica', enunciado: 'Para trocar os valores de a e b, o caminho clássico é:', opcoes: ['a = b; b = a', 'Usar uma variável auxiliar', 'Apagar as duas', 'Somar e pronto'], certa: 1 },
  { id: 'l12', competencia: 'logica', enunciado: 'Um vetor (array) com 5 elementos, começando no índice 0, tem o último no índice:', opcoes: ['5', '4', '6', '0'], certa: 1 },
  { id: 'l13', competencia: 'logica', enunciado: 'Uma função serve principalmente para:', opcoes: ['Deixar o código mais lento', 'Agrupar passos que se repetem e dar um nome a eles', 'Desligar o programa', 'Guardar senhas'], certa: 1 },
  { id: 'l14', competencia: 'logica', enunciado: 'O laço "enquanto x < 10" com x começando em 0 e sem nunca mudar x:', opcoes: ['Roda 10 vezes', 'Não roda', 'Roda para sempre', 'Roda 1 vez'], certa: 2 },
  { id: 'l15', competencia: 'logica', enunciado: 'A média de 4, 6 e 8 é:', opcoes: ['18', '6', '9', '5'], certa: 1 },
  // mais html-css
  { id: 'h7', competencia: 'html-css', enunciado: 'Qual tag é usada para o título principal da página?', opcoes: ['<head>', '<h1>', '<title1>', '<p>'], certa: 1 },
  { id: 'h8', competencia: 'html-css', enunciado: 'No CSS, margin é o espaço:', opcoes: ['Dentro da borda', 'Fora da borda do elemento', 'Entre letras', 'Do texto ao fundo'], certa: 1 },
  { id: 'h9', competencia: 'html-css', enunciado: 'Qual seletor pega todos os elementos com class="botao"?', opcoes: ['#botao', '.botao', 'botao', '@botao'], certa: 1 },
  { id: 'h10', competencia: 'html-css', enunciado: 'Qual tag cria uma lista com marcadores (sem números)?', opcoes: ['<ol>', '<ul>', '<li>', '<list>'], certa: 1 },
  { id: 'h11', competencia: 'html-css', enunciado: 'Para um campo de formulário de e-mail, o melhor é:', opcoes: ['<input type="email">', '<input type="text-email">', '<email>', '<textarea email>'], certa: 0 },
  { id: 'h12', competencia: 'html-css', enunciado: 'Qual tag liga um arquivo CSS externo?', opcoes: ['<style src>', '<link rel="stylesheet">', '<css>', '<script>'], certa: 1 },
  { id: 'h13', competencia: 'html-css', enunciado: 'Se duas regras CSS conflitam com o mesmo peso, vale:', opcoes: ['A primeira', 'A última', 'Nenhuma', 'A mais curta'], certa: 1 },
  { id: 'h14', competencia: 'html-css', enunciado: 'Qual tag é semântica para o rodapé?', opcoes: ['<bottom>', '<footer>', '<end>', '<div class="fim">'], certa: 1 },
  { id: 'h15', competencia: 'html-css', enunciado: 'padding é o espaço:', opcoes: ['Entre a borda e o conteúdo', 'Fora da borda', 'Entre duas páginas', 'Do cabeçalho'], certa: 0 },
  // mais javascript
  { id: 'j7', competencia: 'javascript', enunciado: 'Qual o resultado de 3 === "3"?', opcoes: ['true', 'false', 'Erro', '"33"'], certa: 1 },
  { id: 'j8', competencia: 'javascript', enunciado: '[1, 2, 3, 4].filter(n => n > 2) resulta em:', opcoes: ['[3, 4]', '[1, 2]', '2', 'true'], certa: 0 },
  { id: 'j9', competencia: 'javascript', enunciado: 'typeof null em JavaScript é:', opcoes: ['"null"', '"object"', '"undefined"', '"number"'], certa: 1 },
  { id: 'j10', competencia: 'javascript', enunciado: 'Como se acessa a propriedade nome de const p = { nome: "Ana" }?', opcoes: ['p->nome', 'p.nome', 'p::nome', 'nome(p)'], certa: 1 },
  { id: 'j11', competencia: 'javascript', enunciado: 'JSON.parse serve para:', opcoes: ['Transformar texto JSON em objeto', 'Transformar objeto em texto', 'Baixar um arquivo', 'Validar senha'], certa: 0 },
  { id: 'j12', competencia: 'javascript', enunciado: 'fetch("/api") devolve:', opcoes: ['Os dados na hora', 'Uma Promise', 'Uma string', 'Nada'], certa: 1 },
  { id: 'j13', competencia: 'javascript', enunciado: 'Uma template string usa:', opcoes: ['Aspas simples', 'Crases, como `Olá ${nome}`', 'Colchetes', 'Parênteses'], certa: 1 },
  { id: 'j14', competencia: 'javascript', enunciado: 'Qual o tamanho de [5, 6, 7]?', opcoes: ['[5, 6, 7].size', '[5, 6, 7].length, que é 3', '[5, 6, 7].count, que é 3', '7'], certa: 1 },
  { id: 'j15', competencia: 'javascript', enunciado: 'let dentro de um bloco { } fica visível:', opcoes: ['Em todo o arquivo', 'Só dentro do bloco', 'Em outras abas', 'Só depois do bloco'], certa: 1 },
  // mais sql
  { id: 's7', competencia: 'sql', enunciado: 'Qual comando insere uma linha nova?', opcoes: ['ADD', 'INSERT INTO', 'PUT', 'NEW'], certa: 1 },
  { id: 's8', competencia: 'sql', enunciado: 'UPDATE sem WHERE:', opcoes: ['Não faz nada', 'Altera todas as linhas da tabela', 'Altera só a primeira', 'Dá erro sempre'], certa: 1 },
  { id: 's9', competencia: 'sql', enunciado: 'GROUP BY cidade com COUNT(*) mostra:', opcoes: ['Quantas linhas há por cidade', 'As cidades em ordem', 'Só a primeira cidade', 'A soma dos IDs'], certa: 0 },
  { id: 's10', competencia: 'sql', enunciado: 'Para achar nomes que começam com "Ma", usamos:', opcoes: ["nome = 'Ma'", "nome LIKE 'Ma%'", "nome IN 'Ma'", "nome START 'Ma'"], certa: 1 },
  { id: 's11', competencia: 'sql', enunciado: 'Uma chave estrangeira:', opcoes: ['Liga uma linha a outra tabela', 'É uma senha', 'Apaga dados', 'É sempre única na tabela'], certa: 0 },
  { id: 's12', competencia: 'sql', enunciado: 'Para testar se um campo está vazio (nulo), usamos:', opcoes: ['campo = NULL', 'campo IS NULL', "campo = ''", 'campo NULL()'], certa: 1 },
  { id: 's13', competencia: 'sql', enunciado: 'LEFT JOIN traz:', opcoes: ['Só as linhas que casam nas duas tabelas', 'Todas da tabela da esquerda, casando ou não', 'Só a tabela da direita', 'Nada'], certa: 1 },
  { id: 's14', competencia: 'sql', enunciado: 'HAVING é usado para filtrar:', opcoes: ['Linhas antes de agrupar', 'Grupos depois do GROUP BY', 'Colunas', 'Tabelas'], certa: 1 },
  { id: 's15', competencia: 'sql', enunciado: 'SELECT DISTINCT cidade mostra:', opcoes: ['Cada cidade uma vez só', 'Todas, repetidas', 'A maior cidade', 'Nenhuma'], certa: 0 },
  // mais python
  { id: 'y7', competencia: 'python', enunciado: 'Qual o resultado de len("nivo")?', opcoes: ['3', '4', '5', 'Erro'], certa: 1 },
  { id: 'y8', competencia: 'python', enunciado: 'lista = [1, 2, 3]; lista.append(4) deixa a lista:', opcoes: ['[4, 1, 2, 3]', '[1, 2, 3, 4]', '[1, 2, 3]', '[5]'], certa: 1 },
  { id: 'y9', competencia: 'python', enunciado: 'Como se define uma função em Python?', opcoes: ['function f():', 'def f():', 'fun f():', 'f = def()'], certa: 1 },
  { id: 'y10', competencia: 'python', enunciado: 'int("10") + 5 resulta em:', opcoes: ['"105"', '15', 'Erro', '10'], certa: 1 },
  { id: 'y11', competencia: 'python', enunciado: 'Qual operador testa se dois valores são iguais?', opcoes: ['=', '==', '===', ':='], certa: 1 },
  { id: 'y12', competencia: 'python', enunciado: '"Python"[0] devolve:', opcoes: ['"P"', '"y"', '"n"', 'Erro'], certa: 0 },
  { id: 'y13', competencia: 'python', enunciado: 'Para tratar um erro sem o programa parar, usamos:', opcoes: ['if/else', 'try/except', 'for/in', 'def/return'], certa: 1 },
  { id: 'y14', competencia: 'python', enunciado: 'elif em Python significa:', opcoes: ['Fim do if', 'Senão, se', 'Laço', 'Importar'], certa: 1 },
  { id: 'y15', competencia: 'python', enunciado: 'Para usar um módulo como math, escrevemos:', opcoes: ['include math', 'import math', 'using math', 'require math'], certa: 1 },
  // mais git
  { id: 'g7', competencia: 'git', enunciado: 'git clone serve para:', opcoes: ['Copiar um repositório remoto para o seu computador', 'Apagar o repositório', 'Criar uma branch', 'Desfazer um commit'], certa: 0 },
  { id: 'g8', competencia: 'git', enunciado: 'git push envia:', opcoes: ['Seus commits para o repositório remoto', 'Arquivos para a lixeira', 'Um e-mail', 'O README'], certa: 0 },
  { id: 'g9', competencia: 'git', enunciado: 'O arquivo .gitignore serve para:', opcoes: ['Listar o que o Git não deve versionar', 'Guardar senhas', 'Ignorar conflitos', 'Esconder o repositório'], certa: 0 },
  { id: 'g10', competencia: 'git', enunciado: 'Para criar uma branch nova e ir para ela:', opcoes: ['git switch -c nome', 'git init nome', 'git push nome', 'git log nome'], certa: 0 },
  { id: 'g11', competencia: 'git', enunciado: 'Um pull request (PR) no GitHub é:', opcoes: ['Um pedido para revisar e juntar mudanças', 'Um download', 'Um backup automático', 'Um tipo de erro'], certa: 0 },
  { id: 'g12', competencia: 'git', enunciado: 'git log mostra:', opcoes: ['O histórico de commits', 'Os arquivos ignorados', 'As senhas', 'A velocidade da rede'], certa: 0 },
  { id: 'g13', competencia: 'git', enunciado: 'Uma boa mensagem de commit:', opcoes: ['"mudanças"', 'Diz o que mudou e por quê, de forma curta', 'É sempre vazia', 'Repete o nome do arquivo'], certa: 1 },
  { id: 'g14', competencia: 'git', enunciado: 'git merge outra-branch faz:', opcoes: ['Junta as mudanças da outra branch na atual', 'Apaga a outra branch', 'Envia ao GitHub', 'Renomeia a branch'], certa: 0 },
  { id: 'g15', competencia: 'git', enunciado: 'git diff mostra:', opcoes: ['As linhas que mudaram e ainda não foram commitadas', 'Os commits de ontem', 'O dono do repositório', 'O tamanho do repositório'], certa: 0 },
  // mais suporte
  { id: 'p7', competencia: 'suporte', enunciado: 'O que é um endereço IP?', opcoes: ['O nome do usuário', 'Um número que identifica o aparelho na rede', 'A senha do Wi-Fi', 'O modelo do computador'], certa: 1 },
  { id: 'p8', competencia: 'suporte', enunciado: 'Um SSD comparado a um HD comum costuma ser:', opcoes: ['Mais lento', 'Mais rápido', 'Igual', 'Só para jogos'], certa: 1 },
  { id: 'p9', competencia: 'suporte', enunciado: 'Antes de formatar o computador de um usuário, é essencial:', opcoes: ['Fazer backup dos arquivos', 'Trocar o teclado', 'Desligar o monitor', 'Nada'], certa: 0 },
  { id: 'p10', competencia: 'suporte', enunciado: 'O DHCP serve para:', opcoes: ['Dar um IP automaticamente aos aparelhos da rede', 'Bloquear sites', 'Guardar e-mails', 'Imprimir'], certa: 0 },
  { id: 'p11', competencia: 'suporte', enunciado: 'Ao abrir um chamado, o mais importante a registrar é:', opcoes: ['O problema, quando começou e o que já foi tentado', 'Só o nome do usuário', 'A cor do computador', 'Nada'], certa: 0 },
  { id: 'p12', competencia: 'suporte', enunciado: 'A impressora de rede não imprime para ninguém. Um bom primeiro teste é:', opcoes: ['Reinstalar o Windows de todos', 'Ver se ela está ligada, na rede e sem papel preso', 'Comprar outra', 'Trocar o mouse'], certa: 1 },
  { id: 'p13', competencia: 'suporte', enunciado: 'Autenticação em dois fatores (2FA) serve para:', opcoes: ['Deixar o login mais seguro com uma segunda prova', 'Deixar a internet mais rápida', 'Fazer backup', 'Trocar a senha toda hora'], certa: 0 },
  { id: 'p14', competencia: 'suporte', enunciado: 'Qual cabo é o mais comum numa rede local com fio?', opcoes: ['HDMI', 'Cabo de rede (RJ45)', 'VGA', 'P2'], certa: 1 },
  { id: 'p15', competencia: 'suporte', enunciado: 'O computador está lento e o Gerenciador de Tarefas mostra 100% de memória. Provável causa:', opcoes: ['Programas demais abertos ou pouca RAM', 'Monitor velho', 'Teclado sujo', 'Cabo HDMI'], certa: 0 },
  /* competências das trilhas: 8 questões cada por enquanto (a prova sorteia 5) */
  // react
  { id: 'r1', competencia: 'react', enunciado: 'No React, um componente é:', opcoes: ['Uma função que devolve o que aparece na tela', 'Um arquivo CSS', 'Um banco de dados', 'Um servidor'], certa: 0 },
  { id: 'r2', competencia: 'react', enunciado: 'Props servem para:', opcoes: ['Guardar senha', 'Passar dados de um componente pai para um filho', 'Estilizar a página', 'Fazer deploy'], certa: 1 },
  { id: 'r3', competencia: 'react', enunciado: 'Qual hook guarda um valor que, ao mudar, redesenha o componente?', opcoes: ['useEffect', 'useState', 'useRef', 'useId'], certa: 1 },
  { id: 'r4', competencia: 'react', enunciado: 'JSX é:', opcoes: ['Uma sintaxe parecida com HTML dentro do JavaScript', 'Um banco de dados', 'Um tipo de imagem', 'Outra linguagem de servidor'], certa: 0 },
  { id: 'r5', competencia: 'react', enunciado: 'Ao listar itens com map, cada item precisa de:', opcoes: ['Uma prop key única', 'Um id no CSS', 'Um useEffect', 'Uma classe'], certa: 0 },
  { id: 'r6', competencia: 'react', enunciado: 'useEffect é usado para:', opcoes: ['Declarar uma variável', 'Rodar código depois de desenhar, como buscar dados', 'Criar rotas', 'Mudar a fonte'], certa: 1 },
  { id: 'r7', competencia: 'react', enunciado: 'Para reagir ao clique num botão no React, usamos:', opcoes: ['onclick="..." em texto', 'onClick={funcao}', 'addClick()', 'useClick'], certa: 1 },
  { id: 'r8', competencia: 'react', enunciado: 'Mudar o estado direto (estado.push(x)) em vez de usar a função set:', opcoes: ['É o jeito certo', 'Pode não redesenhar a tela', 'Deixa mais rápido', 'Apaga o componente'], certa: 1 },
  { id: 'r9', competencia: 'react', enunciado: 'Um custom hook (como useCarrinho) serve para:', opcoes: ['Reaproveitar lógica com estado entre componentes', 'Trocar o CSS da página', 'Criar um banco de dados', 'Substituir o HTML'], certa: 0 },
  { id: 'r10', competencia: 'react', enunciado: 'O array de dependências vazio em useEffect(() => {...}, []) faz o efeito rodar:', opcoes: ['Uma vez, quando o componente aparece', 'A cada letra digitada', 'Nunca', 'A cada segundo'], certa: 0 },
  { id: 'r11', competencia: 'react', enunciado: 'Um formulário controlado no React é aquele em que:', opcoes: ['O valor do campo vem do estado e muda pelo onChange', 'O campo não pode ser editado', 'O navegador guarda tudo sozinho', 'Não há botão de enviar'], certa: 0 },
  { id: 'r12', competencia: 'react', enunciado: 'Para mostrar algo só quando logado for verdadeiro, usa-se:', opcoes: ['{logado && <Painel />}', '{logado || <Painel />}', '<Painel if={logado} />', 'logado.map(<Painel />)'], certa: 0 },
  { id: 'r13', competencia: 'react', enunciado: 'O Context do React serve para:', opcoes: ['Passar um dado para vários componentes sem repassar props em cada nível', 'Guardar arquivos', 'Fazer deploy', 'Criar rotas no servidor'], certa: 0 },
  { id: 'r14', competencia: 'react', enunciado: 'Para o filho avisar o pai de algo, o comum é:', opcoes: ['O pai passa uma função por props e o filho a chama', 'O filho altera as props', 'Usar CSS', 'Recarregar a página'], certa: 0 },
  { id: 'r15', competencia: 'react', enunciado: 'Um Fragment (<>...</>) serve para:', opcoes: ['Agrupar elementos sem criar uma div a mais', 'Apagar componentes', 'Guardar estado', 'Importar imagens'], certa: 0 },
  // poo
  { id: 'o1', competencia: 'poo', enunciado: 'Uma classe é:', opcoes: ['Um molde para criar objetos', 'Uma variável numérica', 'Um laço', 'Um erro'], certa: 0 },
  { id: 'o2', competencia: 'poo', enunciado: 'Um objeto é:', opcoes: ['Um comentário', 'Uma instância criada a partir de uma classe', 'Um arquivo', 'Um banco'], certa: 1 },
  { id: 'o3', competencia: 'poo', enunciado: 'Herança permite que uma classe:', opcoes: ['Reaproveite atributos e métodos de outra', 'Apague outra classe', 'Rode mais rápido', 'Fique invisível'], certa: 0 },
  { id: 'o4', competencia: 'poo', enunciado: 'Encapsulamento é:', opcoes: ['Copiar código', 'Esconder os detalhes internos e expor só o necessário', 'Criar várias classes iguais', 'Usar só funções'], certa: 1 },
  { id: 'o5', competencia: 'poo', enunciado: 'Um método é:', opcoes: ['Uma ação (função) que pertence a uma classe', 'Um tipo de dado', 'Um comentário', 'Uma tabela'], certa: 0 },
  { id: 'o6', competencia: 'poo', enunciado: 'O construtor de uma classe roda:', opcoes: ['Quando o programa fecha', 'Quando o objeto é criado', 'A cada clique', 'Nunca'], certa: 1 },
  { id: 'o7', competencia: 'poo', enunciado: 'Um atributo private só pode ser acessado:', opcoes: ['De qualquer lugar', 'De dentro da própria classe', 'Pelo banco de dados', 'Pelo navegador'], certa: 1 },
  { id: 'o8', competencia: 'poo', enunciado: 'Polimorfismo é quando:', opcoes: ['Classes diferentes respondem ao mesmo método cada uma do seu jeito', 'Uma classe tem muitos atributos', 'O código não compila', 'Duas variáveis têm o mesmo nome'], certa: 0 },
  { id: 'o9', competencia: 'poo', enunciado: 'Composição é quando uma classe:', opcoes: ['Usa objetos de outras classes como partes dela', 'Herda de todas as classes', 'Não tem atributos', 'Só tem métodos estáticos'], certa: 0 },
  { id: 'o10', competencia: 'poo', enunciado: 'Uma interface define:', opcoes: ['O que uma classe deve fazer, sem dizer como', 'A cor da tela', 'Um banco de dados', 'Uma senha'], certa: 0 },
  { id: 'o11', competencia: 'poo', enunciado: 'Um método estático:', opcoes: ['Pertence à classe e não precisa de um objeto para ser chamado', 'Só roda uma vez na vida', 'Não pode ter parâmetros', 'Apaga o objeto'], certa: 0 },
  { id: 'o12', competencia: 'poo', enunciado: 'Sobrescrever (override) um método é:', opcoes: ['A classe filha redefinir um método herdado da mãe', 'Apagar o método', 'Chamar o método duas vezes', 'Mudar o nome da classe'], certa: 0 },
  { id: 'o13', competencia: 'poo', enunciado: 'Uma classe abstrata:', opcoes: ['Não pode ser instanciada direto e serve de base para outras', 'É a classe mais rápida', 'Não pode ter métodos', 'Só existe em CSS'], certa: 0 },
  { id: 'o14', competencia: 'poo', enunciado: 'Getters e setters servem para:', opcoes: ['Ler e alterar atributos de forma controlada', 'Desenhar a tela', 'Conectar ao banco', 'Compilar o código'], certa: 0 },
  { id: 'o15', competencia: 'poo', enunciado: 'Em new Carro(\'Fusca\'), a palavra new:', opcoes: ['Cria um objeto novo a partir da classe Carro', 'Apaga um carro', 'Importa um arquivo', 'Declara um laço'], certa: 0 },
  // apis
  { id: 'a1', competencia: 'apis', enunciado: 'Qual método HTTP é usado para buscar dados?', opcoes: ['GET', 'POST', 'DELETE', 'PATCH'], certa: 0 },
  { id: 'a2', competencia: 'apis', enunciado: 'Para criar um registro novo numa API, o comum é:', opcoes: ['GET', 'POST', 'HEAD', 'OPTIONS'], certa: 1 },
  { id: 'a3', competencia: 'apis', enunciado: 'O código 404 significa:', opcoes: ['Deu certo', 'Não encontrado', 'Erro no servidor', 'Sem permissão'], certa: 1 },
  { id: 'a4', competencia: 'apis', enunciado: 'O código 500 indica:', opcoes: ['Erro do lado do servidor', 'Erro de digitação do usuário', 'Sucesso', 'Redirecionamento'], certa: 0 },
  { id: 'a5', competencia: 'apis', enunciado: 'JSON é:', opcoes: ['Um formato de texto para trocar dados', 'Uma linguagem de banco', 'Um navegador', 'Um protocolo de e-mail'], certa: 0 },
  { id: 'a6', competencia: 'apis', enunciado: 'O código 401 costuma querer dizer:', opcoes: ['Falta se identificar (login ou token)', 'Página movida', 'Tudo certo', 'Servidor desligado'], certa: 0 },
  { id: 'a7', competencia: 'apis', enunciado: 'Numa API REST, /usuarios/42 aponta para:', opcoes: ['Todos os usuários', 'O usuário de id 42', '42 usuários', 'A página 42'], certa: 1 },
  { id: 'a8', competencia: 'apis', enunciado: 'O cabeçalho Content-Type: application/json avisa que:', opcoes: ['O corpo da mensagem está em JSON', 'A senha está certa', 'A página é HTML', 'O arquivo é uma imagem'], certa: 0 },
  { id: 'a9', competencia: 'apis', enunciado: 'Para apagar um recurso numa API REST, o método comum é:', opcoes: ['DELETE', 'GET', 'POST', 'HEAD'], certa: 0 },
  { id: 'a10', competencia: 'apis', enunciado: 'O código 201 indica:', opcoes: ['Recurso criado com sucesso', 'Não encontrado', 'Erro no servidor', 'Sem permissão'], certa: 0 },
  { id: 'a11', competencia: 'apis', enunciado: 'Em /produtos?categoria=livros, o trecho depois do ? é:', opcoes: ['Um parâmetro de consulta (query string)', 'O nome do servidor', 'A senha', 'Um comentário'], certa: 0 },
  { id: 'a12', competencia: 'apis', enunciado: 'O código 403 quer dizer:', opcoes: ['Você está identificado, mas não tem permissão', 'Deu tudo certo', 'O servidor caiu', 'O recurso foi criado'], certa: 0 },
  { id: 'a13', competencia: 'apis', enunciado: 'CORS é a regra do navegador que:', opcoes: ['Controla se um site pode chamar uma API de outro domínio', 'Criptografa o banco', 'Acelera a internet', 'Gera senhas'], certa: 0 },
  { id: 'a14', competencia: 'apis', enunciado: 'Para atualizar só um campo de um recurso, o método mais indicado é:', opcoes: ['PATCH', 'GET', 'DELETE', 'OPTIONS'], certa: 0 },
  { id: 'a15', competencia: 'apis', enunciado: 'Limitar quantas requisições cada cliente faz por minuto (rate limit) serve para:', opcoes: ['Proteger a API de abuso e sobrecarga', 'Deixar a API mais bonita', 'Apagar dados antigos', 'Trocar o formato para XML'], certa: 0 },
  // linux
  { id: 'x1', competencia: 'linux', enunciado: 'Qual comando lista os arquivos da pasta?', opcoes: ['ls', 'cd', 'rm', 'cat'], certa: 0 },
  { id: 'x2', competencia: 'linux', enunciado: 'cd /home serve para:', opcoes: ['Apagar /home', 'Entrar na pasta /home', 'Criar /home', 'Copiar /home'], certa: 1 },
  { id: 'x3', competencia: 'linux', enunciado: 'Qual comando mostra a pasta em que você está?', opcoes: ['pwd', 'whoami', 'ps', 'top'], certa: 0 },
  { id: 'x4', competencia: 'linux', enunciado: 'sudo serve para:', opcoes: ['Rodar um comando com permissão de administrador', 'Desligar a tela', 'Editar texto', 'Abrir o navegador'], certa: 0 },
  { id: 'x5', competencia: 'linux', enunciado: 'rm -r pasta:', opcoes: ['Renomeia a pasta', 'Apaga a pasta e tudo dentro dela', 'Mostra a pasta', 'Move a pasta'], certa: 1 },
  { id: 'x6', competencia: 'linux', enunciado: 'chmod muda:', opcoes: ['O dono do computador', 'As permissões de um arquivo', 'A senha do Wi-Fi', 'O nome do usuário'], certa: 1 },
  { id: 'x7', competencia: 'linux', enunciado: 'cat arquivo.txt:', opcoes: ['Mostra o conteúdo do arquivo', 'Apaga o arquivo', 'Compacta o arquivo', 'Cria uma pasta'], certa: 0 },
  { id: 'x8', competencia: 'linux', enunciado: 'No Ubuntu, para instalar um programa, usamos:', opcoes: ['apt install', 'get program', 'setup.exe', 'npm start'], certa: 0 },
  { id: 'x9', competencia: 'linux', enunciado: 'Para procurar um texto dentro de arquivos, usa-se:', opcoes: ['grep', 'mkdir', 'touch', 'cd'], certa: 0 },
  { id: 'x10', competencia: 'linux', enunciado: 'O comando que mostra os processos em tempo real é:', opcoes: ['top', 'cp', 'mv', 'echo'], certa: 0 },
  { id: 'x11', competencia: 'linux', enunciado: 'mkdir projetos:', opcoes: ['Cria a pasta projetos', 'Apaga a pasta projetos', 'Entra na pasta projetos', 'Lista a pasta projetos'], certa: 0 },
  { id: 'x12', competencia: 'linux', enunciado: 'mv a.txt b.txt:', opcoes: ['Renomeia (ou move) a.txt para b.txt', 'Copia e mantém os dois', 'Apaga os dois', 'Mostra o conteúdo'], certa: 0 },
  { id: 'x13', competencia: 'linux', enunciado: 'O comando df -h mostra:', opcoes: ['O espaço livre nos discos', 'As senhas', 'A data', 'Os usuários logados'], certa: 0 },
  { id: 'x14', competencia: 'linux', enunciado: 'Para ver as últimas linhas de um log enquanto ele cresce, usa-se:', opcoes: ['tail -f arquivo.log', 'head arquivo.log', 'rm arquivo.log', 'ls arquivo.log'], certa: 0 },
  { id: 'x15', competencia: 'linux', enunciado: 'O símbolo | (pipe) em ls | grep txt:', opcoes: ['Manda a saída de um comando para o próximo', 'Apaga arquivos', 'Comenta a linha', 'Desliga o PC'], certa: 0 },
  // redes
  { id: 'n1', competencia: 'redes', enunciado: 'O gateway padrão é:', opcoes: ['O roteador que leva a rede para fora (internet)', 'O monitor', 'O antivírus', 'O cabo de energia'], certa: 0 },
  { id: 'n2', competencia: 'redes', enunciado: 'Qual destes é um IP privado (de rede interna)?', opcoes: ['8.8.8.8', '192.168.0.10', '200.1.1.1', '1.1.1.1'], certa: 1 },
  { id: 'n3', competencia: 'redes', enunciado: 'O DHCP serve para:', opcoes: ['Dar endereço IP automático às máquinas', 'Bloquear sites', 'Traduzir idiomas', 'Imprimir'], certa: 0 },
  { id: 'n4', competencia: 'redes', enunciado: 'Máscara 255.255.255.0 (/24) permite quantos endereços utilizáveis para máquinas?', opcoes: ['256', '254', '24', '1024'], certa: 1 },
  { id: 'n5', competencia: 'redes', enunciado: 'Qual comando testa se uma máquina responde na rede?', opcoes: ['ping', 'copy', 'format', 'dir'], certa: 0 },
  { id: 'n6', competencia: 'redes', enunciado: 'Um IP 169.254.x.x no Windows costuma indicar:', opcoes: ['Internet ótima', 'A máquina não recebeu IP do DHCP', 'Vírus', 'IP público'], certa: 1 },
  { id: 'n7', competencia: 'redes', enunciado: 'O switch serve para:', opcoes: ['Ligar vários aparelhos na mesma rede local', 'Guardar arquivos', 'Imprimir', 'Gerar energia'], certa: 0 },
  { id: 'n8', competencia: 'redes', enunciado: 'Num IPv4, cada parte separada por ponto vai de:', opcoes: ['0 a 255', '0 a 999', '1 a 100', '0 a 9'], certa: 0 },
  { id: 'n9', competencia: 'redes', enunciado: 'O DNS serve para:', opcoes: ['Traduzir nomes de sites em endereços IP', 'Guardar senhas', 'Aumentar a velocidade da internet', 'Criar e-mails'], certa: 0 },
  { id: 'n10', competencia: 'redes', enunciado: 'A porta padrão do HTTPS é:', opcoes: ['443', '21', '25', '3306'], certa: 0 },
  { id: 'n11', competencia: 'redes', enunciado: 'O roteador:', opcoes: ['Liga redes diferentes e encaminha os pacotes entre elas', 'Guarda arquivos', 'É um tipo de cabo', 'Só serve para impressoras'], certa: 0 },
  { id: 'n12', competencia: 'redes', enunciado: 'A diferença principal do TCP para o UDP é que o TCP:', opcoes: ['Confirma a entrega e mantém a ordem', 'É sempre mais rápido', 'Não usa portas', 'Só funciona sem fio'], certa: 0 },
  { id: 'n13', competencia: 'redes', enunciado: 'O comando ipconfig (Windows) mostra:', opcoes: ['O IP, a máscara e o gateway da máquina', 'Os programas instalados', 'A temperatura do PC', 'As senhas do Wi-Fi'], certa: 0 },
  { id: 'n14', competencia: 'redes', enunciado: 'O cabo de rede comum em escritórios usa o conector:', opcoes: ['RJ45', 'HDMI', 'USB-C', 'VGA'], certa: 0 },
  { id: 'n15', competencia: 'redes', enunciado: 'Uma VPN serve para:', opcoes: ['Criar um túnel criptografado até outra rede', 'Aumentar a memória', 'Trocar o monitor', 'Imprimir mais rápido'], certa: 0 },
  // segurança
  { id: 'e1', competencia: 'seguranca', enunciado: 'Uma senha forte é:', opcoes: ['A data de nascimento', 'Longa, única e com mistura de caracteres', '123456', 'O nome da empresa'], certa: 1 },
  { id: 'e2', competencia: 'seguranca', enunciado: 'A autenticação em dois fatores (2FA) pede:', opcoes: ['Só a senha', 'A senha e mais uma prova, como um código no celular', 'Duas senhas iguais', 'O CPF'], certa: 1 },
  { id: 'e3', competencia: 'seguranca', enunciado: 'Ransomware é um ataque que:', opcoes: ['Trava ou cifra os arquivos e pede resgate', 'Deixa o PC mais rápido', 'Só mostra propaganda', 'Atualiza o sistema'], certa: 0 },
  { id: 'e4', competencia: 'seguranca', enunciado: 'A melhor defesa contra perder os dados num ataque é:', opcoes: ['Backup feito com frequência e guardado separado', 'Desligar o monitor', 'Trocar o teclado', 'Apagar os e-mails'], certa: 0 },
  { id: 'e5', competencia: 'seguranca', enunciado: 'Um pen drive achado no estacionamento da empresa:', opcoes: ['Deve ser ligado para ver de quem é', 'Não deve ser ligado: entregue à TI', 'Pode ser formatado e usado', 'Deve ir para o lixo comum'], certa: 1 },
  { id: 'e6', competencia: 'seguranca', enunciado: 'O cadeado (HTTPS) no navegador garante que:', opcoes: ['O site é honesto', 'A conexão com o site é cifrada', 'Não há vírus', 'O site é do governo'], certa: 1 },
  { id: 'e7', competencia: 'seguranca', enunciado: 'A LGPD trata de:', opcoes: ['Proteção de dados pessoais', 'Velocidade da internet', 'Preço de computadores', 'Horário de trabalho'], certa: 0 },
  { id: 'e8', competencia: 'seguranca', enunciado: 'Dar a cada pessoa só o acesso que ela precisa é o princípio do:', opcoes: ['Menor privilégio', 'Acesso total', 'Senha compartilhada', 'Backup'], certa: 0 },
  { id: 'e9', competencia: 'seguranca', enunciado: 'Phishing é:', opcoes: ['Uma mensagem falsa para enganar e roubar dados', 'Um antivírus', 'Um tipo de backup', 'Um firewall'], certa: 0 },
  { id: 'e10', competencia: 'seguranca', enunciado: 'Guardar senhas no banco do jeito certo é:', opcoes: ['Com hash e sal, nunca em texto puro', 'Em texto puro', 'Num arquivo público', 'No nome do usuário'], certa: 0 },
  { id: 'e11', competencia: 'seguranca', enunciado: 'Injeção de SQL se evita com:', opcoes: ['Consultas parametrizadas', 'Senhas curtas', 'Desligar o HTTPS', 'Mais CSS'], certa: 0 },
  { id: 'e12', competencia: 'seguranca', enunciado: 'Atualizar o sistema com frequência ajuda porque:', opcoes: ['Corrige falhas de segurança já conhecidas', 'Deixa a tela mais bonita', 'Apaga os arquivos', 'Desliga o firewall'], certa: 0 },
  { id: 'e13', competencia: 'seguranca', enunciado: 'Um firewall serve para:', opcoes: ['Controlar o tráfego que entra e sai da rede', 'Fazer backup', 'Acelerar o processador', 'Criar senhas'], certa: 0 },
  { id: 'e14', competencia: 'seguranca', enunciado: 'Engenharia social é:', opcoes: ['Enganar pessoas para conseguir acesso ou informação', 'Um curso de redes', 'Um tipo de servidor', 'Programar em equipe'], certa: 0 },
  { id: 'e15', competencia: 'seguranca', enunciado: 'Um gerenciador de senhas ajuda porque:', opcoes: ['Permite ter uma senha forte e diferente em cada site', 'Desliga o 2FA', 'Deixa todas as senhas iguais', 'Mostra as senhas para todos'], certa: 0 },
  // excel
  { id: 'c1', competencia: 'excel', enunciado: 'Qual fórmula soma de A1 até A10?', opcoes: ['=SOMA(A1:A10)', '=SOMA(A1+A10)', 'SOMA A1-A10', '=TOTAL(A1;A10)'], certa: 0 },
  { id: 'c2', competencia: 'excel', enunciado: 'Toda fórmula no Excel começa com:', opcoes: ['=', '#', '$', '@'], certa: 0 },
  { id: 'c3', competencia: 'excel', enunciado: 'PROCV serve para:', opcoes: ['Procurar um valor numa tabela e trazer outra coluna da mesma linha', 'Contar palavras', 'Mudar a cor da célula', 'Salvar em PDF'], certa: 0 },
  { id: 'c4', competencia: 'excel', enunciado: 'Em $A$1, os cifrões fazem a referência:', opcoes: ['Virar dinheiro', 'Ficar fixa ao copiar a fórmula', 'Sumir', 'Ficar em negrito'], certa: 1 },
  { id: 'c5', competencia: 'excel', enunciado: 'Para resumir vendas por vendedor sem fórmula, o mais rápido é:', opcoes: ['Tabela dinâmica', 'Copiar e colar à mão', 'Mudar a fonte', 'Inserir imagem'], certa: 0 },
  { id: 'c6', competencia: 'excel', enunciado: '=SE(B2>=7;"Aprovado";"Reprovado") com B2 = 6 mostra:', opcoes: ['Aprovado', 'Reprovado', '6', 'Erro'], certa: 1 },
  { id: 'c7', competencia: 'excel', enunciado: '=MÉDIA(2;4;6) resulta em:', opcoes: ['12', '4', '6', '3'], certa: 1 },
  { id: 'c8', competencia: 'excel', enunciado: 'CONT.SE(A:A;"SP") conta:', opcoes: ['Quantas células da coluna A são "SP"', 'A soma da coluna A', 'As células vazias', 'Os estados do Brasil'], certa: 0 },
  { id: 'c9', competencia: 'excel', enunciado: '=MÁXIMO(A1:A10) mostra:', opcoes: ['O maior valor do intervalo', 'A soma do intervalo', 'Quantas células há', 'O menor valor'], certa: 0 },
  { id: 'c10', competencia: 'excel', enunciado: 'Congelar painéis serve para:', opcoes: ['Manter o cabeçalho visível ao rolar a planilha', 'Proteger com senha', 'Apagar linhas', 'Imprimir'], certa: 0 },
  { id: 'c11', competencia: 'excel', enunciado: 'A formatação condicional:', opcoes: ['Muda a aparência da célula conforme o valor dela', 'Soma colunas', 'Cria gráficos', 'Envia e-mail'], certa: 0 },
  { id: 'c12', competencia: 'excel', enunciado: '=A1&\' \'&B1 faz:', opcoes: ['Junta os textos de A1 e B1 com um espaço', 'Soma A1 e B1', 'Compara A1 e B1', 'Apaga A1'], certa: 0 },
  { id: 'c13', competencia: 'excel', enunciado: 'Para mostrar só as linhas de um vendedor, o mais rápido é:', opcoes: ['Usar o filtro na coluna', 'Apagar as outras linhas', 'Criar outra planilha à mão', 'Mudar a cor da fonte'], certa: 0 },
  { id: 'c14', competencia: 'excel', enunciado: '=SOMASE(A:A;\'SP\';B:B) soma:', opcoes: ['Os valores de B nas linhas em que A é SP', 'Todas as células de A e B', 'Quantas vezes SP aparece', 'Só a primeira linha'], certa: 0 },
  { id: 'c15', competencia: 'excel', enunciado: 'Validação de dados serve para:', opcoes: ['Limitar o que pode ser digitado numa célula', 'Somar valores', 'Criar macros', 'Mudar a fonte'], certa: 0 },
  // power bi
  { id: 'b1', competencia: 'power-bi', enunciado: 'No Power BI, o Power Query é usado para:', opcoes: ['Buscar e limpar os dados antes de analisar', 'Enviar e-mail', 'Desenhar o logo', 'Fazer backup do Windows'], certa: 0 },
  { id: 'b2', competencia: 'power-bi', enunciado: 'DAX é:', opcoes: ['A linguagem de fórmulas e medidas do Power BI', 'Um tipo de gráfico', 'Um banco de dados', 'Um atalho de teclado'], certa: 0 },
  { id: 'b3', competencia: 'power-bi', enunciado: 'Para mostrar a evolução das vendas mês a mês, o melhor visual é:', opcoes: ['Gráfico de linhas', 'Gráfico de pizza com 30 fatias', 'Uma imagem', 'Um cartão só com o total'], certa: 0 },
  { id: 'b4', competencia: 'power-bi', enunciado: 'Um relacionamento entre tabelas liga elas por:', opcoes: ['Uma coluna em comum, como o id do cliente', 'A cor', 'O nome do arquivo', 'A data de criação'], certa: 0 },
  { id: 'b5', competencia: 'power-bi', enunciado: 'Um filtro (segmentação) no relatório serve para:', opcoes: ['Deixar quem lê escolher o recorte, como região ou mês', 'Apagar dados', 'Trocar a fonte', 'Exportar o arquivo'], certa: 0 },
  { id: 'b6', competencia: 'power-bi', enunciado: 'Num modelo estrela, a tabela fato guarda:', opcoes: ['Os acontecimentos, como cada venda', 'Só os nomes dos clientes', 'As cores do painel', 'As senhas'], certa: 0 },
  { id: 'b7', competencia: 'power-bi', enunciado: 'Antes de montar o painel, o primeiro passo é:', opcoes: ['Entender a pergunta que ele precisa responder', 'Escolher as cores', 'Colocar o máximo de gráficos', 'Publicar'], certa: 0 },
  { id: 'b8', competencia: 'power-bi', enunciado: 'Linhas duplicadas na base de vendas fazem o total:', opcoes: ['Ficar maior do que o real', 'Ficar certo', 'Ficar menor', 'Sumir'], certa: 0 },
  { id: 'b9', competencia: 'power-bi', enunciado: 'Uma medida (measure) em DAX é:', opcoes: ['Um cálculo refeito conforme os filtros do relatório', 'Uma tabela fixa', 'Uma imagem', 'Uma cor'], certa: 0 },
  { id: 'b10', competencia: 'power-bi', enunciado: 'A tabela dimensão num modelo estrela guarda:', opcoes: ['As descrições, como cliente, produto e data', 'Só os valores de venda', 'As senhas', 'Os gráficos'], certa: 0 },
  { id: 'b11', competencia: 'power-bi', enunciado: 'Publicar no serviço do Power BI permite:', opcoes: ['Compartilhar o relatório online com a equipe', 'Instalar o Excel', 'Formatar o computador', 'Criar um site'], certa: 0 },
  { id: 'b12', competencia: 'power-bi', enunciado: 'A atualização agendada serve para:', opcoes: ['Buscar os dados novos da fonte sozinha, em horários definidos', 'Apagar o relatório', 'Trocar as cores', 'Mandar e-mail aos clientes'], certa: 0 },
  { id: 'b13', competencia: 'power-bi', enunciado: 'Um cartão (card) no relatório é usado para:', opcoes: ['Destacar um único número, como o total de vendas', 'Mostrar um mapa', 'Escrever um texto longo', 'Listar todas as linhas'], certa: 0 },
  { id: 'b14', competencia: 'power-bi', enunciado: 'Uma tabela calendário ajuda a:', opcoes: ['Analisar por dia, mês e ano com filtros de data', 'Guardar senhas', 'Desenhar logotipos', 'Apagar duplicadas'], certa: 0 },
  { id: 'b15', competencia: 'power-bi', enunciado: 'Para comparar a participação de 3 regiões no total, um visual possível é:', opcoes: ['Rosca ou barras empilhadas a 100%', 'Mapa de calor com 500 células', 'Tabela sem totais', 'Um cartão por linha'], certa: 0 },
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
