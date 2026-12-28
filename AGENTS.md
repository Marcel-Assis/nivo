# AGENTS.md: instruções para qualquer IA no Nivo

- O Nivo é o app pessoal com IA (Marcel, 22/12/2026): a pessoa conta o que quer mudar, a IA monta o **plano** (hábitos, tarefas com data,
  rotina do dia) e ajusta com ela. Nasceu do Pessoal do Homya, que fica só com a casa. O Nivo de vagas saiu (código e banco limpos).
- Tudo em pt-BR (código, comentários, textos, commits). Guia e histórico: [LEIA-ME.md](LEIA-ME.md).
- Stack: Expo + expo-router + NativeWind; web publicada no Cloudflare Workers (`npm run build:web`). Mesmo esquema do Homya.
- Funciona no celular e no computador (`useLargo()` em `src/components/ui.tsx`: menu lateral no largo, menu de baixo no estreito).
- Visual: tema **Caderno** (padrão oficial, Gus 24/12/2026; referência em `docs/referencias/caderno/`): quase só texto, **sem cartões, contornos nem sombras**;
  a hierarquia vem do tamanho, do peso e do espaço; o secundário em cinza. O único destaque é o **marca-texto lima** (`Marca`: faixa lima atrás da palavra no claro,
  a palavra em lima no escuro), só no que avança ou foi escolhido. Claro é o padrão (papel `#F4F2EC`, tinta `#15140F`) e o escuro segue o aparelho.
  As áreas têm uma de 4 cores (Céu, Pêssego, Menta, Lilás), que aparece só como um ponto de 8 px. Títulos em Bricolage Grotesque, texto em Instrument Sans.
  O botão cheio (pílula de tinta de 54 px) só no passo final de um fluxo; as outras ações são texto em negrito com seta (leva a outra tela) ou com + (cria); a que faz algo ali mesmo (Pausar, Aconteceu hoje) é sublinhada (2 px, na cor do texto), para não parecer título (Marcel, 28/12/2026; `Acao` em `ui.tsx`).
- **Tema Seda** (frente 06; Gus 24/12/2026, igual ao Homya Seda): escolha em Você › Aparência (`src/app/aparencia.tsx`: Caderno claro, Caderno escuro, Seguir o celular, Seda com Cor e Fundo),
  guardada no aparelho e na conta (`user_metadata.aparencia`), em `src/tema/aparencia.tsx`. Cores do Seda em `TEMAS`/`seda()` de `src/tema/cores.js` (mesmos nomes; o destaque entra no lugar do lima);
  as peças de `ui.tsx` leem `useSeda()` e trocam para o vidro sem mudar o layout: agrupe linhas num `Cartao` (no Caderno não tem caixa; `cor` dá a faixa da área), menu de vidro em `MenuVidro`.
  Fundo Vidro em `assets/fundos`, letra Hanken Grotesk (classe `tema-seda` no html). Cor nova entra em `testes/contraste.test.js` (`npm test`: AA em todos os temas).
- Símbolo: a **escada de 3 degraus com o quadradinho no alto**, em lima sobre tinta; no nome "nivo", o quadradinho lima é o pingo do i (Marcel, 26/12/2026;
  `Simbolo` e `Logo` em `ui.tsx`, ícones por `python3 tools/icones.py`).
- Menu: três palavras, **Áreas · Hoje · Você**, com o Hoje no meio e como primeira tela. **As áreas organizam, o Hoje executa** (Gus, 24/12/2026):
  cada área (Estudo, Saúde…) é um resumo em blocos (Planos, Hábitos…) do registro `src/blocos/registro.ts`; o Hoje junta o que é do dia, agrupado por área.
  Bloco novo = uma entrada no fim de `BLOCOS` (as frentes só acrescentam). A IA se chama **Nivo**, o mesmo nome do app (Marcel, 27/12/2026; antes era Ivo; onde "Nivo" confundir o app com a IA, diga "a IA do Nivo"; no código e no banco os nomes `ivo`/`assistente` podem ficar): a linha "Pergunte ao Nivo" (`CampoIA`) fica no alto de cada tela,
  com a sugestão dela, e abre uma conversa nova. As conversas são separadas, como threads (`src/assistente/conversas.ts`, lista em `/conversas`); cada plano pode ter a sua ("Mudar com o Nivo"), e a versão nova entra no lugar do plano. Todos os planos ficam em `/planos` (Áreas › Todos os planos). Sem sequência que zera e sem amontoar atrasadas.
