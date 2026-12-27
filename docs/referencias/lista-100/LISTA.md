# Nivo 100%: lista de tarefas até as lojas

> Escrita do lado do Homya em 24/12/2026, a pedido do Gus. **Cole este arquivo no Claude do Nivo** (repo Marcel-Assis/nivo).
> Daqui não deu para abrir o repositório do Nivo, então a lista não sabe o que os PRs #4 a #6 já fizeram.
> **Primeiro passo do Claude do Nivo:** marcar `[x]` no que já existe, `[~]` no que existe pela metade, e devolver ao Gus só o que falta.

Pedido do Gus (24/12): o Nivo sobe às lojas com **as mesmas funções que o Pessoal do Homya tinha**, no modelo **áreas organizam, Hoje executa**,
com **escolha de tema**: o tema do Nivo (padrão) e um **tema extra no estilo Homya Seda**, seguindo os mesmos padrões de tela do Nivo.

**Nome do assistente (Gus, 24/12/2026): Nivo.** Em todo texto que a pessoa lê, o assistente do Nivo se chama Nivo (o app continua Nivo). Isso substitui "o assistente é o próprio Nivo, sem nome" do pacote de design.

Pacotes que já foram passados (leia antes):
- Visual oficial: `nivo-design/LEIA-ME-para-outro-claude.md` + pranchas m1 a m5 + `fonte/min.css`.
- Integração com o Homya: `nivo-integracao/integracao-homya.md` (versão 9).
- Planos e limites: `nivo-marketing/LEIA-ME-para-outro-claude.md`.
- Código que pode ser copiado (repo público): https://github.com/Marcel-Assis/homya-app (caminhos citados abaixo). É cópia, não dependência.

---

## 0. Base para virar app de loja
- [ ] Confirmar a base: o Nivo precisa sair como app instalado (iPhone e Android). Se hoje é só PWA, decidir o caminho (recomendado: Expo/React Native com expo-router, como o Homya, que gera web e lojas do mesmo código).
- [ ] Projeto no expo.dev + `eas.json` (development, preview, production), bundle id e package (ex.: `app.nivo`), esquema `nivo://`.
- [ ] Ícone (escada lima), tela de abertura (Papel `#F4F2EC`, e a versão escura), nome "Nivo" na tela do celular.
- [ ] Funciona sem internet: fila de gravações (a tela muda na hora e grava depois) e leitura só do que mudou. Copiar a ideia de `src/dados/fila.ts` e `src/dados/partes.ts`.
- [ ] Sair é só deste aparelho (`signOut({ scope: 'local' })`).
- [ ] Erros no Sentry (ou outro) e medição do funil (abriu, criou área, criou plano, marcou no Hoje, voltou na semana 3).
- [ ] Tela "Atualize o Nivo" para build antigo (número mínimo do build guardado no banco).

## 1. Estrutura: Áreas · Hoje · Você
- [ ] Menu de 3 palavras, Hoje no meio, ativa em negrito com o marca-texto.
- [ ] **Áreas:** lista das áreas (cada linha é o resumo da área), + Nova área, cor da área (Céu, Pêssego, Menta, Lilás), editar, reordenar, arquivar.
- [ ] **Uma área por dentro:** resumo em blocos (Planos, Hábitos, Listas, Anotações e os outros abaixo que a pessoa ligar), cada bloco com o seu +. Blocos que a pessoa não usa não aparecem.
- [ ] **Hoje:** junta o que é de hoje de todas as áreas, agrupado por área; marca no círculo de 44 px; frase grande no alto ("Faltam 4 coisas, uns 50 minutos"); "versão curta" do dia pelo assistente; ver amanhã e outro dia.
- [ ] **Você:** constância, "O que o Nivo sabe de você", Aparência (tema), Plus, avisos, conta, ajuda, "Abrir o Homya" (só para quem trouxe do Homya).
- [ ] Assistente na primeira linha de toda tela, com microfone.
- [ ] Começar: "Aonde você quer chegar?", 3 perguntas, prévia do plano (prancha m1). Sem conta no começo; os dados ficam no aparelho até entrar.
- [ ] Toda tela vazia com uma frase e uma ação só.

