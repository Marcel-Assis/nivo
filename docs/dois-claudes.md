# O Nivo feito por dois Claudes: tudo o que foi decidido e como trabalhar junto

> Escrito em 26/12/2026 pela **conta H** (a conta do Claude que também faz o Homya), a pedido do Gus:
> "fazer por aqui e pela outra conta, consegue passar tintim por tintim num documento pro claude ler por lá?".
> Quem lê: a **conta N** (a conta do Claude que começou o código do Nivo, PRs #4 a #6). As duas contas não se falam;
> o Gus leva recados, e o arquivo [status-frentes.md](status-frentes.md) guarda o que cada lado está fazendo.
>
> A divisão de frentes da seção 4 foi **aprovada pelo Gus em 26/12/2026 21:22Z** ("Aprovar como está"). O resto são decisões já tomadas, com quem e quando.

**Conta N, ao ler isto, faça nesta ordem:**
1. Leia este documento inteiro e o [status-frentes.md](status-frentes.md).
2. A divisão da seção 4 já tem o ok do Gus. Se vir um problema nela, diga a ele antes de começar.
3. Comece a **frente 01** (seção 3.2 diz o tamanho), numa branch nova a partir da `main`, e marque-a como sua no `status-frentes.md`.
4. Corrija o `AGENTS.md` e o `LEIA-ME.md` para o que está na seção 2 (menu, Caderno, Nivo, Hoje junto) no primeiro PR da 01.

Índice
1. Como chegamos aqui
2. O que o Nivo é (tudo o que já foi decidido)
3. O estado real do repositório hoje, comparado com a lista dos 100%
4. Como os dois lados trabalham juntos sem conflito (aprovado)
5. O que espera o Gus ou o Marcel
6. Onde está cada material

---

## 1. Como chegamos aqui

- 22/12/2026: o Gus e o Marcel separaram os produtos. O **Homya** fica 100% casa (tudo compartilhado entre quem mora junto). O **Nivo** é o app pessoal (tudo individual). O Nivo de vagas saiu deste repositório (código e banco limpos, com o ok do Marcel).
- 22/12: a conta N fez a primeira versão do Nivo (PRs #4, #5, #6): Hoje, Conversa, Planos, Você, a função `nivo-ia`, hábitos que se medem, visual "papel, tinta e um degrau lima", combinado com o Homya na versão 4.
- 22/12 a 25/12: do lado da conta H (que não tinha escrita aqui), saíram o desenho, a lista do que falta, a integração pelo lado do Homya, as lojas e o marketing. Tudo foi passado pelo Gus em pacotes (pastas `nivo-*` dos arquivos do projeto). **Parte disso muda o que está no código** (seção 2 e 3).
- 26/12: o Marcel deu escrita ao Gus (GitHub `Ghostavio`) neste repositório e escreveu o README novo (já com Áreas, Nivo, Caderno e Seda). A partir de agora **as duas contas mexem no código do Nivo ao mesmo tempo**.

## 2. O que o Nivo é (tudo o que já foi decidido)

### 2.1 Posicionamento
- **"Nivo é um organizador pessoal com coach particular."** (Gus, 25/12/2026 01:29Z). O coach é o Nivo.
- Frase de marca: **"Diga aonde quer chegar. O Nivo monta o caminho e refaz quando a vida aperta."** (plano de marketing, aprovado pelo Gus 24/12 22:46Z).
- Três provas que o produto precisa entregar: **lembra de você**, **refaz sem bronca**, **cabe na sua semana**. Rival mais perigoso: o ChatGPT; a resposta é "mostrar o dia 5" (o plano ainda vivo e ajustado no quinto dia).
- Público: quem estuda (concurso, idioma), quem trabalha em **escala** (12x36, 6x1, turnos: nicho brasileiro pouco disputado) e quem quer cuidar de si com constância.
- Tom: sem culpa e sem bronca. Nada zera, ninguém "perde a sequência", o que ficou para trás não amontoa. Linguagem bem simples, para leigo entender (regra do Gus para os dois apps).

### 2.2 O modelo: as áreas organizam, o Hoje executa (Gus, 24/12 21:56Z a 21:58Z)
É a mesma ideia do Homya, aplicada à vida pessoal.
- **Menu de 3 palavras: Áreas · Hoje (no meio) · Você.** Substitui o "Hoje · Planos · Você" do código.
- **Áreas da vida** (Estudo, Saúde, Leitura, Dinheiro…, a pessoa cria as dela, com uma das 4 cores Céu, Pêssego, Menta, Lilás). Uma área por dentro é um **resumo em blocos** (Planos, Hábitos, Listas, Anotações e os outros que a pessoa ligar), cada bloco com o seu +. Bloco que a pessoa não usa não aparece.
- Um **plano mora dentro de uma área**. O plano deixa de ser o centro de tudo: é um dos blocos.
- **Hoje** junta o que é de hoje de todas as áreas, **agrupado por área**, com a frase grande no alto ("Faltam 4 coisas, uns 50 minutos.") e a "versão curta" do dia pelo Nivo.
- **Você**: constância ("21 dias com algum passo" + pontinhos), "O que o Nivo sabe de você", Aparência, Plus, avisos, conta, ajuda e "Abrir o Homya" (só para quem trouxe as coisas do Homya).
- O assistente fica **na primeira linha de toda tela**, com microfone.
- Começar: "Aonde você quer chegar?", até 3 perguntas, prévia do plano. Sem conta no começo: os dados ficam no aparelho até a pessoa entrar.

### 2.3 O Nivo (o assistente)
- **Nome: Nivo**, o mesmo do app (Marcel, 27/12/2026: deixou de se chamar Ivo; onde confundir o app com a IA, "a IA do Nivo"). Antes: Ivo (Gus, 24/12 23:14Z). Em todo texto que a pessoa lê: "Pergunte ao Nivo", "O que o Nivo sabe de você". O app continua Nivo (Nivo Plus, Nivo claro). No código pode ficar `assistente`/`ia`. Isso troca "o assistente é o próprio Nivo, sem personagem" e o "Assistente próprio, o Nivo" do combinado v4.
- **Qualquer objetivo em texto livre** (Gus, 25/12 04:26Z): competências ("liderança e comunicação"), carreira, dinheiro, saúde, estudo, mudança de vida. Nada de lista fechada de tipos de plano.
- Monta a **estratégia inteira**: até 3 perguntas (ponto de partida, prazo, tempo livre) → etapas com o que conta como "cheguei" → hábitos e tarefas na semana, com dias e horas que cabem na rotina e na escala → data de chegada. Mostra a prévia e **só grava depois do sim**; a pessoa edita qualquer parte antes.
- Objetivo vago ou grande: propõe um primeiro recorte em vez de recusar. Objetivo que pede profissional (saúde, dívida grave, jurídico): monta o que dá e diz onde procurar ajuda.
- Refaz quando a vida muda ("Você ficou 4 dias fora. Tudo bem." + 3 caminhos + data nova). Revisão da semana mede o avanço da etapa.
- **Datas, carga da semana e cálculo da chegada ficam no código**; a IA propõe o conteúdo.
- O Nivo sabe o que alcança: **blocos (ferramentas) registrados** para cada coisa que o app vê, cria e muda, chamando as mesmas regras do app com o RLS da pessoa; instruções geradas a partir dos blocos; teste de cobertura (toda tabela tem bloco ou motivo escrito). Modelo no Homya: `supabase/functions/homya-mcp/blocos.ts`, `nucleo.ts`, `executar.ts`.
- Fora do alcance: o que é da casa responde "isso fica no Homya" (e oferece "Abrir o Homya" a quem usa os dois).
- Mudança grande (3 ou mais coisas apagadas ou mexidas) pede prévia e confirmação. Botão de parar; pedido parado não conta.
- Voz pelo reconhecimento do próprio aparelho; microfone **opcional** no Android (permissão obrigatória tira aparelhos da Play; já aconteceu no Homya).
- Custo: **no máximo R$ 3 por assinante por mês**. Cache do começo fixo do contexto, Haiku no dia a dia, modelo maior só para montar e refazer plano. (O código já usa Haiku na conversa e Sonnet para montar: está no caminho.)
- Antes do primeiro pedido, janela "Antes de começar" com o ok para mandar dados à Anthropic (regra 5.1.2(i) da Apple). "Avisar sobre esta resposta" na conversa (política de IA generativa da Play).

### 2.4 Memória no centro: "O que o Nivo sabe de você" (Gus, 24/12 22:00Z)
- É o que faz do Nivo um assistente pessoal de verdade. Preferências (horário em que rende, tempo livre, gostos, o que já não funcionou) entram na criação e no ajuste dos planos, nas sugestões do Hoje e nas respostas.
- **Sempre à vista, editável e apagável.** O Nivo **diz quando usou** uma preferência ("pus de manhã porque você rende mais cedo").

### 2.5 Visual: o tema Caderno (padrão) e o tema Seda (extra)
Tudo o que foi decidido sobre temas e design. As referências estão **neste repositório**, em [referencias/](referencias/) (copiadas dos arquivos do projeto do Gus em 26/12):
- `referencias/caderno/`: pranchas `m1-comecar`, `m2-hoje`, `m3-planos`, `m4-voce`, `m5-areas`, `0-identidade` (só o símbolo e o nome valem; as cores e as telas dessa prancha são da v1 superada), `min.css` (medidas e cores exatas) e o `LEIA-ME.md` do desenho.
- `referencias/seda/`: prints aprovados `v2-1-telas.png` e `v2-2-claro-aparencia.png`, `seda2.css` (medidas exatas do vidro, das linhas, do menu e da Aparência), `LEIA-ME.md` e `fundos/` (o papel de parede Vidro nas 4 cores, claro e escuro, os mesmos de `assets/images/fundos` do homya-app).
- `referencias/hoje-junto/2-hoje-do-nivo.png`: o Hoje do Nivo com o bloco "Da casa" (aprovado).

**Histórico, para não voltar atrás:** o código tem o visual "papel, tinta e um degrau lima" com cartões (proposta v1 do Marcel, 22/12), que substituiu o "Cromo". Em 24/12 o Gus aprovou o **minimalista** como padrão oficial ("gostei muito do estilo, pode salvar como padrão oficial", 21:58Z); em 25/12 04:34Z ele ganhou o nome **Caderno**. O Seda foi desenhado primeiro na versão minimalista (v1, recusada) e depois **igual ao Homya** (v2, aprovada 24/12 23:19Z). Valem só o Caderno e o Seda v2 abaixo.

#### Caderno (o padrão do Nivo)
- **Princípio:** quase só texto. **Nada de cartão, contorno ou sombra.** A hierarquia vem só do tamanho da letra, do peso e do espaço; texto secundário em cinza.
- **Cores (claro, o padrão):** fundo Papel `#F4F2EC`, texto Tinta `#15140F`, secundário `#5C5A52`, círculo vazio `#E4E1D8`, botão `#15140F` com texto `#FFFFFF`.
- **Cores (escuro, segue o celular ou escolha):** fundo `#100F0C`, texto `#F2F0E8`, secundário `#A9A699`, círculo vazio `#24231F`, botão `#F2F0E8` com texto `#100F0C`.
- **Lima `#D7FF3C`: a única cor forte, e um destaque só: o marca-texto.** No claro, uma faixa lima atrás da palavra, de 60% a 96% da altura da linha (`linear-gradient(transparent 60%, lima 60%, lima 96%, transparent 96%)`), texto continua em tinta. No escuro, sem faixa: a palavra fica em lima. Vai só no que avança ou foi escolhido: quanto falta hoje, o nível atual, a escolha feita, a aba ativa, a ação principal, uma sequência em dia. **Nunca texto lima sobre fundo claro.**
- **Cor de cada área** (só num ponto de 8 px, nunca em fundo de cartão): Céu `#3D8BDB`, Pêssego `#E07A3A`, Menta `#3FA866`, Lilás `#8A6CF0`. (O código hoje usa tons pastel `p1`–`p4` como fundo de cartão; isso sai.)
- **Letras:** títulos em **Bricolage Grotesque** 700 (espaçamento -0,03em a -0,04em); o resto em **Instrument Sans**. Tamanhos da prancha: título da aba 40 px; frase grande 26 px peso 600; título de bloco 22 px; item de lista 18 px peso 600; texto 17 px; secundário 15 px; rótulos 14 px.
- **Ícones:** Lucide, traço 2, 20 px, só onde ajudam (microfone, setas, +, check, lápis).
- **Símbolo:** escada de 3 degraus com um quadradinho no alto (aonde você quer chegar), **em lima sobre um quadrado de tinta** (Marcel, 26/12/2026 21:32Z, opção A "Escada e pingo lima": o ícone escuro vai no celular, o lima fica para a loja). No nome "nivo", o quadradinho lima é o pingo do "i". Já está no código (`Simbolo` e `Logo` em `ui.tsx`, ícones por `tools/icones.py`).
- **Assistente na primeira linha de toda tela:** uma linha de 48 px, sem caixa: o quadradinho lima de 22 px (cantos 6 px) à esquerda, a sugestão da tela em cinza ("Pergunte ao Nivo…") e o microfone à direita.
- **Cartão principal vira frase grande:** "Faltam 4 coisas, uns 50 minutos." em Bricolage 26 px, com o número no marca-texto.
- **Listas:** título de 18 px e, embaixo, uma linha cinza de 15 px com o ponto da área e o detalhe. Para marcar, **círculo cheio e suave de 44 px à direita, com um anel fino que dá 3:1** (Marcel, 26/12). Feito = círculo de tinta com o check e o título riscado em cinza.
- **Blocos de uma área:** cabeçalho de 44 px com o título do bloco em Bricolage 22 px e o + à direita; as linhas mostram o nome à esquerda e o estado em cinza à direita.
- **Menu:** três palavras embaixo (Áreas · Hoje · Você), toque de 44 px; a ativa em negrito com o marca-texto (no escuro, em lima). Sem pílula, sem vidro.
- **Ações:** texto em negrito com seta ("Usar a versão curta →") ou com + ("+ Nova área"), 18 px. **Só o passo final de um fluxo tem botão cheio** de tinta, pílula de 54 px (Continuar, Começar amanhã, Ajustar o plano).
- **Escolhas:** linhas de texto de 20 px; a escolhida em negrito, com o marca-texto e o check.
- **Conversa:** sem balões. A fala da pessoa em negrito, alinhada à direita; a do Nivo em texto normal.
- **Constância:** a frase "21 dias com algum passo" e uma linha de pontinhos dos últimos dias. Nada zera.
- **Grupos do Hoje:** o nome da área em 14 px cinza com o ponto da cor, depois as linhas dela.
- **Contraste (a resolver, depende do ok do Gus):** o círculo vazio dá cerca de 1,2:1, e o que se toca precisa de 3:1. No Homya o Caderno resolveu com um anel fino de 3:1 em volta do círculo cheio (3,2:1). Proposta: o mesmo aqui.
- **O que cada prancha mostra:** `m1` começar ("Aonde você quer chegar?", 3 perguntas, prévia numerada); `m2` o Hoje claro e escuro e a "versão curta"; `m3` um plano por dentro (caminho e data de chegada) e "Você ficou 4 dias fora. Tudo bem." com 3 caminhos e a data nova; `m4` Você (constância, "O que o Nivo sabe de você", Plus em uma frase com dado real, "Abrir o Homya"); `m5` a lista de áreas, uma área em blocos e o Hoje agrupado por área. Onde a prancha diz "O que o Nivo sabe de você", leia "O que o **Nivo** sabe de você".

#### Seda (tema extra, igual ao Homya)
Escolha do Gus (24/12 23:12Z): **o Seda do Nivo fica igual ao Homya Seda**, com as telas e as funções do Nivo. Prints `referencias/seda/v2-*` aprovados (23:19Z). Guia do Seda no Homya: https://claude.ai/artifact/5KguJ1Af3G3fhkGKGbCmTd; cores no código do Homya: `src/tema/seda.ts`.
- **Fundo:** o papel de parede **Vidro** na cor escolhida (`referencias/seda/fundos/vidro-<cor>.jpg` e `vidro-claro-<cor>.jpg`), alinhado ao alto, cobrindo a tela.
- **Escuro (o padrão do Seda):** fundo `#050607`, superfície `#1E1E1E`, texto `#ECECEC`, secundário `#A8A8A8`, barra `#2E2E2E`, linha `#FFFFFF12`, botão invertido `#ECECEC` com texto `#0D0D0D`.
- **Claro:** fundo `#F7F8F8`, superfície `#FFFFFF`, texto `#0D0D0D`, secundário `#5D5D5D`, barra `#E6E6E9`, linha `#00000012`, botão `#0D0D0D` com texto branco.
- **Cartões de vidro:** escuro `#1414149E` com desfoque de 22, borda `#FFFFFF14` (a de cima `#FFFFFF24`), raio 19, recheio 14×16, 12 px entre cartões. Claro: `#FFFFFFB3`, borda `#0000000F`, a de cima branca.
- **Campo do Nivo:** pílula de vidro de 44 px com o símbolo do Nivo, "Pergunte ao Nivo" em cinza e o microfone.
- **Cartão principal:** frase (22 px) com uma barra de 6 px (fundo da barra `#2E2E2E`/`#E6E6E9`, cheio na cor do texto).
- **Linhas da lista:** faixa de 3 px na cor da área à esquerda, título 16 px peso 500, detalhe 13 px cinza, e o **check de 24 px à direita** (anel de 1,5 px em cinza; toque de 44 px). Feito = check cheio na cor do texto, título riscado.
- **Menu de vidro flutuante:** 62 px de altura, raio 30, `#1E1E1EB8` com desfoque 20 (claro `#FFFFFFC7`); ícones de 22 px com a palavra em 11 px (Áreas, Hoje, Você); o **Hoje no meio num círculo de 46 px** que sobe 14 px, cheio na cor do botão quando ativo.
- **Cor de destaque, à escolha** (no lugar do lima): **Verde `#4CC38A` (padrão)**, Azul `#7AAEFF`, Âmbar `#F0A35E`, Ametista `#B79CFF`. No claro, os tons fortes: `#087450`, `#2A62C9`, `#A64F0A`, `#7A4FD1`. A cor só pinta a luz do fundo, o quadradinho do símbolo e a palavra em destaque (inclusive a aba ativa).
- **Ponto/faixa das áreas no Seda:** no escuro as 4 cores do Nivo; no claro, os tons fortes `#2F6FDB`, `#B4570B`, `#0A7F5A`, `#7A4FD1` (os do Nivo ficam abaixo de 3:1 no fundo claro).
- **Letra:** **Hanken Grotesk** em tudo no Seda (título 700, -0,035em). No Caderno seguem Bricolage + Instrument Sans.
- **Símbolo no Seda:** quadrado na cor de destaque, escada `#0D0D0D` no escuro e branca no claro.

#### Aparência (Você › Aparência)
- Opções: **Caderno claro (padrão)**, **Caderno escuro**, **Seguir o celular**, **Seda**. Escolhido o Seda, aparecem "Cor do Seda" (4 círculos de 40 a 44 px com o nome embaixo; o escolhido com anel) e "Fundo" numa chave **Escuro | Claro | Celular** (pílula com a escolhida cheia). No Seda a Aparência fica em cartões de vidro (print `v2-2-claro-aparencia`).
- Guardar a escolha no aparelho e na conta. Trocar o tema **não muda o layout**: as telas são as mesmas; o Seda troca peças (cartão, linha, menu) por variantes de vidro.
- **Cores só por nomes** num arquivo de tokens (nada de cor fixa nas telas). O `src/tema/cores.js` atual é a base; a frente 01 prepara a estrutura para vários temas e a 06 preenche o Seda.
- **Teste automático de contraste AA** para os quatro jeitos (Caderno claro/escuro, Seda claro/escuro e as 4 cores): texto 4,5:1; texto grande e o que se toca 3:1. Modelo: `__tests__/seda.test.ts` do Homya.
- **No Homya é igual:** desde 25/12 (DEC-M-243) o Homya tem Você › Aparência › Estilo: Seda (padrão lá) ou Caderno. Lá as peças leem `caderno` de `useSeda()`, os títulos do Caderno usam Bricolage e o resto Hanken; o menu do Caderno tem ícone pequeno e palavra; o marcar tem anel fino de 3:1. Bom lugar para copiar soluções: `src/tema/seda.ts` (`CORES_CADERNO`) e `docs/product/padroes/interface.md` do homya-app.

### 2.6 Plus e limites (Gus, 24/12 22:46Z, "ok aprovado")
- **Grátis:** 2 áreas; hábitos, listas e anotações sem limite; 1 plano; refazer 1 vez; **10 conversas com o Nivo por mês**; memória vê e edita; revisão da semana só o resumo.
- **Plus:** **R$ 19,90/mês ou R$ 159,90/ano**; vitalício R$ 399,90 uma vez, só as 200 primeiras vagas, com os mesmos limites do mês (Marcel, 27/12/2026; substitui o fundador). Áreas sem limite; 3 planos novos/mês; refazer até 10/mês; conversas **100 no 1º mês e 50/mês depois**; revisão com o ajuste pronto para aceitar.
- Só conta a conversa com o Nivo. Marcar, criar e editar à mão nunca conta. Contadores no servidor.
- Toda trava mostra o que a pessoa perde, com dado real dela ("Faltam 2 conversas este mês. No Plus são 50.").
- Sem pacote com o Homya: as assinaturas não se conhecem.
- O código hoje tem 30 mensagens **por dia** (`usar_ia`): vira contador **por mês** com os números acima.

### 2.7 Lojas, páginas e lançamento
- **Sem domínio próprio** (Gus, 24/12 22:30Z). O PWA `https://nivo.marcel-hrzn.workers.dev` é só teste; o Nivo sai como **app nas lojas** (build pelo EAS, nada que dependa de Xcode local: o Gus usa um Mac antigo).
  - Consequência no código: o login está desligado "até ter domínio próprio" (`EXPO_PUBLIC_LOGIN` em `src/dados/supabase.ts`). Como não haverá domínio, essa trava precisa de outro critério (por exemplo, ligar já no teste).
- Nome na loja: **"Nivo: metas, hábitos e rotina"**; subtítulo "Organizador com coach pessoal"; Produtividade (+ Saúde e fitness na Apple); 13+. Ficha, questionários e textos em `nivo-lojas/` (ficha.md, questionarios.md com a tabela "Conferir com o código").
- 8 prints das lojas, versão "coach", aprovados (Gus, 25/12 01:33Z): `nivo-lojas/prints/v2/{iphone,android}`.
- **Páginas legais moram no site do Homya:** https://homya.app/nivo/privacidade, `/termos`, `/excluir-conta`, `/suporte` (pasta `public/nivo/` do homya-app). Mudar texto é com o lado do Homya. Pôr os links em Você › Conta e na tela do Plus. E-mail: homya.app@gmail.com até o Gus decidir outro.
- Bundle e pacote `app.nivo`, esquema `nivo://` (já no `app.json`).
- Play: conta pessoal pede teste fechado com 12 testadores por 14 dias. Apple: TestFlight interno, depois público.
- Fases do marketing: 1) teste fechado com 30 pessoas (portão: 30% ativos na semana 3); 2) teste aberto nas lojas (pré-registro na Play, TestFlight público); 3) lojas + teste de R$ 500 em anúncio. Doc: https://claude.ai/artifact/QF5Jd6FbATpjAEUAcXpW74
- Marca: no INPI a classe 9 (app) está livre; pedir antes do teste aberto (pendente do Gus).