- Cores só pelos nomes de `src/tema/cores.js` (fundo, texto, apagado, fraco, anel, linha, lima, sobre-lima, acao, sobre-acao, a1–a4, ok, perigo), que viram
  variáveis CSS em `src/global.css` (`node tools/cores-css.js` depois de mudar); `TEMAS` já prevê outros temas. A cor da área vem de `corVar()`.
  Nunca texto lima sobre fundo claro. Peças em `src/components/ui.tsx` antes de criar outra.
  Onde tocar (curadoria de usabilidade, Marcel 27/12/2026): linha que abre outra tela tem o › cinza (`LinhaBloco`, `Linha`); a seta da `Acao` só no que leva a outra tela
  (`href`, ou `ir` quando o `onPress` navega), o que faz algo ali mesmo fica sem seta; Apagar em vermelho (`perigo`); opção não escolhida em tinta, nunca no cinza de desligado;
  exemplo de campo começa com "Ex.:"; o − e o + de um número em `Redondo` (44 px); ligar e desligar com a `Chave` (nunca duas linhas "Avisar" e "Não avisar"); configurar fica no Editar do alto, a página é para usar.
  Ícones do Lucide. Toque com pelo menos 44 px. Campo com letra de 17 px. Apagar tem Desfazer (`Desfazer`), não pergunta "tem certeza?". Exceção (Marcel, 27/12/2026): apagar uma conversa ou um plano pergunta antes, no lugar (`Confirmar`), dizendo o que some e o que fica, e ainda tem Desfazer.
- Dados: `src/dados/loja.tsx` guarda no aparelho e, com login, sobe para o banco (`areas`, `planos`, `feitos`, `registros`); a área de um plano fica no documento dele (`Plano.area`). Toda gravação passa pela fila (`src/dados/fila.ts`: guardada no aparelho, tenta de novo sozinha) e a leitura pede só o que mudou. Hábito que se mede: `medida` (`src/dados/medidas.ts`); o que vem do Pessoal do Homya entra por lotes. A proposta da IA e a conversa ficam só no aparelho.
  Tarefas, anotações e listas (frente 03) ficam em `src/blocos/tarefas/loja03.tsx` e sobem para a tabela `itens` (uma linha por item, documento inteiro).
  Do dinheiro, o Nivo fica **só com o objetivo de juntar, como plano** (Marcel, 27/12/2026: "Juntar R$ 5 mil até junho" é um objetivo como passar num concurso; o Nivo não vira app de finanças e as contas da casa ficam no Homya): `Plano.juntar` em `src/dados/juntar.ts`.
  O Dinheiro completo da frente 04 (contas, gastos, renda, dívidas, 50/30/20, em `src/blocos/dinheiro/`, tabela `dinheiro`) está fora das telas e da IA por `DINHEIRO_COMPLETO` (`src/blocos/dinheiro/ligado.ts`), sem apagar código nem dados.
