# Nivo

O app pessoal com IA: você conta o que quer mudar ("quero voltar a correr", "preciso estudar para a prova de março"),
a IA tira as dúvidas e monta um **plano** com hábitos, tarefas com data e a rotina do dia. Você aceita, pede para mudar ou edita,
e o Nivo mostra, dia a dia, o que o plano pede. Nasceu do Pessoal do Homya (Marcel, 22/12/2026); o Homya fica só com a casa.

Feito em **Expo (React Native) com TypeScript**, expo-router e NativeWind, no mesmo esquema do Homya: o mesmo código vira site
(PWA instalável) e, depois, app para iPhone e Android. Cores em `src/tema/cores.js`.

## Telas (versão 0.3, frente 01)

Tema **Caderno** (padrão oficial, Gus 24/12/2026; referência em `docs/referencias/caderno/`): quase só texto, sem cartões, contornos nem sombras; o único destaque é o
marca-texto lima (`Marca`). Claro por padrão, escuro quando o aparelho está no escuro (variáveis CSS em `src/global.css`, geradas de `src/tema/cores.js` por
`node tools/cores-css.js`). Menu: **Áreas · Hoje · Você**, três palavras, a aberta em negrito com o marca-texto. O assistente se chama **Nivo**: a linha "Pergunte ao Nivo"
(`CampoIA`) no alto de cada tela abre a Conversa com a sugestão da tela. Letras na web: Bricolage Grotesque (títulos) e Instrument Sans (Google Fonts, em `public/index.html`).
Símbolo: a escada de 3 degraus com o quadradinho no alto, lima sobre tinta; no nome, o quadradinho é o pingo do i (`Simbolo` e `Logo` em `src/components/ui.tsx`;
ícones do app por `python3 tools/icones.py`).

- **Áreas** (`src/app/(abas)/areas.tsx`): as partes da vida (Estudo, Saúde, Leitura…), cada uma com o nome, o ponto da cor e um resumo; "+ Nova área" (nome e uma de 4 cores:
  Céu, Pêssego, Menta, Lilás). Os planos sem área ficam em "Sem área". **As áreas organizam, o Hoje executa.**
- **A área por dentro** (`/area/[id]`): "● Área", o nome e os blocos do registro (`src/blocos/registro.ts`: Planos e Hábitos por enquanto), cada um com o + que cria ali
  (o + de Planos abre o Nivo já sabendo a área). "Editar" no alto muda o nome e a cor, e apaga a área com Desfazer (os planos vão para Sem área).
  Bloco novo (Rotina, Tarefas, Listas, Anotações, Dinheiro…) entra com uma linha no fim de `BLOCOS`, sem mexer na tela.
- **Hoje** (início, a do meio, `src/app/(abas)/index.tsx`): a frase grande responde "quanto falta?" ("2 de 5 feitos. Falta 40 min."); depois o que os planos pedem hoje,
  **agrupado por área** (o nome da área em cinza com o ponto), com o marcar à direita e o "+250 ml" do hábito que se mede; "Adicionar um passo para hoje" (avulso, no plano
  escondido `avulsos`) e a rotina do dia. O que ficou para trás **não amontoa**: fica recolhido em "Ficou para trás (N)", com "Hoje" em cada linha e "Reorganizar com o Nivo".
- **Conversa** (`src/app/conversa.tsx`): sem balões; a fala da pessoa em negrito, à direita, a do Nivo em texto corrido com o símbolo. O plano proposto (`CartaoPlano`)
  pergunta "Em qual área?" (`EscolherArea`, já marcada quando a pessoa veio de uma área; sem área nenhuma, cria a primeira ali) e "Começar este plano" cria tudo de uma vez.
- **Conversas** (`/conversas`, `src/assistente/conversas.ts`; Marcel, 27/12/2026): separadas, como threads. A linha do Nivo abre uma nova (com as últimas 3 para continuar);
  o ícone do alto da conversa e Você › Conversas abrem a lista (nome do começo da primeira frase, ou o do plano). Editar mostra Apagar, que pergunta antes (`Confirmar`): somem as
  mensagens e os planos propostos não começados; ficam os planos começados, o que foi criado por ela e a memória. As conversas de antes (uma por área e a geral) viraram
  "Conversa de Saúde" e "Conversa geral". Tudo só no aparelho; para a IA vão só as últimas 20 mensagens da conversa aberta.