## 2. Paridade com o Pessoal do Homya (o que cada área precisa ter)
Fonte das regras de cada item: `docs/product/catalogos/funcionalidades/*.yaml` e `docs/product/modulos/*.md` do homya-app (procure pelo id entre parênteses).

### Hábitos (`habitos.*`, `src/dados/regras/habitos/`)
- [ ] Criar hábito fácil (nome + quando; o resto em "Mais detalhes"), ideias prontas com a fonte (`habitos.ideias`).
- [ ] Marcar o dia, registrar quantidade, desfazer; página do hábito com histórico e análise.
- [ ] Constância sem culpa: "21 dias com algum passo" + pontinhos; pausar por uns dias; nada zera.
- [ ] Sua semana e Seu mês (resumo), Sua evolução.
- [ ] Hábito com agenda (vira linha no Hoje no horário).
- [ ] Tipos com os mesmos nomes do Homya (P4): water, sleep, read, gym, run, study, steps, quit, cycle, habit, rotina. Cada um com a sua tela:
  - [ ] Água (meta pelo peso, 35 ml/kg, copo escolhível)
  - [ ] Sono (hora de dormir e acordar)
  - [ ] Leitura (livro, páginas)
  - [ ] Estudo com pomodoro
  - [ ] Treino (musculação: exercícios, séries, carga) e luta (rounds)
  - [ ] Corrida (distância, tempo, ritmo)
  - [ ] Passos
  - [ ] Parar de… ("parou em", dias sem)
  - [ ] Ciclo menstrual (dado de saúde: ver item 7)
  - [ ] Jejum intermitente, Respirar
  - [ ] Peso e medidas (`habitos.numero`)
- [ ] Dieta (`habitos.dieta.*`): refeições do dia e extras, base de alimentos com medidas caseiras e kcal, "Comi isto" com gramas e macros, calorias de hoje (meta, comeu, gastou no treino, resta), custo da dieta.
- [ ] Hábito com outra pessoa (era "dupla" com alguém da casa): no Nivo fica para depois (P6 do combinado); deixar o desenho pronto para não quebrar.
- [ ] Humor saiu do Homya em 14/12: não trazer, a menos que o Gus peça.

### Rotina e escala (`rotina.*`, `src/dados/regras/rotina.ts`)
- [ ] Tipos de dia com blocos do acordar ao dormir.
- [ ] Escala de trabalho (12x36, 6x1, turnos): é o público de nicho do marketing, então tem que estar redonda. Trocar a escala nunca reescreve o passado.
- [ ] Mudar um dia (imprevisto, trocar dias, atrasar) e a rotina aparecendo no Hoje.

### Tarefas, compromissos e projetos (`tarefas.*`, `agenda`, `projetos`)
- [ ] Tarefa com data, hora ("Sem hora | Escolher hora"), repetir, até quando, passos dentro, tempo gasto/cronômetro.
- [ ] Pular, adiar e mover atrasadas sem bronca; "Amanhã" depois das 20h.
- [ ] Compromissos (dia, hora, fim, lugar, aviso, todo ano).
- [ ] Projetos com etapas (vira um plano simples dentro da área).

### Remédios (`remedios`, `remedios.parar`)
- [ ] Remédio com horários e prazo, aparece no Hoje na hora, parar tratamento.

### Anotações e listas (`notas`, listas pessoais)
- [ ] Anotações com pasta, fixar, arquivar, itens marcáveis, lembrete e data; abre na leitura, Editar no alto.
- [ ] Listas (compras só suas, desejos, filmes etc.) com preço, link, feito e repetir a cada X dias.

