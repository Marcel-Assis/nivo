# Nivo

Plataforma gratuita de vagas em que cada vaga traz cursos gratuitos: o candidato estuda, passa nas provas e só então se candidata.
A empresa recebe candidatos que já provaram o que sabem. O Nivo é para várias áreas; por enquanto só **tecnologia** tem conteúdo
(as outras aparecem como "em breve"; `AREAS` em `src/dados/exemplos.ts`).

Montado **primeiro para desktop** e no **tema claro** (Marcel, 20/12/2026): no desktop, menu lateral e telas em colunas; no celular,
o menu de baixo. As cores ficam em `src/tema/cores.js`.

Feito em **Expo (React Native) com TypeScript**, expo-router e NativeWind, no mesmo esquema do Homya: o mesmo código vira site
(PWA instalável) e, depois, app para iPhone e Android.

## O que já tem (versão 0.1, protótipo do fluxo do candidato)

- **Início**: o que é o Nivo, o seu nível (competências provadas) e o aviso **Instale o Nivo** (Android/desktop: o Instalar do Chrome;
  iPhone: os passos do Safari; o X esconde por 30 dias).
- **Vagas**: cada vaga mostra endereço, salário, contrato, modelo, nível e as competências que exige. As de outros sites têm busca e filtros
  (nível, modelo, cidade, competência); o nível (estágio, júnior, pleno, sênior, especialista ou liderança) é lido do título, em `src/dados/senioridade.ts`. As vagas são **de exemplo** (empresas fictícias).
- **Vaga**: para cada competência, os cursos gratuitos sugeridos e a prova. **Candidatar-me** só libera depois de passar em todas.
- **Prova**: 5 perguntas sorteadas do banco da competência, passa com 70%, até 3 tentativas por dia e 10 minutos de espera entre elas.
  A prova é da competência (não do curso), então vale para todas as vagas que pedem a mesma competência.
- **Programas de estágio** (`/programas`, a partir de Vagas e das trilhas): os programas de estágio em tecnologia das empresas
  (Nubank, Itaú, iFood, Google, Globo, Santander, CPQD) e os portais CIEE e Nube, com o link oficial e a época de inscrição.
  As vagas de entrada quase não aparecem nas fontes que permitem coleta (Marcel, 21/12/2026). Dados em `src/dados/programas.ts`:
  revise as datas uma vez por semestre e atualize `CONFERIDO_EM`.
- **Trilhas** (roadmaps): o caminho de cada área até a primeira vaga, em etapas na ordem de estudo, cada uma com o motivo de estar ali,
  os cursos gratuitos e a prova da competência. Por enquanto: front-end, back-end, análise de dados e suporte/infraestrutura.
  Fecha com cursos de candidatura (Jornada do Emprego e Inglês para Iniciantes, do Curso em Vídeo). Dados em `src/dados/trilhas.ts`;
  trilha nova é só uma lista de competências que já existem (ou novas, com cursos e questões em `src/dados/exemplos.ts`).
- **Aprender**: todas as competências, para quem quer só estudar; quem já sabe pode fazer a prova direto.
- **Perfil**: nome, competências provadas e candidaturas.

Tudo fica guardado no aparelho (sem login nem banco por enquanto). Os dados de exemplo estão em `src/dados/exemplos.ts`.
Os cursos apontam para catálogos gratuitos reais (Fundação Bradesco, Curso em Vídeo, MDN, freeCodeCamp, Microsoft Learn, Pro Git);
o catálogo curado, com o curso exato e os termos de uso conferidos, é um dos próximos passos.

## Bot de vagas (rodado à mão)

Busca vagas de tecnologia com **salário informado** em fontes que permitem a coleta, liga cada uma às competências do Nivo
e grava `src/dados/vagas-coletadas.json`. Enquanto ele não rodou, o site mostra as vagas de exemplo.

- **Pelo GitHub (sem instalar nada, sem chave):** Actions › Bot de vagas › Run workflow. Ele grava as vagas na `main` e o Cloudflare publica.
- **No computador:** `npm run bot:vagas`; depois envie o arquivo para a `main`.

Fontes (em `bot/fontes/`):
- **Adzuna** (desligada): API oficial com salário em campos próprios, mas a chave grátis é só para avaliar; uso comercial pede
  licença paga depois de 14 dias de teste. O código fica pronto em `bot/fontes/adzuna.mjs` (liga com `ADZUNA_LICENCA=sim` e as chaves).
- **GitHub, comunidades de vagas** (frontendbr/vagas, backend-br/vagas, react-brasil/vagas, qa-brasil/vagas): issues públicas;
  o salário é lido do texto e só entram as que informam.
- **Páginas de carreira (Greenhouse e Lever)**: API pública e gratuita das duas plataformas, feita para outras páginas mostrarem
  as vagas. Empresas em `bot/empresas.json` (QuintoAndar, VTEX, EBANX, Stone, Wellhub, Inter, C6, XP, BTG, CI&T, Neon e outras).
  Em 20/12/2026: cerca de 1.100 vagas no Brasil, 280 de tecnologia, nenhuma de tecnologia com salário.