- **Plano** (`/plano/[id]`): hábitos, tarefas com data, rotina e dicas, em blocos de texto; Editar (no alto, à mão), Mudar com o Nivo, Pausar, Retomar, Terminar, Mudar de área e Apagar
  (pergunta antes: somem o plano, os hábitos, as tarefas e as marcações dele; ficam listas, anotações, compromissos, a conversa e a memória; e tem Desfazer).
  **Mudar com o Nivo** abre a conversa do plano (`?plano=`): o app manda o plano como está (`resumoDoPlano`, até 2500 letras), o servidor conta como ajuste (refazer) e
  "Usar esta versão no plano" põe a versão nova no lugar (`versaoNova`: mesmo id e área, hábitos e tarefas de mesmo nome ficam com o que foi marcado, recomeça hoje), com Desfazer.
- **Planos** (`/planos`): todos num lugar, Andando, Pausados e Terminados, com a área e a semana; abre por Áreas › Todos os planos e por Você.
- **Plano feito à mão** (`/plano/editar`, Marcel 27/12/2026: "como um onboarding de telas, enxuto mas completo se quiser"): telas curtas no jeito do começo
  (`TelaDePassos` em `src/components/Passos.tsx`): o que você quer · área · por quanto tempo · etapas · hábitos · tarefas com data · mais (juntar dinheiro, listas,
  datas marcadas) · resumo com "Começar este plano". Só o nome e a área são obrigatórios; "Resumo", no alto, pula o resto. Hábito, etapa e lista abrem uma tela própria
  (dias, horário, como medir com unidade livre, "Parar de…", etapa; "cheguei", datas, que empurram as etapas seguintes, e quanto ter guardado; itens). Voltar não perde nada.
  **Editar** abre no resumo e cada parte abre só a tela dela; `?passo=habitos` abre direto numa parte (o + de Hábitos da área usa). Funciona sem a IA.
- **Hábito que se mede** (trazido do Pessoal do Homya, lote 1): água em ml, páginas, minutos, km, horas ou vezes (`src/dados/medidas.ts`,
  `PRONTAS`). No Hoje a linha tem o "+" (+250 ml) e mostra "750 ml de 2 L"; chegou no alvo, o dia conta como feito. A página do hábito
  (`/habito/[plano]/[id]`) tem o dia com − e +, "Completar", as últimas 4 semanas em bolinhas (sem sequência que zera), dias no alvo,
  média e melhor dia, e "Como medir" para trocar a unidade e o alvo. Plano antigo com alvo em texto ("2 litros") vira medida sozinho.
- **Você**: a constância ("21 dias com algum passo" e os pontos das últimas 5 semanas, sem sequência que zera; `src/dados/constancia.ts`), cada plano nos últimos 7 dias,
  a conta, "Trazer do Homya" (em breve) e começar uma conversa nova.

## Layout no celular (31/12/2026, versão 0.8.8)

Consertos do que estava quebrado (Marcel, 31/12/2026): nas linhas com valor à direita (`LinhaBloco`, a linha do Você) o nome quebra em até 2 linhas
e o valor fica inteiro; o `Botao` centraliza o texto que quebra; o `Titulo` com mais de 22 letras usa 32 px; as ações do objetivo ficam lado a lado;
na área, Novo objetivo e Adicionar à área ficam juntos no fim.

## Evolução dos hábitos (31/12/2026, versão 0.8.7)

Trazida do Desempenho e da Análise do Pessoal do Homya, no grátis (Marcel, 31/12/2026). Na página do hábito, abaixo das 4 semanas:
a frase dos últimos 7 dias contra a média, o gráfico de 7 dias, 8 semanas ou 6 meses (`Barras`, o mesmo gráfico do treino; no só marcar, sem os 7 dias),
dias no alvo e média; os recordes (maior dia, melhor semana, desde o começo: só sobem, nada conta dias seguidos); e o que ajuda e o que atrapalha
(fim de semana, melhor e pior dia, tendência de 4 semanas, outro hábito que anda junto), com 14 dias anotados nas últimas 8 semanas, e uma ideia para a semana.
Contas sem IA em `src/blocos/habitos/evolucao.ts` (testes em `testes/frente-02/evolucao.test.mjs`), tela em `src/blocos/habitos/Evolucao.tsx`.
Peso, ciclo e parar de ficam de fora (têm a evolução própria).

## Roda da Vida (30/12/2026, versão 0.8.0)

