/* Programas de estágio e trainee em tecnologia, com o link da página OFICIAL de cada um (Marcel escolheu em 21/12/2026: as
   vagas de entrada quase não aparecem nas fontes que permitem coleta, então o Nivo aponta para os programas).
   Conferido em 21/12/2026. As inscrições abrem uma vez por ano (ou em ciclos) e as datas mudam: o site sempre manda
   conferir na página oficial. Ao revisar, atualize CONFERIDO_EM. */

export type Programa = {
  id: string;
  empresa: string;
  nome: string;
  tipo: 'Estágio' | 'Trainee' | 'Portal de estágios';
  paraQuem: string;
  quando: string; // a época das inscrições, como a empresa divulgou
  url: string;
};

export const CONFERIDO_EM = '2026-12-21';

export const PROGRAMAS: Programa[] = [
  {
    id: 'nubank',
    empresa: 'Nubank',
    nome: 'Programa de Estágio Nubank 2027',
    tipo: 'Estágio',
    paraQuem: 'Universitários, com vagas em tecnologia e foco em inteligência artificial.',
    quando: 'Uma edição por ano; a de 2027 já foi divulgada.',
    url: 'https://estagio.nubank.com.br/',
  },
  {
    id: 'itau',
    empresa: 'Itaú Unibanco',
    nome: 'Programa de Estágio Itaú',
    tipo: 'Estágio',
    paraQuem: 'Universitários. Tem tecnologia, produtos digitais e design, e dados e analytics.',
    quando: 'A última edição abriu em julho, com seleção contínua.',
    url: 'https://estagioitauunibanco.com.br/',
  },
  {
    id: 'ifood',
    empresa: 'iFood',
    nome: 'GEN AI',
    tipo: 'Estágio',
    paraQuem: 'Estudantes, nas trilhas AI Engineer (desenvolver com IA) e AI Builder (usar IA no negócio).',
    quando: 'Inscrições em outubro e novembro; o programa começa em fevereiro.',
    url: 'https://carreiras.ifood.com.br/gen-ai/',
  },
  {
    id: 'google',
    empresa: 'Google Brasil',
    nome: 'Estágios do Google no Brasil',
    tipo: 'Estágio',
    paraQuem:
      'Estudantes de computação, engenharia de software ou UX (SWE+, em São Paulo ou Belo Horizonte) e o Next Step, para estudantes negros e indígenas. Currículo em inglês.',
    quando: 'Inscrições entre março e abril.',
    url: 'https://www.google.com/about/careers/applications/jobs/results?employment_type=INTERN&location=Brazil',
  },
  {
    id: 'globo',
    empresa: 'Globo',
    nome: 'Estagiar Globo',
    tipo: 'Estágio',
    paraQuem: 'Universitários no Rio, São Paulo, Belo Horizonte, Brasília e Recife, em várias áreas.',
    quando: 'Em ciclos; o último abriu em março.',
    url: 'https://ciadetalentos.com.br/estagiarglobo/',
  },
  {
    id: 'santander',
    empresa: 'Santander',
    nome: 'Programa de Estágio Santander',
    tipo: 'Estágio',
    paraQuem: 'Universitários a partir do 2º ou 3º semestre; tecnologia é uma das áreas.',
    quando: 'Uma edição por ano; a página avisa quando abre.',
    url: 'https://www.santander.com.br/institucional/trabalhe-conosco/carreiras/programas/',
  },
  {
    id: 'cpqd',
    empresa: 'CPQD',
    nome: 'Programa de Estágio CPQD',
    tipo: 'Estágio',
    paraQuem: 'Universitários no penúltimo ou último ano, em Campinas (SP): IA, segurança, software, infraestrutura e dados.',
    quando: 'A edição 2027 fechou em outubro; a próxima deve abrir na mesma época.',
    url: 'https://cpqd.recruitee.com/programa-de-estagio-2027',
  },
  {
    id: 'ciee',
    empresa: 'CIEE',
    nome: 'Vagas de estágio do CIEE',
    tipo: 'Portal de estágios',
    paraQuem: 'Estudantes de ensino médio, técnico e superior, em todo o Brasil. Cadastro grátis.',
    quando: 'Vagas abertas o ano todo.',
    url: 'https://portal.ciee.org.br',
  },
  {
    id: 'nube',
    empresa: 'Nube',
    nome: 'Núcleo Brasileiro de Estágios',
    tipo: 'Portal de estágios',
    paraQuem: 'Estudantes de ensino médio, técnico e superior, em todo o Brasil. Cadastro grátis.',
    quando: 'Vagas abertas o ano todo.',
    url: 'https://www.nube.com.br',
  },
];