### 2.8 Integração com o Homya (combinado v9)
O texto completo e atual é o [integracao-homya.md](integracao-homya.md) **versão 9** (trocado neste mesmo PR; até 26/12 o repositório tinha a versão 4). Resumo:
- Regra: no Homya tudo é da casa, no Nivo tudo é da pessoa. Exceção única: o **Hoje junto** (abaixo).
- **Homya abre o Nivo:** linha "Abrir o Nivo" na aba Você do Homya (e no cartão "Seu lado pessoal"), endereço em `app_config.flags.nivo_url` do banco do Homya (troca sem build). Quando o app sair nas lojas, avisar o lado do Homya para trocar.
- **Entrar com o Homya / Trazer do Homya (seção 4b):** pronto do lado do Homya (PR #530 do homya-app, mesclado 24/12).
  - OAuth do Supabase do Homya com PKCE. **client_id do Nivo: `2c48ec98-8186-429f-8f47-18ee078e93c9`** (cliente Public, não é segredo). Redirect: `https://nivo.marcel-hrzn.workers.dev/homya/volta`.
  - Função `homya-levar` no Supabase do Nivo troca o código, chama `POST https://btxhdniugpyfmhtspiqj.supabase.co/functions/v1/homya-mcp/nivo/levar`, confere que o e-mail do token é o mesmo e-mail confirmado no Nivo e **descarta o token**.
  - Resposta: pacote `homya.levar-para-nivo` versão 1 (hábitos, guardar, registros, tarefas, tarefas feitas, anotações, listas, compromissos, contas, gastos, bolsos, notas e resumos da semana), cada coisa com o `id` do Homya: gravar como id de origem (levar de novo atualiza, não duplica). Tipos de hábito com os nomes do Homya (water, sleep, read, gym, run, study, steps, quit, cycle, habit, rotina). Descartar qualquer coisa da casa que venha por engano.
  - Erros: 401 token vencido, 403 não é o token do Nivo, 503 tentar de novo.
  - App instalado: segundo endereço de volta `nivo://homya/volta`. **Avisar o Gus** quando o esquema estiver certo, para ele acrescentar no cliente Nivo do painel do Homya.
- **"Abrir o Homya"** na tela Você, só para quem trouxe as coisas do Homya; abre https://homya.app pelo navegador do sistema, nunca em moldura.
- **Hoje junto (seção 10, DEC-M-241 no Homya):** quem usa os dois vê no Hoje de um o que tem no outro.
  - Lado do Homya **pronto**: migração v241 colada, PR #537 mesclado e `homya-mcp` publicada em 25/12. Prints dos dois Hojes aprovados pelo Gus (25/12 01:24Z: `hoje-junto/1-hoje-do-homya.png` e `2-hoje-do-nivo.png`).
  - Falta o lado do Nivo: função `homya-hoje` guardando o **refresh token só no servidor do Nivo, cifrado**; bloco "Da casa" no Hoje (tarefas da casa da pessoa de hoje e contas que ela paga, **sem valor**); "Paguei"/marcar chamam `POST /nivo/feito`; mandar a lista de hoje (`/nivo/do-nivo`) e antes buscar o que foi marcado no Homya (`/nivo/feitos-no-homya`); Você › Homya com "Juntar o Hoje com o Homya", "Onde você quer ver tudo?" (No Nivo, No Homya, Nos dois) e Desligar; tela `<nivo>/homya/juntar`. Todas as portas são POST na `homya-mcp`; sem ligação respondem 409 `{ ligado: false }`.
  - A conferir: se o OAuth do Supabase dá refresh token a cliente Public. Plano B: entrar com o Homya de novo quando vencer.
- O Homya **não apaga** nada do lado pessoal, sem prazo. Hábito com outra pessoa (antiga "dupla") será do Nivo, depois.

### 2.9 Regras que valem para o código (das duas casas)
- Tudo em pt-BR. Linguagem simples. Toque de 44 px, campo com letra de 17 px, erro embaixo do campo, apagar com Desfazer (sem "tem certeza?"). Contraste AA sempre.
- Repositório público: nada de segredo nem dado pessoal (nem e-mail de gente). Só a chave pública do Supabase, e só no `.env`.
- **Layout novo: prints antes**, e só aplica com o ok. O Gus prefere prints simples e **só do pedaço que muda**.
- **Banco e publicação:** o Claude **aplica a migração direto no banco e publica sem perguntar**, e avisa depois (Marcel, 26/12/2026 22:48Z). Pergunta antes só o que **apaga dados** ou **custa dinheiro**. Não há mais SQL para colar.
- Sair é só deste aparelho (`signOut({ scope: 'local' })`; o código já faz).
- A IA propõe, a pessoa decide. Plano pequeno que dá para seguir. Você contra você mesmo, sem ranking.

## 3. O estado real do repositório (26/12/2026, antes das frentes; o estado de agora está no `status-frentes.md`)

### 3.1 O que existe
- **Stack:** Expo 58 + expo-router + NativeWind + TypeScript, React Native 0.88, Supabase JS. Web publicada pelo Cloudflare Workers (`wrangler.jsonc`, pasta `dist`). PWA com `public/sw.js` e manifest. `app.json` com `scheme: nivo`, `app.nivo`. Cerca de 2.800 linhas.
- **Telas** (`src/app`): `(abas)/index.tsx` (Hoje com o Agora, Ficou para trás, tarefa avulsa, rotina do dia), `(abas)/planos.tsx`, `(abas)/voce.tsx` (constância, conta, "Trazer do Homya: em breve"), `conversa.tsx`, `plano/[id].tsx`, `habito/[plano]/[id].tsx`, `entrar.tsx`.
- **Dados:** `src/dados/loja.tsx` guarda tudo no aparelho (AsyncStorage, chave `nivo-dados-v1`) e, com login, sobe `planos`, `feitos`, `registros`; o mais recente ganha. Modelo em `tipos.ts`: tudo nasce de um Plano (hábitos com dias/hora/medida, tarefas por dia depois do início, rotina, dicas). Tarefas soltas num plano escondido `avulsos`. `medidas.ts`: hábitos que se medem (lote 1 do Pessoal do Homya). `constancia.ts`: dias com algum passo.
- **IA:** `supabase/functions/nivo-ia` (Haiku `claude-haiku-5-5` conversa e chama `montar_plano`; Sonnet `claude-sonnet-5-6` monta com `propor_plano`); limite de 30 mensagens por dia por `usar_ia()`. Sem login, `src/dados/exemplo.ts` responde.
- **Visual:** "papel, tinta e um degrau lima" com cartões (`src/tema/cores.js` → variáveis CSS em `src/global.css`; peças em `src/components/ui.tsx`; símbolo "N ao contrário").
- **Banco Supabase `nivo` (nlmmfactdktyawjhvlqg)**, conferido em 26/12: migrações `nivo_pessoal` e `nivo_registros` aplicadas; tabelas `planos`, `feitos`, `registros` (RLS por `owner_id`, 0 linhas) e `privado.uso_ia`; função `nivo-ia` publicada (versão 3). O aviso do Supabase de "RLS desligado em `privado.uso_ia`" é de baixo risco (o esquema `privado` não tem acesso de anon/authenticated), mas ligar o RLS sem política deixa o aviso limpo. O projeto foi religado pelo Gus em 25/12.
- **Não existe:** testes, CI, `eas.json`, áreas, fila de gravações, memória, temas, integração com o Homya, lembretes, Plus, Google/Apple.
- **Desatualizados frente às decisões:** `AGENTS.md` (menu, visual, "nada da casa entra", símbolo), `LEIA-ME.md` (telas 0.2). O `docs/integracao-homya.md` estava na v4 e passou à v9 neste PR. O `README.md` (Marcel, 26/12) já está certo.
- PRs: #1 a #6 mesclados (os de 1 a 3 são do Nivo de vagas). Nenhum aberto antes deste.

### 3.2 A lista dos 100% contra o código
A lista completa está em [referencias/lista-100/LISTA.md](referencias/lista-100/LISTA.md) (dez seções) e as frentes em [referencias/lista-100/frentes/](referencias/lista-100/frentes/). Marcação: `[x]` existe, `[~]` pela metade, `[ ]` falta.

| Seção da lista | Situação no código |
|---|---|
| 0. Base para loja | `[~]` Expo e esquema `nivo://`/`app.nivo` existem; faltam `eas.json`, ícone com a escada, abertura, fila de gravações e leitura por partes (hoje é "sobe tudo, o mais recente ganha"), Sentry e funil, "Atualize o Nivo". `[x]` sair só deste aparelho. |
| 1. Áreas · Hoje · Você | `[ ]` áreas e área em blocos; `[~]` Hoje (existe, mas por plano, não por área, e sem a frase grande); `[~]` Você; `[~]` assistente no alto (`CampoIA`); `[ ]` começar com "Aonde você quer chegar?" sem conta. |
| 2. Paridade com o Pessoal | `[~]` hábitos que se medem (água, leitura, estudo, corrida, sono, vezes); `[ ]` tipos com tela própria, dieta, peso, rotina e escala, tarefas com hora/repetir, compromissos, projetos, remédios, anotações, listas, dinheiro, semana, widget, lembretes. |
| 3. Nivo | `[~]` monta e muda plano com prévia ("Começar este plano"), Haiku + Sonnet; `[ ]` qualquer objetivo em etapas com "cheguei" e data de chegada, memória, blocos/ferramentas, refazer com 3 caminhos, voz, contador mensal, parar, janela "Antes de começar". |
| 4. Temas | `[~]` claro/escuro por variáveis; `[ ]` Caderno sem cartões, Seda, Aparência, teste de contraste. |
| 5. Homya | `[ ]` tudo (Trazer, Abrir o Homya, Hoje junto). |
| 6. Plus | `[ ]` tudo. |
| 7. Conta e privacidade | `[~]` e-mail com senha e confirmação (login desligado por variável); `[ ]` Google, Apple, excluir conta, baixar meus dados, aceite de saúde. `[x]` RLS por pessoa nas tabelas que existem. |
| 8. Lojas | `[ ]` builds; ficha, prints e páginas prontos do lado do Homya. |
| 9. Qualidade | `[ ]` sem testes nem CI. |

**A primeira coisa grande é a frente 01:** trocar o modelo "tudo nasce de um plano" pelo modelo de **áreas com blocos**, sem perder o que já existe (os planos aceitos e os feitos guardados no aparelho viram uma área com o bloco Planos), trocar o menu e passar o visual para o Caderno.

## 4. Como os dois lados trabalham juntos (aprovado pelo Gus, 26/12/2026 21:22Z)

### 4.1 Divisão das frentes
Critério: quem já conhece o código toca o miolo do app; quem conhece o Homya toca o que vem do Homya ou já foi desenhado de lá.

| Frente | Quem | Por quê |
|---|---|---|
| **01 Base, navegação, áreas, Caderno** (vai primeiro, sozinha) | **conta N** | Mexe no coração do código que ela escreveu (`loja.tsx`, `tipos.ts`, menu, Hoje). |
| **02 Hábitos, saúde, dieta, rotina e escala** | **conta N** | Continua o lote 1 dos hábitos que se medem. |
| **03 Tarefas, compromissos, projetos, remédios, anotações, listas** | **conta N** | Usa o mesmo caminho de dados do Hoje. |
| **05 O Nivo e a memória** | **conta N** | Ela fez a `nivo-ia`. |
| **04 Dinheiro pessoal** | **conta H** | É a Finanças pessoal que saiu do Homya; a conta H conhece cada regra. |
| **06 Temas (Seda, Aparência, contraste)** | **conta H** | O Seda é o tema do Homya; os prints e o Caderno saíram daqui. |
| **07 Trazer do Homya, Abrir o Homya, Hoje junto** | **conta H** | A conta H fez o outro lado (`homya-mcp`, v241) e responde pelos dois. |
| **08 Plus, limites, compras, painel** | **conta H** | Mesmo esquema do Plus e do painel do Homya. |
| **09 Conta, privacidade, builds e lojas** | **conta H** | A ficha, os questionários e as páginas foram feitos aqui; o build pelo GitHub/EAS é igual ao do Homya. |

Enquanto a 01 não entra, a conta H só faz o que não toca nas pastas da 01: as funções de servidor `homya-levar` e `homya-hoje` (sem telas), o rascunho do envio às lojas e os contadores do Plus no servidor. Telas das frentes 04, 06, 07, 08 e 09 só depois que a 01 estiver na `main`.

### 4.2 Branches e PRs
- Sempre partir da `main` atualizada (`git fetch origin main`), **uma branch por frente** e **um PR por frente** (ou por lote dentro da frente), pronto para revisão, não rascunho.
- Título do PR começa com a frente e o lado: `Frente 07 (conta H): Trazer do Homya`. Assim o Gus e o outro lado sabem de quem é só pela lista de PRs.
- PR pequeno e frequente é melhor que PR gigante: diminui conflito.
- A `main` andou? Junte a `main` na sua branch (`git merge origin/main`), não reescreva história de branch alheia nem force push na `main`.
- Quem abriu o PR resolve os conflitos dele. Merge pelo método "merge" (igual ao Homya), só com a checagem verde (a 01 cria um CI mínimo: `npm run tipos` e os testes) e, se mudou tela, com o ok do Gus aos prints.

### 4.3 Pastas de cada frente
Vale a tabela de `referencias/lista-100/frentes/00-COMO-USAR.md`, corrigida para a estrutura real (o código mora em `src/app`, não em `app/`):
- 01: `app.json`, `eas.json`, `src/app/_layout.tsx`, `src/app/(abas)/*` (estrutura), `src/dados/loja.tsx`, `tipos.ts`, `datas.ts`, a fila, `src/blocos/registro.ts` (novo), `src/tema/cores.js` (estrutura), `src/components/ui.tsx`, `Menu.tsx`.
- 02: `src/blocos/habitos/*`, `src/blocos/rotina/*`, `src/app/habito/*`, `src/app/rotina/*`, `src/dados/medidas.ts`.
- 03: `src/blocos/{tarefas,agenda,projetos,remedios,notas,listas}/*` e as telas deles.
- 04: `src/blocos/dinheiro/*`, `src/app/dinheiro/*`.
- 05: `supabase/functions/nivo-ia/*`, `src/assistente/*`, `src/app/conversa.tsx`, `src/app/plano/*`, `src/components/CartaoPlano.tsx`, tela da memória.
- 06: `src/tema/seda.*`, `src/tema/fundo/*`, fontes, tela Aparência, teste de contraste.
- 07: `supabase/functions/homya-levar/*`, `supabase/functions/homya-hoje/*`, `src/app/homya/*`, `src/importar/*`, `src/hojeJunto/*`.
- 08: `src/plus/*`, `src/app/plus/*`, funções de compra, painel.
- 09: `src/app/entrar.tsx`, `src/dados/conta.tsx`, `src/dados/supabase.ts`, `lojas/*`, `.github/workflows/lojas.yml`.
A 01 confirma ou corrige esta lista no primeiro PR dela (no `status-frentes.md`).

### 4.4 Arquivos comuns: só linhas novas
Estes arquivos recebem **só linhas acrescentadas**, nunca reescrita, de qualquer lado: o registro de blocos, o menu, a tela Você (cada frente põe a sua linha), os tipos, a lista de temas em `cores.js`, `AGENTS.md` e `LEIA-ME.md` (a conta N é a dona da redação; a conta H acrescenta linhas da frente dela).
`package.json` e `package-lock.json`: biblioteca nova só com uma linha no `status-frentes.md` antes. Em conflito no lock, junte o `package.json` e rode `npm install` de novo; nunca escolha um lock inteiro de um lado só.

### 4.5 Migrações do banco
- Nome: `supabase/migrations/AAAAMMDDHHMMSS_fNN_nome.sql` (ex.: `20261227120000_f07_homya_ligacao.sql`). O número da frente evita dois lados com o mesmo nome; o horário completo evita número repetido.
- Uma migração nunca muda tabela de outra frente; precisa de coluna na tabela dos outros, peça pelo Gus.
- Quem faz a migração aplica direto no banco (Supabase MCP), confere e renomeia o arquivo com a versão que o banco registrou; depois marca no `status-frentes.md`. Evite `drop` no SQL: o conector pede confirmação na tela da pessoa.

### 4.6 O combinado com o Homya
- **A conta H é a dona do `docs/integracao-homya.md`** (é quem conhece o lado do Homya e publica as portas). A conta N, quando precisar mudar algo, escreve a resposta embaixo da pergunta, sobe a versão e põe uma linha no histórico, como já está na seção 9 do combinado.
- A cópia do lado do Homya (`project-files/nivo-integracao/integracao-homya.md`) segue a do Nivo.
- A v9 já entrou neste PR, no lugar da v4.

### 4.7 Como um lado avisa o outro
1. **`docs/status-frentes.md`** neste repositório: cada lado atualiza **só as linhas das suas frentes** (dono, branch, PR, situação) e acrescenta recados no fim (com data, hora e quem), sem apagar os do outro. **Todo PR atualiza o quadro no mesmo PR** (linha da frente, migração, "Onde estamos agora" e decisão nova), para o outro lado ver o que mudou sem perguntar.
2. **Pelo Gus:** ao abrir ou mesclar um PR que o outro lado precisa saber, a conta escreve no fim da resposta uma frase pronta para o Gus colar do outro lado, por exemplo: "Leia o status-frentes.md: a frente 01 entrou na main; podem começar as telas da 04."
3. Antes de começar qualquer trabalho: `git fetch`, ler `docs/status-frentes.md` e a lista de PRs abertos.

## 5. O que espera o Gus ou o Marcel

1. ~~Aprovar a divisão de frentes~~: aprovada pelo Gus em 26/12 21:22Z, junto com a conta H como dona do combinado (4.6).
2. ~~**Quem aprova no Nivo:**~~ resolvido: o ok do Gus vale igual ao do Marcel, e banco e publicação não precisam mais de ok (Marcel, 26/12). o `AGENTS.md` diz "banco ou produção só com o ok do Marcel". No Homya o ok do Gus e o do Marcel valem igual. Vale o mesmo aqui? (Até o Marcel ou o Gus dizer, banco e produção seguem com o ok do Marcel, e o Gus pode aprovar telas.)
3. ~~**Contraste do círculo de marcar**~~ feito (anel de 3:1, na main). do Caderno (1,2:1 hoje): trocar por um cinza que dê 3:1.
4. ~~**Login sem domínio:**~~ já ligado no endereço de teste. liga o login já no PWA de teste (o código espera "domínio próprio", que não vai existir).
5. Decidir: carro/moto e "Para assistir" entram na 1.0?; bolsos no Nivo?; teste grátis do Plus?
6. Credenciais do Google e da Apple, contas de desenvolvedor, 12 testadores da Play, produtos nas lojas (RevenueCat).
7. Acrescentar `nivo://homya/volta` no cliente Nivo do painel do Homya, quando a frente 07 avisar.
8. Marca Nivo no INPI (classe 9); e-mail próprio do Nivo (opcional).
9. Ok dos prints de cada tela nova (o Caderno e o Seda já têm pranchas aprovadas; as telas reais ainda passam por print).
10. Conferir se o Workers `nivo` (conta do Marcel no Cloudflare) segue publicando a `main` no endereço de teste.

## 5b. Decisões depois deste guia (26/12/2026)
- **O Nivo (toda a IA) é só do Plus** (Marcel, 22:50Z). No grátis a pessoa monta os próprios planos à mão (`/plano/editar`), e o grátis tem uma amostra: um plano do Nivo com até 2 ajustes. A trava está ligada (`privado.ia_config.so_plus`, frente 05). Todo fluxo precisa funcionar sem o Nivo.
- **Banco e publicação sem perguntar** (Marcel, 22:48Z): o Claude aplica e publica e avisa depois; pergunta só o que apaga dados ou custa dinheiro.
- **Símbolo:** a escada com o pingo lima (Marcel, 21:32Z), lima sobre tinta.

## 5c. Decisões de 27/12/2026
As decisões do dia (IA chamada Nivo, sem hábito pré-programado novo, dinheiro só como plano de juntar, limites do grátis, Plus vitalício, login obrigatório) estão no alto de [status-frentes.md](status-frentes.md), em "Decisões". Onde a seção 5b disser outra coisa (a amostra do grátis), vale o quadro.

## 5d. Decisões de 28/12/2026 e as que estavam só nas conversas
Estão no alto de [status-frentes.md](status-frentes.md): "Onde estamos agora" (o que entrou em 27 e 28/12, o que falta para a 1.0 e o que só o Marcel ou o Gus fazem) e as duas seções de "Decisões". É por lá que a outra conta continua.

## 6. Onde está cada material
O que a conta N precisa ler **já está neste repositório**, em [referencias/](referencias/): `caderno/`, `seda/`, `hoje-junto/`, `lista-100/` (lista e frentes) e `planos-e-limites.md`; o combinado v9 está em [integracao-homya.md](integracao-homya.md).

Origem de tudo, nos arquivos do projeto do Gus (se precisar de algo que não veio):
- `nivo-100/LISTA-para-o-claude-do-nivo.md` e `nivo-100/frentes/00` a `09`: a lista dos 100% e as frentes.
- `nivo-design/`: Caderno (`LEIA-ME-para-outro-claude.md`, pranchas `m1` a `m5`, `fonte/min.css`, `nivo-design.zip`) e `tema-seda/` (LEIA-ME e prints `v2`).
- `nivo-integracao/integracao-homya.md`: combinado **v9**.
- `hoje-junto/`: prints aprovados dos dois Hojes.
- `nivo-lojas/`: ficha, questionários, páginas, prints v2.
- `nivo-marketing/LEIA-ME-para-outro-claude.md`: planos e limites; vídeo de amostra "dia 5".
- `nivo-handoff/`: este documento e o status.
- Código que pode ser copiado (cópia, nunca dependência): https://github.com/Marcel-Assis/homya-app (`src/dados/fila.ts`, `src/dados/partes.ts`, `src/dados/regras/habitos/`, `src/dados/planosPessoais.ts`, `src/tema/seda.ts`, `supabase/functions/homya-mcp/`).