O Nivo passa a girar em torno da roda (Marcel, 30/12/2026). Proposta completa: https://claude.ai/artifact/6SGZ7ibm293GgGzMc1LE7p.
- **As fatias são as áreas da pessoa**, com **um número só, de 0 a 10** (`src/dados/roda.ts`): a nota que ela deu ("como está hoje?") é a base, e
  os passos dos planos da área somam em cima (30 passos = +1; hábito ou tarefa = 1, etapa "cheguei" = 5, plano terminado = 10). No máximo 3 passos
  por plano por dia; cada passo vale só na área do plano dele; corrigir (desmarcar, apagar, mudar de área) recalcula; parar não faz descer.
  Testes: `node --import ./testes/ts.mjs --test src/dados/roda.test.mjs`.
- **A roda** fica no alto de Áreas (`src/components/Roda.tsx`): a parte cheia é a nota, a parte clara é o que os planos somaram; "Conversar sobre"
  a área mais baixa; a nota é oferecida a cada 30 dias (`/roda/nota`). No Hoje, só o recado "Saúde subiu para 8 na roda" (`Recado`).
- **O começo** (`/comecar`, 4 telas): rotina (trabalho, tempo, parte do dia), como você está (uma frase por área, `src/dados/comoEsta.ts`:
  Nada 0, Pouco 3, Médio 5, Bastante 8, Muito 10), sua roda (ajustável no − e no +; autoavaliação, não diagnóstico) e por onde começar
  (uma área por vez). A rotina e a nota vão na frase do plano. Nada de dado de saúde no começo.
- **A área por planos** (`src/components/ObjetivosDaArea.tsx`): cada plano inteiro, com a etapa de agora e os passos dela, no lugar dos blocos
  Planos e Hábitos; "De onde veio" mostra quanto cada plano somou. A nota mora em `areas.notas` (jsonb). O grátis tem as 8 áreas.

## Tema Linho (30/12/2026, versão 0.7.5)

Mais um tema em Você › Aparência, no estilo do app do Claude (Marcel, 30/12/2026: "mais um tema", com o lima do Nivo; o Caderno continua o padrão).
Papel quente e neutro (`#F7F6F1`, escuro `#262522`), cartões lisos de contorno fino, títulos com serifa (Source Serif 4, classe `tema-linho`
no html) e o texto em Instrument Sans. Cores em `linho()` de `src/tema/cores.js`; usa as peças do Seda (`useSeda()` é verdade) sem a foto de
fundo (`FundoSeda` devolve só o papel) e com o Fundo Escuro, Claro ou Celular. Sem logo, nome nem letras do Claude.

## Tela de carregamento (28/12/2026, versão 0.7.4)

Enquanto o Nivo abre, a escada sobe (os degraus acendem um por vez, depois o quadradinho lima) e, depois de 1 s, "Abrindo o seu dia".
A peça é `src/components/Abertura.tsx`, com o mesmo símbolo e tamanho da abertura do celular (`expo-splash-screen`, que fica até a primeira
tela desenhar) e da web (`#abertura` em `public/index.html`, antes de o app baixar). `Esperar` (`src/app/_layout.tsx`) a mostra enquanto a conta
abre e os dados do aparelho são lidos; no aparelho novo, até chegar o que já está na conta. Nunca passa de 8 s. Com "reduzir movimento", fica parada.

## Compartilhar nos stories (28/12/2026)

O Nivo fica "social" só pela imagem que a pessoa manda para fora (Marcel): sem perfil, seguidores nem feed. `src/compartilhar/`:
`contas.ts` (sem tela, testes em `contas.test.mjs`: o recap da semana de segunda a domingo, o marco pelo total de vezes, nunca sequência,
a etapa a que a pessoa chegou e a medida do mês), `Cartao.tsx` (o cartão 9:16 em Papel, Tinta ou Lima, desenhado em 360 × 640 e salvo em
1080 × 1920; fixo, não segue o tema) e `enviar.ts` (react-native-view-shot e o compartilhar do sistema; na web, html2canvas-pro e o
compartilhar do navegador ou baixar). Telas: `/semana` (o recap em 4 telas que se tocam) e `/compartilhar?tipo=semana|marco|etapa|medida`.
Entradas: no Hoje, "Sua semana está pronta" (domingo das 18h ao fim da segunda), "Compartilhar" na linha do hábito que bateu um marco e
"Compartilhar a etapa N de M" por 2 dias depois do "Cheguei"; em Você, "Sua semana"; na página do hábito que se mede, "Compartilhar o mês".
Peso (`tipo: 'numero'`), kg, kcal e o objetivo de dinheiro nunca entram; ciclo e remédios não moram nos planos.
Abrir direto no story do Instagram e do Facebook pede um App ID da Meta; no Snapchat, o client ID do Creative Kit. Até lá, todos os botões
abrem o compartilhar do sistema (`DESTINOS` em `enviar.ts`).