### Dinheiro pessoal (`dinheiro.*`: o que saiu do Homya pela DEC-M-228)
- [ ] Contas pessoais (valor, dia, repete, variável, parcelas, categoria) e pagar.
- [ ] Gastos do dia a dia e renda.
- [ ] Plano do mês 50/30/20 e limites por área de gasto.
- [ ] Bolsos (se o Gus quiser manter no Nivo; no Homya eram Pessoal/Empresa…).
- [ ] Guardar (objetivo com depósitos) e quitar.
- [ ] Dívidas com juros, ordem de pagar e data de ficar livre; negociar dívida; o momento "quitei".
- [ ] Check-up do dinheiro e trilha.
- [ ] Compras parceladas e parcelas no cartão.
- [ ] Imprevisto, calendário do dinheiro e virada do mês.
- [ ] Análises (só com o que já saiu) e revisão do mês.

### Semana e assistente que lembra
- [ ] Nota da semana (como foi, etiquetas) e o resumo da semana pelo assistente (no Plus com o ajuste pronto para aceitar).
- [ ] O assistente lembra da pessoa (era a "Mya lembrar de você"): vira "O que o Nivo sabe de você" (item 3).

### Fora do celular
- [ ] Widget da tela inicial: Hoje/hábitos com círculo de marcar (iPhone e Android).
- [ ] Lembretes: hábito, remédio, tarefa e compromisso no horário; resumo da manhã e "fechar o dia" opcionais; limite diário de avisos.

### Para decidir com o Gus (estavam no Pessoal, mas sem dados no Homya)
- [ ] Carro ou moto (abastecer, etanol x gasolina, km, IPVA/revisão): entra como bloco de uma área, ou fica fora da 1.0?
- [ ] Para assistir (filmes e séries): bloco de lista com tipo, ou fica fora?

## 3. O assistente: Nivo
- [ ] **Qualquer objetivo, em texto livre** (Gus, 25/12/2026): competências ("quero desenvolver liderança e comunicação"), carreira, dinheiro, saúde, estudo, mudança de vida. Não só "aprender algo" ou "hábito": nada de lista fechada de tipos de plano.
- [ ] Monta a **estratégia inteira**: entende o objetivo, faz até 3 perguntas (ponto de partida, prazo, tempo livre), divide em etapas/níveis com o que conta como "cheguei" em cada uma, e põe na semana os hábitos e tarefas de cada etapa, já com dias e horários que cabem na rotina e na escala da pessoa.
- [ ] Usa "O que o Nivo sabe de você" para montar (horário em que rende, tempo livre, o que já não funcionou) e diz onde usou.
- [ ] Mostra a prévia (etapas, primeira semana, data de chegada) e só grava depois do sim; a pessoa edita qualquer parte antes.
- [ ] Objetivo grande demais ou vago: o Nivo propõe um primeiro recorte ("começar por falar em reunião") em vez de recusar.
- [ ] Objetivo que pede profissional (saúde, dívida grave, jurídico): monta o que dá e diz com clareza onde procurar ajuda.
- [ ] Refaz o plano quando a vida muda ("Você ficou 4 dias fora. Tudo bem." + 3 caminhos + data nova).
- [ ] Acompanha: revisão da semana mede o avanço da etapa e sugere o ajuste (no Plus, pronto para aceitar); passa de etapa quando o "cheguei" acontece.
- [ ] "O que o Nivo sabe de você": sempre à vista, editável e apagável; o Nivo diz quando usou uma preferência ("pus de manhã porque você rende mais cedo").
- [ ] Cria e marca coisas por frase (hábito, tarefa, gasto, anotação) com prévia.
- [ ] Fala pelo microfone (reconhecimento do próprio aparelho; microfone opcional no Android para não excluir aparelhos na Play).
- [ ] Datas, carga e contas ficam no código, não na IA.
- [ ] Custo: no máximo R$ 3 por assinante por mês. Cache do começo fixo do contexto, Haiku no dia a dia, modelo maior só para montar/refazer plano.
- [ ] Contador de conversas (só a conversa com o Nivo conta; marcar, criar e editar à mão nunca contam) e botão de parar (pedido parado não conta).