- **Login obrigatório** (Marcel, 27/12/2026): sem conta, só `/entrar` abre, nem por link direto (`src/conta/Portao.tsx`, `PUBLICAS`).
  **Entrar só com o Google e a Apple** (Marcel, 28/12/2026: "vamos deixar somente o SSO"): sem criar conta nem esqueci a senha por e-mail (o e-mail do Supabase manda só cerca de 2 por hora; nada de SMTP próprio por agora).
  O "Entrar com e-mail" fica só para contas que já existem, como a conta de teste da revisão das lojas.
  Ordem: conta → Hoje → começo (`/comecar`). Quem já entrou continua dentro sem internet (sessão guardada). Os dados do aparelho são de uma conta (`src/conta/dono.ts`):
  a mesma conta sobe o que estava nele; outra conta entrando limpa o aparelho antes (loja nova com estado fora do React: `aoTrocarConta`; provider: `geracao` de `useConta`).
  Prints e testes sem conta: build com `EXPO_PUBLIC_LOGIN=nao` (o endereço publicado é feito com o login ligado).
- Testes: `npm test` roda todos (`tools/testes.mjs` acha os `*.test.mjs` de `testes/` e `src/` sozinho); o CI **Testes** roda eles, os tipos e o `expo prebuild` em cada PR.
  Build e envio às lojas: Actions › **Build das lojas** (TestFlight e Google Play pela Expo, sem Mac), passo a passo em [lojas/build-e-envio.md](lojas/build-e-envio.md).
- Versão em `public/versao.json` (`versao`, `minima`; é também a versão que as lojas mostram: o build copia para o `app.json`): publicar sobe a `versao`; a `minima` só quando o app velho não pode mais ser usado (abre "Atualize o Nivo").
- IA: só pela função `supabase/functions/nivo-ia` (Haiku conversa, Sonnet monta o plano; chave só lá, limite por dia em `usar_ia`). Sem login, `src/dados/exemplo.ts` responde.
- O repositório é público: nada de segredo nem dado pessoal. Só a chave pública do Supabase, e só no `.env`.
- Banco (Supabase `nivo`) e publicação: **o Claude aplica e publica sem perguntar** e avisa depois (Marcel, 26/12/2026, 19:48). Pergunta antes só o que **apaga dados**
  ou **custa dinheiro**. A migração é um arquivo `supabase/migrations/AAAAMMDDHHMMSS_fNN_nome.sql` (com a versão que o banco registrou), aplicada direto no banco;
  sem `drop` no SQL quando der (o conector do Supabase pede confirmação na tela da pessoa). Layout novo: prints antes.
- **O Nivo (toda a IA) é só do Plus** (Marcel, 26/12/2026; frente 08, trava em `privado.ia_config.so_plus`). No grátis a pessoa monta os próprios planos à mão
  (`/plano/editar`: Hoje vazio, o + de Planos em cada área, Editar na página do plano). Todo fluxo precisa funcionar sem o Nivo.
- Princípios: a IA propõe e a pessoa decide (nada é criado sem "Começar este plano"); plano pequeno que dá para seguir; você contra você mesmo, sem ranking.
- Com o Homya: o combinado está em [docs/integracao-homya.md](docs/integracao-homya.md) (o do Nivo é o principal). No Nivo tudo é individual. Mudou algo do combinado: suba a versão e escreva no histórico.
- **Duas contas do Claude fazem o Nivo ao mesmo tempo** (Gus, 26/12/2026): antes de começar, leia [docs/dois-claudes.md](docs/dois-claudes.md) (todas as decisões, inclusive temas e design, e como dividir o trabalho) e [docs/status-frentes.md](docs/status-frentes.md). Onde este arquivo e o guia discordarem, vale o guia até este arquivo ser corrigido.
- **Homya dentro do Nivo** (frente 07, conta H): Trazer do Homya e Hoje junto pelas funções `homya-levar` e `homya-hoje` (o token do Homya nunca vai ao aparelho; o refresh token do Hoje junto fica cifrado em `privado.homya_ligacao`). O pacote vira áreas, planos e itens da 03 com o id do Homya (`src/importar/mapear.ts`); o resto (dinheiro) fica em `do_homya` para a frente 04. Telas em `src/app/homya/`, o bloco "Da casa" em `src/hojeJunto/`.