## Apagar o hábito e a tarefa no próprio item (28/12/2026, versão 0.6.8)

Marcel: o apagar não fica escondido no Editar do plano. A página do hábito (`/habito/[plano]/[id]`) tem "Apagar este hábito" no fim;
a tarefa de plano ganhou página (`/passo/[plano]/[id]`: marcar e "Apagar esta tarefa"), aberta pelo Hoje e pela lista do plano. Os dois
com Desfazer (`tirarDoPlano` e `devolverAoPlano` na loja: o feito e o registro voltam juntos). A tarefa solta (frente 03) já tinha.
No Hoje, "Parar de…" e Peso não têm círculo nem entram na conta do dia; o sono se anota na página (sem círculo nem "+0,5 h") e conta
O "Parar de…" (também o contador de dias desde uma data) conta a partir de `Habito.desde` (qualquer dia até hoje: no plano à mão, no Editar da página do hábito ou pela IA, que manda o dia e o mês ou os dias atrás e o código faz a data, `desdeQuando` na `nivo-ia`); sem ele, o que o Trazer do Homya guardou em `extras.parar.desde`, senão o começo do plano. Leia sempre por `pararDo()` (`src/blocos/habitos/tipos.ts`).
quando a noite foi anotada (`jeitoNoHoje` em `src/blocos/habitos/agora.ts`).
Trazer do Homya de novo não traz de volta o que a pessoa apagou: os ids que vieram do Homya e saíram (área, plano, hábito, tarefa, item
da 03) ficam em `homya-tirados`, junto com os hábitos (`src/importar/tirados.ts`, testes em `tirados.test.mjs`). A cópia é de mão única:
apagar no Nivo não muda o Homya.

## Dados

- `src/dados/tipos.ts`: a Área (nome e cor) e o Plano (`area`, `habitos` com dias da semana, hora e `medida` opcional, `tarefas` com o dia depois do início, `rotina`, `dicas`).
- **Entrar** (`src/app/entrar.tsx`): só com o Google e a Apple (28/12/2026), que entram e criam a conta; "Entrar com e-mail e senha" fica numa linha para as contas que já existem. Sem nenhum dos dois ligado no Supabase, volta o formulário de e-mail. Passos para ligar: [docs/entrar-sso.md](docs/entrar-sso.md). Desde a 0.8.12 (31/12/2026) o Google entra sem passar pelo endereço do Supabase: no Android, a janela do próprio Google (`@react-native-google-signin`); na web em homya.app, o botão oficial do Google (`BotaoGoogleWeb`). No iPhone também, com o "Skip nonce checks" ligado no provedor Google do Supabase (`GOOGLE_NATIVO_IOS` em `src/conta/provedores.ts`). Desde a 0.8.13, a Apple na web abre a janelinha da Apple pelo homya.app.
- `src/dados/loja.tsx`: tudo fica no aparelho (AsyncStorage, funciona sem internet e sem conta). Com login, as áreas, os planos aceitos, os feitos e os registros
  (quanto foi anotado no dia de um hábito que se mede) sobem para o banco e, ao entrar em outro aparelho, o mais recente ganha. A conversa e as propostas não aceitas ficam só no aparelho.
- `src/dados/fila.ts`: a **fila de gravações**. O que muda entra na fila (tabela + id), que fica guardada no aparelho e sobe um envio por vez;
  o que falha volta e tenta de novo com espera crescente (2 s até 1 min), quando a internet volta e quando o app volta para a frente.
  Erro que não adianta repetir (tabela que não existe, dado recusado) sai da fila e o dado fica no aparelho.
  **Leitura por partes**: a primeira leitura da conta é completa; as seguintes pedem só o que mudou desde a última (com 1 dia de folga,
  porque a hora vem do relógio de cada aparelho), ao abrir e ao voltar para o app, no máximo a cada 5 min.