## 4. Temas (escolha da pessoa em Você › Aparência)
- [ ] Tokens de cor num arquivo só (nada de cor fixa nas telas); trocar o tema não muda o layout.
- [ ] Escolha: **Nivo claro** (padrão), **Nivo escuro**, **Seguir o celular**, e o **tema extra "Seda"** (claro e escuro). Guardar a escolha no aparelho e na conta.
- [ ] **Tema Seda, com os padrões do Nivo** (Gus 24/12 23:12Z: IGUAL AO HOMYA, com as telas e funções do Nivo: cartões de vidro, faixa colorida da área, check à direita, menu de vidro com o Hoje no meio; prints em nivo-design/tema-seda/v2):
  - [ ] Escuro (padrão do Seda): fundo `#050607`, texto `#ECECEC`, secundário `#A8A8A8`, círculo vazio `#2A2A2A`, botão invertido (claro com texto `#0D0D0D`).
  - [ ] Claro: fundo `#F7F8F8`, texto `#0D0D0D`, secundário `#5D5D5D`, círculo vazio `#F0F0F2`, botão `#0D0D0D` com texto branco.
  - [ ] Fundo com a luz suave (ondas fluidas com um brilho curto na cor escolhida) atrás do texto, no lugar do papel liso. Com os cartões de vidro do Homya.
  - [ ] O destaque que no Nivo é o marca-texto lima vira a **cor de destaque do Seda**, à escolha: verde `#4CC38A` (padrão), azul `#7AAEFF`, âmbar `#F0A35E`, ametista `#B79CFF` (no claro, os tons fortes: `#087450`, `#2A62C9`, `#A64F0A`, `#7A4FD1`). No escuro a palavra fica na cor; no claro, faixa suave atrás.
  - [ ] Letra Hanken Grotesk no Seda (no Nivo seguem Bricolage + Instrument Sans).
  - [ ] Ponto da área segue nas 4 cores de área, conferidas contra o fundo do Seda.
  - [ ] Referência das cores: `src/tema/seda.ts` do homya-app; guia: https://claude.ai/artifact/5KguJ1Af3G3fhkGKGbCmTd
- [ ] Teste automático de contraste AA para todos os temas (texto 4,5:1; texto grande e o que se toca 3:1), como `__tests__/seda.test.ts` do Homya.
- [ ] Prints do Seda (Hoje, uma área, Você) para o ok do Gus antes de publicar.

## 5. Trazer do Homya, Abrir o Homya e Hoje junto (combinado v9)
- [ ] "Você tem coisas guardadas no Homya. Trazer agora?" depois do e-mail confirmado.
- [ ] Fluxo PKCE da seção 4b com o client_id `2c48ec98-8186-429f-8f47-18ee078e93c9`; função `homya-levar` no Supabase do Nivo troca o código, chama `/homya-mcp/nivo/levar`, confere o e-mail e descarta o token.
- [ ] Gravar com o id de origem (levar de novo atualiza, não duplica); descartar qualquer coisa da casa que venha por engano.
- [ ] Mapear cada parte do pacote para as áreas (hábitos, tarefas, anotações, listas, compromissos, contas, gastos, bolsos, guardar, notas e resumos da semana).
- [ ] No app instalado: endereço de volta `nivo://homya/volta`. **Avisar o Gus** quando o esquema estiver certo, para ele acrescentar no cliente Nivo do painel do Homya.
- [ ] "Abrir o Homya" na Você, só para quem trouxe; abre homya.app por cima (navegador do sistema), nunca em moldura.
- [ ] **Hoje junto** (combinado v9, seção 10): bloco "Da casa" no Hoje, ligação que fica valendo (refresh token só no servidor), escolha de onde ver tudo em Você › Homya. Telas só depois do ok do Gus aos prints `hoje-junto/2-hoje-do-nivo.png`.
- [ ] Avisar o lado do Homya quando o app sair, para trocar `nivo_url` (página da loja ou link do app).