- Ficaram de fora de propósito: **Remotive** (os termos proíbem mostrar as vagas para captar cadastro) e sites sem API pública
  para isso (LinkedIn, Indeed, Gupy, Catho, InfoJobs): coletar deles exigiria raspar a página, o que os termos de uso costumam proibir.

Regras: só vaga de tecnologia (pelo título). Salário só o que está escrito como salário ou bolsa (benefício, orçamento anual e
valor de negócio não contam); vaga externa sem salário entra com o aviso "Salário não informado pela empresa" (Marcel, 20/12/2026),
e as com salário vêm primeiro. Se uma rodada trouxer menos da metade de antes, o arquivo fica como estava (`--forcar` para gravar); sempre o link da vaga original e o nome da fonte.

**Vaga do Nivo × vaga externa** (Marcel, 20/12/2026): na vaga do Nivo, a empresa escolhe as competências e liga cada uma aos
cursos; a candidatura só libera com as provas. A vaga externa (do bot) aparece separada, com o selo "Vaga externa" e o aviso de
que não foi publicada no Nivo: as competências são só sugestão do Nivo pelo texto (vaga sem nenhuma sugestão fica de fora), as
provas servem para treinar e a candidatura é direto na vaga original.

## Rodar

```bash
npm install
npm run web          # abre no navegador
npm run build:web    # gera a pasta dist (o site publicado)
```

## PWA

- `public/manifest.json`: nome, cores, ícones (`public/icons`, gerados com o desenho das três barras de nível).
- `public/sw.js`: abre rápido e sem internet (a página vem da cópia guardada e a nova é buscada por trás; versão nova recarrega uma vez).
- `src/lib/pwa.ts`: registra o service worker e guarda o pedido de instalação; `src/components/Instalar.tsx` é o aviso.

## Publicar (Cloudflare Workers, como o homya.app)

No painel do Cloudflare: Workers & Pages › Create › Import a repository › `Marcel-Assis/nivo`.
Build command `npm run build:web`, deploy command `npx wrangler deploy` (o `wrangler.jsonc` já aponta para a pasta `dist`).
Cada merge na `main` publica sozinho em `nivo.<sua-conta>.workers.dev`.

## Supabase

Projeto `nivo` (São Paulo) criado em 20/12/2026, ainda sem tabelas. Quando entrar login e banco, a URL e a chave **pública** vão no `.env`
(fora do git; veja `.env.example`). A `service_role` nunca entra no repositório, que é público.

## Conta e perfil (Supabase `nivo`)
- Login por e-mail e senha (`src/dados/conta.tsx`). DESLIGADO até o domínio próprio (Marcel, 20/12/2026): religa com `EXPO_PUBLIC_LOGIN=sim` no `.env` e no build do Cloudflare. Sem login, tudo continua no aparelho.
- Tabelas em `supabase/migrations/`: `perfis`, `provas` (com nota), `cursos_feitos`, `certificados`, `candidaturas`; arquivos no bucket privado `documentos`, na pasta `{usuario}/`.
- RLS: cada pessoa só vê e altera o que é dela. A empresa ainda não lê nada (área da empresa por vir): vê só quem se candidatou à vaga dela, e na busca só quem marcou `aceita_ser_encontrado`.
- Prova valendo (com conta): `sortear_prova` e `entregar_prova` no Supabase sorteiam, corrigem e gravam a nota; o gabarito fica em `privado.questoes` (fora da API). Ninguém grava nota direto em `provas`. Sem conta, a prova usa o banco local e só vale no aparelho.
  Dois bancos de questões: o de **treino** fica em `src/dados/exemplos.ts` (público, 15 por competência, a prova sem conta) e o **valendo** fica só no Supabase, em `privado.questoes` (ids começando com `v`, 10 por competência, questões diferentes das de treino). O valendo nunca entra no repositório, que é público: para mudar, grave direto no banco.
- Mensagens (`src/app/mensagens/`, `src/app/empresa/mensagens/`, migração `20261221213000_mensagens.sql`): só empresa verificada começa a conversa, e só com quem se candidatou a uma vaga dela ou marcou `aceita_ser_encontrado`. O e-mail e o telefone do candidato nunca aparecem; ele pode bloquear a empresa. Limite de 30 conversas novas por empresa por dia.
- Área da empresa (`src/app/empresa/`): cadastro com CNPJ (a equipe do Nivo marca `empresas.verificada` pelo painel do Supabase), vaga com salário e endereço obrigatórios e as competências exigidas, candidatos em ordem explicável (competências aprovadas, depois nota), resposta com situação e feedback para cada um ou para todos, e busca de quem marcou `aceita_ser_encontrado` (só empresa verificada).
- O `.env` local e as variáveis de build do Cloudflare levam `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_KEY` (chave pública).