- `src/dados/ia.ts`: com login chama a função `nivo-ia`; sem login responde a IA de demonstração (`src/dados/exemplo.ts`: corrida, estudo, sono, leitura, juntar dinheiro).
- `src/dados/juntar.ts`: **o objetivo de dinheiro é um plano** (Marcel, 27/12/2026: o Nivo apoia o plano e não vira app de finanças). `Plano.juntar` guarda quanto juntar,
  até que mês e o que a pessoa guardou (centavos); cada etapa pode ter `juntado` (quanto ter ao fim dela). A página do plano mostra quanto falta, o ritmo e "Guardei"/"Tirei" com Desfazer;
  o Nivo preenche `juntar` no `propor_plano`, e à mão é "É para juntar dinheiro", na tela "Mais alguma coisa?". O Dinheiro completo da frente 04 (contas, gastos, renda, dívidas, 50/30/20)
  está fora das telas e da IA (`DINHEIRO_COMPLETO` em `src/blocos/dinheiro/ligado.ts`), sem apagar nada; os objetivos de guardar dele e os do Homya viram planos de juntar.

## IA (função `nivo-ia`)

`supabase/functions/nivo-ia/index.ts`: recebe as últimas 20 mensagens, confere o login e o limite do dia (30 mensagens, `usar_ia()`),
e conversa no **Haiku** (`claude-haiku-5-5`, esforço baixo). Quando já dá para montar ou mudar um plano, o Haiku chama `montar_plano`
e o **Sonnet** (`claude-sonnet-5-6`, esforço médio, reserva automático em caso de recusa) monta o plano com `propor_plano` (esquema estrito);
o app mostra o cartão. Escolha do Marcel (22/12/2026), pelo custo: cerca de R$ 2 por assinante por mês no uso moderado. A chave fica só na função:
`supabase secrets set ANTHROPIC_API_KEY=...` e `supabase functions deploy nivo-ia`.

**O Nivo (frente 05, 26/12/2026).** O assistente se chama Nivo nos textos. A função está em partes:
- `blocos.ts`: os **blocos** do Nivo, cada coisa que ele vê, cria ou muda (hoje: `ver_capacidades`, `montar_plano`, `lembrar`, `esquecer`), com o esquema e as tabelas que toca.
  As instruções e o "o que você sabe fazer?" saem desta lista. Frente que cria tabela acrescenta o bloco dela, ou um motivo em `SEM_BLOCO`; o teste de cobertura confere.
  Apagar ou mudar 3 ou mais coisas pede o sim da pessoa antes (regra de todos os blocos). O que ainda não faz fica em `AINDA_NAO`; o que é da casa responde "isso fica no Homya".
- `instrucoes.ts`: o começo fixo (no cache) e a parte de cada pessoa (memória e o dia), depois dele.
- `datas.ts`: datas no código: hoje em São Paulo, as semanas do plano pela soma das etapas e a data de chegada.
- O plano agora tem `etapas` (nome, o "cheguei" e as semanas) e `usou` (onde usou o que o Nivo sabe da pessoa). A resposta traz ainda `chegada`, `lembrou` e `esqueceu`
  (para o app mostrar "Guardei: …" com Desfazer). O app de hoje ignora os campos novos; as telas vêm depois da frente 01.
- Memória ("O que o Nivo sabe de você"): tabela `memoria` (`20261226220000_f05_memoria.sql`, até 80 itens por pessoa). Sem a tabela no banco, o Nivo conversa sem memória.
- Plano da conversa: o app manda `plano` (o resumo do plano que a conversa cuida); com ele, a função põe o plano no contexto e conta o plano que sair como ajuste.
- Áreas: o app manda `area` (a área da conversa) e `areas` ([{ id, nome }]); sem a lista, a função lê a tabela `areas`. A resposta traz `area` { id, nome, nova } para a prévia já vir marcada; área nova o app cria só no "Começar este plano".
- Parar: o app cancela o pedido e a geração para junto (`signal`).
- Testes sem rede nem banco: `deno test -A --node-modules-dir=none supabase/functions/nivo-ia`.

## Banco (Supabase `nivo`)