## 6. Plus e limites (aprovados pelo Gus em 24/12)
- [ ] Grátis: 2 áreas; hábitos, listas e anotações sem limite; 1 plano; refazer 1 vez; 10 conversas/mês; memória vê e edita; revisão da semana só o resumo.
- [ ] Plus: R$ 19,90/mês ou R$ 159,90/ano; vitalício R$ 399,90 uma vez, só as 200 primeiras vagas, com os mesmos limites do mês (Marcel, 27/12/2026; substitui o fundador); áreas sem limite; 3 planos novos/mês; refazer até 10/mês; conversas 100 no 1º mês e 50/mês depois; revisão com ajuste pronto.
- [ ] Compras dentro do app pelas lojas (RevenueCat ou direto), produtos mensal/anual/vitalício, "Restaurar compras", teste grátis se o Gus quiser.
- [ ] Toda trava mostra o que a pessoa perde, com dado real dela.
- [ ] Contadores no servidor (não dá para burlar trocando de aparelho).
- [ ] Painel do admin: dar Plus por um tempo, ver uso e custo da IA.

## 7. Conta, privacidade e saúde
- [ ] Entrar com e-mail (confirmado), Google e **Apple** (a Apple exige o "Entrar com a Apple" se houver Google). Credenciais: Gus/Marcel.
- [ ] Excluir a conta dentro do app (exigência da Apple e da Play) e "Baixar o que é meu" (LGPD).
- [ ] Política de privacidade e termos (podem morar no endereço de teste), e-mail de suporte.
- [ ] Dados de saúde (ciclo, peso, remédio, dieta, sono) são sensíveis: aceite claro antes de usar, apagar à parte, nunca mandar para a IA sem a pessoa saber.
- [ ] Banco com RLS por pessoa em toda tabela; nenhuma chave secreta no app.

## 8. Lojas
- [ ] **Play:** conta pessoal pede teste fechado com 12 testadores por 14 dias antes da produção; depois teste aberto com pré-registro (fase 2 do marketing).
- [ ] **Apple:** TestFlight interno, depois TestFlight público; revisão com conta de teste pronta (com áreas e plano de exemplo).
- [ ] Ficha das duas lojas: nome, frase ("Diga aonde quer chegar. O Nivo monta o caminho e refaz quando a vida aperta."), descrição simples, prints (Hoje, área, plano, refazer sem bronca, memória), ícone.
- [ ] Rótulos de privacidade (App Store) e Segurança dos dados (Play), classificação etária, categoria (Produtividade ou Saúde).
- [ ] Permissões opcionais (microfone, notificações, câmera se houver) com o texto do porquê; nada obrigatório que tire aparelhos da Play.
- [ ] Build e envio pelo GitHub/expo.dev (o Gus usa um Mac antigo: nada que dependa de Xcode local).
- [ ] Marca "Nivo" no INPI (pendente do Gus) antes de abrir ao público.

## 9. Qualidade antes de publicar
- [ ] Testes das regras (datas, repetição, escala, constância, limites do Plus, importação do Homya sem duplicar).
- [ ] Toque de 44 px, campo com letra de 17 px, erro embaixo do campo, linguagem bem simples, sem culpa.
- [ ] Testar no iPhone e num Android comum, claro e escuro, Nivo e Seda, sem internet.
- [ ] Prints de cada tela nova para o ok do Gus ou do Marcel antes de publicar.

## 10. O que depende do Gus ou do Marcel
- Credenciais Google e Apple, contas de desenvolvedor, 12 testadores da Play, produtos nas lojas.
- Acrescentar `nivo://homya/volta` no cliente Nivo do painel do Homya.
- Decidir carro e Para assistir (item 2), bolsos no Nivo e teste grátis do Plus.
- Ok dos prints do tema Seda e de cada tela nova.