O banco do Nivo de vagas foi limpo em 22/12/2026 (com o ok do Marcel). O esquema novo está em `supabase/migrations/20261222010000_nivo_pessoal.sql`:
`planos` (o documento do plano aceito; chave `owner_id` + `id`), `feitos` (hábito por dia ou tarefa) e `privado.uso_ia` (mensagens por dia), tudo com RLS por `owner_id`.
`20261222100000_nivo_registros.sql`: `registros` (o valor do dia de um hábito que se mede, pela chave do feito). Sem ela no banco, os registros ficam só no aparelho.
`20261226215107_f01_areas.sql` (frente 01): `areas` (nome e cor; a área de cada plano fica no documento dele). Sem ela, as áreas ficam só no aparelho.
Quem já tinha planos antes das áreas ganha uma área "Meus planos" com eles, para nada sumir.
`20261226220000_f05_memoria.sql`: `memoria` ("O que o Nivo sabe de você": texto, assunto, quem escreveu), RLS por `owner_id`.

## Rodar

```bash
npm install
npm run web          # abre no navegador
npm run build:web    # gera a pasta dist (o site publicado)
npm run tipos        # confere os tipos
```

## Funil

`src/lib/funil.ts` conta, uma vez por dia por pessoa, só o tipo da ação: `abriu`, `criou_area`, `plano_proposto`, `plano_comecado`,
`marcou_passo`, `conversou`. Nunca o conteúdo. Fica no aparelho e sobe junto com a fila, só com login, para a tabela `eventos`
(migração `20261226224738_f01_funil.sql`: cada pessoa só grava os seus e não lê nenhum; o painel lê com a service_role).

## Versão e "Atualize o Nivo"

A versão fica em `public/versao.json` (`versao` e `minima`; suba junto `app.json` e `package.json`). O app compara a sua com a do site ao abrir e
ao voltar para a frente, no máximo a cada 30 min (`src/lib/versao.ts`): versão nova mostra a linha "Versão nova do Nivo · Atualizar" no alto;
abaixo da `minima` (quando o banco mudou e o app velho não funciona mais), a tela inteira "Atualize o Nivo" (`src/components/Atualize.tsx`).

## App do celular (EAS)

`eas.json` (perfis `desenvolvimento`, `teste` e `loja`), ícones e abertura em `assets/` (gerados por `python3 tools/icones.py`), `app.json` com
`app.nivo` e o tema que segue o aparelho. Falta a conta: ver o PR da frente 01 (Expo, Apple e Google).

## Widgets dentro do Hoje (28/12/2026)
Números que a pessoa escolhe e ficam logo abaixo da frase do Hoje, em duas colunas, sem caixa (no Seda, num cartão de vidro). Até 6.
Não confundir com o widget da tela do celular (seção seguinte).
- Tipos (`src/blocos/widgets/regras.ts`): **contador** (nome e data: conta os dias desde uma data passada ou os que faltam até uma futura),
  **hábito** (o número de hoje do que se mede, os dias sem do "Parar de…", o último peso, ou os dias feitos nos últimos 7), **sua semana**
  (passos feitos nos últimos 7 dias contra os 7 de antes) e **dinheiro guardado** (o objetivo de juntar).
- Pôr, mudar a ordem e tirar (com Desfazer) em `/widgets` (`src/app/widgets.tsx`), pelo "Editar os widgets" (ou "Pôr um widget no Hoje") no fim do Hoje.
  Tocar num widget abre o hábito ou o plano; o contador e a semana abrem a página dele.
- A lista fica nos extras dos hábitos (`habitos/guardar.ts`, chave `widgets-hoje`), que já sobem para a conta (documento `habitos` da `dados02`): sem migração.
  A IA também põe: tipo `widget` no criar por frase da `nivo-ia` (contador com `desde` para data passada ou `em_dias` para a que vem; hábito e
  objetivo pelo nome em `widget.de`); o app acha pelo nome nos planos ativos e grava com `porWidget()` (`widgets/guardar.ts`), com Desfazer.
- Testes: `node --import ./testes/frente-02/ts.mjs --test src/blocos/widgets/regras.test.mjs`.

## Widget do Hoje (frente 02, E2)

`expo-widgets` (com `@expo/ui`), configurado em `app.json` (plugin `expo-widgets`, grupo `group.app.nivo`, alvo `app.nivo.ExpoWidgetsTarget`).
- iPhone: um widget "Hoje" com pequeno, médio, e na tela bloqueada o retangular, o redondo e o de uma linha (só o número, nunca o nome
  de um passo). Desenho em `src/widget/HojeWidget.ios.tsx` (SwiftUI pelo `@expo/ui/swift-ui`).
- Android: "Hoje" (4 × 2, com os próximos passos) e "Hoje pequeno" (2 × 2), em `src/widget/HojeWidget.android.tsx` (Glance pelo
  `@expo/ui/jetpack-compose`). O Android não diz ao widget o tamanho dele, por isso são dois. Não há widget na tela bloqueada.
- A função com `'widget'` roda fora do app: sem hooks, sem imports, sem nada de fora dela (as cores estão escritas lá dentro, iguais
  às de `src/tema/cores.js`; mudou uma cor do Caderno, mude ali também).
- Dados: `src/widget/AtualizarWidget.tsx` (na raiz) monta hoje e amanhã com `src/widget/resumo.ts` e grava quando muda e quando o app
  vai para o fundo. O widget escolhe o dia pelo relógio; no iPhone a linha do tempo vira o dia à meia-noite e, depois de amanhã, pede
  para abrir o Nivo. Sem login, só "Entre no Nivo". O nome do remédio nunca vai, só "Remédio das 08:00".
- Tocar abre o Hoje (`nivo://`). Marcar no widget fica para depois: o toque só existe no iPhone (iOS 17) e chegar à fila do app sem
  perder nada é outro trabalho.
- Testes: `node --import ./testes/frente-02/ts.mjs --test testes/widget/*.test.mjs`. Não roda no Expo Go nem no navegador
  (`HojeWidget.tsx` não faz nada na web). Conferir o desenho sem aparelho: `npx expo prebuild --no-install` numa cópia e
  `node node_modules/expo-widgets/scripts/build-layout-registry.mjs <cópia> ios|android <saída.json>` (monta o que o build monta).

## PWA

- `public/manifest.json`: nome, cores, ícones (`public/icons`).
- `public/sw.js`: abre rápido e sem internet (a página vem da cópia guardada e a nova é buscada por trás; versão nova recarrega uma vez).
- `src/lib/pwa.ts`: registra o service worker e guarda o pedido de instalação; `src/components/Instalar.tsx` é o aviso.

## Publicar (Cloudflare Workers, como o homya.app)

No painel do Cloudflare: Workers & Pages › Create › Import a repository › `Marcel-Assis/nivo`.
Build command `npm run build:web`, deploy command `npx wrangler deploy` (o `wrangler.jsonc` já aponta para a pasta `dist`).
Cada merge na `main` publica sozinho. O endereço é **https://homya.app/nivo** (Marcel, 31/12/2026): o Worker do Homya entrega este Worker
em `/nivo` (ligação `NIVO`, `worker/index.ts` do homya-app). O build põe a web em `dist/nivo` com o caminho `/nivo` (`app.config.js`,
`scripts/raiz-da-web.js`), sem mexer nos builds das lojas. `nivo.<sua-conta>.workers.dev` continua funcionando para quem já usava.
As páginas das lojas (`/nivo/privacidade`, `termos`, `suporte`, `excluir-conta` e a apresentação `sobre`) são arquivos do homya-app.
O navegador guarda as coisas dos dois apps juntas no homya.app: chave nova no aparelho começa com `nivo-` (`src/lib/endereco.ts`).


### Roda da Vida, parte 4 (30/12/2026, versão 0.8.1)
- Nas telas, o plano se chama **objetivo** ("Começar este objetivo", "Seus objetivos"); no código e no banco continua `plano`.
- A IA do Nivo recebe o número da roda e a nota de cada área (`perguntar(..., naRoda)` em `src/dados/ia.ts`) e sugere uma área por vez.
- Na conversa de um objetivo, uma tarefa ou um hábito pedido entra nele, na etapa de agora, sem refazer (`criar.no_plano` na `nivo-ia`, `Criar.noPlano` no app).
- Você mostra só a linha "Seus objetivos"; o placar dos 7 dias fica na página de cada objetivo.

- 0.8.2: cada área tem a sua memória (`memoria.area`, migração f05_memoria_area): o Nivo guarda o fato de uma área com o apelido dela, e a conversa daquela área não vê o que é só de outra; Você › O que o Nivo sabe mostra "Só de Saúde". O projeto que a IA cria nasce como objetivo com etapas (`porFrase.ts`). A função `nivo-ia` vai pelo conector do Supabase (versão 29).
- 0.8.3: as áreas se ligam (`Plano.ajuda`): na página do objetivo, "Ligar a outras áreas" (chaves); na área, o bloco "Também ajudam X" com os objetivos de outras áreas. Só mostra: os passos somam na área do objetivo. Pela conversa, o Nivo prepara `mudar_area`, `apagar_area` (pergunta antes, no lugar, e tem Desfazer), `mover_objetivo` e `ligar` (os dois últimos só na conversa do objetivo), com a prévia e o botão Mudar, Apagar, Levar ou Ligar.

### Roda da Vida, parte 5 (30/12/2026, versão 0.8.4)
- **Projetos juntaram com os objetivos**: cada projeto vira um objetivo com o mesmo id e as mesmas etapas (`paraObjetivo` em
  `src/blocos/projetos/regras.ts`; o prazo vira o fim da etapa, a etapa feita vira "cheguei" no dia em que foi feita, sem prazo = 2 semanas).
  A conversão roda sozinha (`JuntarProjetos.tsx`, no `_layout`) depois que as duas lojas leram a conta; o projeto fica guardado em `itens` com
  `virou`. O bloco Projetos saiu da área; `/projeto/<id>` abre o objetivo; o projeto pela IA nasce como objetivo (porFrase). Testes em
  `src/blocos/projetos/regras.test.mjs`. A roda conta o "terminado" no dia do último "cheguei", quando há.
- **A rotina do objetivo** (os blocos de hora que o Nivo sugere) saiu do Hoje e fica recolhida em "Horários sugeridos" na página do objetivo.
- **As perguntas de cada área** (`perguntasDa` em `src/dados/comoEsta.ts`, tela `/area/perguntas`): a frase do começo e 3 ou 4 a mais, com as
  mesmas 5 respostas; a nota é a média, ajustável, e vira a base da área. As respostas ficam na nota (`NotaArea.respostas`, sem tabela nova).
  O convite aparece ao entrar na área enquanto não respondeu ou com a nota de mais de 30 dias ("Agora não" guarda 30 dias no aparelho).
  Saúde: 3 frases de exame, dor e tratamento (ids `s:`) só depois do aceite de saúde; desligar os dados de saúde tira essas respostas.
  `respostasEmTexto` dá as respostas sem as de saúde, para a IA.
- 0.8.5: a Roda da Vida vira barras (Marcel, 31/12/2026, entre três opções com menos cor): uma linha por área com o nome, o número e a barra, a nota em tinta e o que os objetivos somaram em lima. Sem as cores das áreas.

### Treino como o Homya (31/12/2026, versão 0.8.6)
- Página do treino: "Recorde" no exercício que bateu a marca hoje, **Seus números** (treinos e volume da semana, treinos no mês) e **Recordes**, que abrem `/exercicio` (recorde, melhor volume, gráfico do maior peso de cada treino, cada vez que fez). Contas em `src/blocos/habitos/treino.ts` (`recorde`, `evolucao`, `resumoDoPeriodo`).
- Série por série: o círculo de cada série grava na hora e começa o descanso (padrão 90 s, +30 s, Pular, vibra no fim); "Anotar todas" grava de uma vez.
- **O gráfico do Nivo é um só**: `src/components/Barras.tsx` (barras no cinza do anel, destaque em tinta com o quadradinho lima, alvo e média tracejados, tocar mostra o valor). Gráfico novo usa ele.
- A IA monta as fichas: hábito com `jeito: 'treino'` e `treino` (fichas, exercícios com séries e repetições, descanso) no `propor_plano` da `nivo-ia`; o app limpa com `treinoDaIA` e grava as fichas nos extras do hábito já na proposta (o cartão mostra).


### Planos personalizados em todas as áreas (31/12/2026, versão 0.8.9)
- As respostas de "Como está a área" chegam ao Nivo (`comoDaArea` em
  `src/dados/comoEsta.ts`, `como` em cada área do pedido; `limparComo` e `textoDoComo` na `nivo-ia`): a frase e a resposta da última vez, para o
  plano começar pelo que está em Nada ou Pouco. As de saúde só vão com o aceite de saúde, à parte, e o servidor confere o aceite de novo.
  Na conversa de uma área, só as dela. Área com outro nome também tem perguntas: sinônimos usam as da área pronta (Trabalho = Profissional,
  Finanças = Dinheiro, Corpo = Saúde…) e o resto ganha 4 perguntas gerais (ids `g:`).
- A conversa da `nivo-ia` usa o mesmo system em todas as voltas (um `lembrar` no meio mudava a memória do contexto e a volta seguinte dava 400).
