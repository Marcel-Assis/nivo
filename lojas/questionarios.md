# Respostas dos questionários das lojas

> Preparado em 27/12/2026 com a `main` do PR 62 (versão 0.5.7), conferido no código e em [conferir.md](conferir.md), com a política em
> https://homya.app/nivo/privacidade (versão de 27/12/2026). **Nada foi enviado.** Conferir de novo antes do primeiro envio:
> qualquer serviço novo no app (Sentry, push pelo servidor, Entrar com Google) muda estas respostas e a política antes.

## O que o app guarda no servidor (base de todas as respostas)

Só com login, na conta da pessoa (Supabase, tabelas com `owner_id`):

| Dado | Onde | Para quê |
|---|---|---|
| E-mail e id da conta | cadastro do Supabase | entrar, sincronizar, suporte |
| Áreas, planos, hábitos, feitos e registros (minutos, páginas, km, ml), rotina | `areas`, `planos`, `feitos`, `registros`, `dados02` | o app funcionar em vários aparelhos |
| Tarefas, anotações, listas, compromissos, projetos | `itens` | idem |
| Objetivo de juntar dinheiro (alvo e o que guardou); contas e gastos trazidos do Homya, sem tela | `planos` (`juntar`), `do_homya`, `dinheiro` | idem |
| Saúde, só com o aceite de saúde: dieta, peso (e o kg da água), ciclo menstrual | `dados02`, `itens`; memória "cuidado" | idem; desligar apaga tudo (`desligar-saude`) |
| Memória da IA (o que o Nivo sabe de você, editável) | `memoria` | personalizar o plano |
| Resposta da IA que a pessoa avisou como errada (texto da resposta e motivo) | `avisos_ia` | segurança da IA (política do Play) |
| Contagem e custo do uso da IA, sem texto | `usar_ia`, `privado.uso_mes`, `privado.custo_ia`, `privado.ia_gratis`, `privado.faltas_ia` | limites do plano |
| Eventos de uso (nome da ação, dia, versão, plataforma; nunca o conteúdo) | `eventos` | entender onde as pessoas param (funil) |
| Plano e compras (Plus, vitalício) | RevenueCat e `privado` | liberar o Plus, restaurar compras |
| Ligação com o Homya (token cifrado) | `privado.homya_ligacao` | Hoje junto com o Homya |

Fica só no aparelho: a conversa com o Nivo e as propostas não aceitas. Vai para terceiros: a mensagem da conversa (e o contexto do plano e da memória)
para a Anthropic, que responde e não é dona do dado; a voz vai ao reconhecimento de fala da Apple ou do Google, e o Nivo recebe só o texto.
O app **não** tem anúncios, rastreamento entre apps, localização, contatos, fotos, HealthKit nem Health Connect, e não manda código de aparelho a servidor (os lembretes são locais).

## App Store: Privacidade do app (rótulo de privacidade)

**Rastreamento:** Não. O app não rastreia ninguém entre apps e sites de outras empresas. Não pede ATT.

Dados coletados (todos **vinculados à pessoa**, nenhum usado para rastrear):

| Tipo na App Store | Marcar | Finalidade |
|---|---|---|
| Informações de contato › E-mail | Sim | Funcionalidade do app |
| Saúde e condicionamento › Saúde | Sim (só para quem aceita os dados de saúde: dieta, peso, ciclo) | Funcionalidade do app |
| Saúde e condicionamento › Condicionamento físico | Sim (hábitos de treino e corrida medidos) | Funcionalidade do app |
| Informações financeiras › Outras informações financeiras | Sim (o objetivo de juntar e o que a pessoa guardou; o que veio do Homya) | Funcionalidade do app |
| Conteúdo do usuário › Outro conteúdo do usuário | Sim (planos, hábitos, tarefas, anotações, listas, memória da IA, resposta avisada) | Funcionalidade do app; Personalização do app |
| Identificadores › ID do usuário | Sim | Funcionalidade do app |
| Compras › Histórico de compras | Sim (Plus e vitalício, pelo RevenueCat) | Funcionalidade do app |
| Uso › Interação com o produto | Sim (`eventos`) | Análises |
| Diagnóstico | **Não** (sem Sentry; ao ligar, marcar "Dados de falhas") | |
| Áudio | **Não** (o app recebe só o texto da fala) | |
| Localização, contatos, fotos, histórico de navegação e de busca, identificadores do aparelho, informações sensíveis | **Não** | |

Observação sobre "Informações sensíveis": a Apple põe saúde em "Saúde e condicionamento", então não marcar "Informações sensíveis".

## Google Play: Segurança dos dados

- O app coleta ou compartilha dados do usuário? **Sim.**
- Todos os dados são criptografados em trânsito? **Sim** (HTTPS para Supabase, Anthropic e RevenueCat).
- A pessoa pode pedir para excluir os dados? **Sim**: dentro do app (Você › Conta › Excluir conta) e em https://homya.app/nivo/excluir-conta.
- Compartilhamento: **nenhum**. A Anthropic, o Supabase e o RevenueCat processam em nome do Nivo (prestadores de serviço), o que o Google não conta como compartilhar.

| Categoria do Play | Tipo | Coletado | Obrigatório? | Finalidade |
|---|---|---|---|---|
| Informações pessoais | Endereço de e-mail | Sim | Obrigatório | Funcionalidade do app, Gerenciamento da conta |
| Informações pessoais | IDs de usuário | Sim | Obrigatório | Funcionalidade do app, Gerenciamento da conta |
| Saúde e condicionamento | Informações de saúde | Sim | Opcional (aceite de saúde) | Funcionalidade do app |
| Saúde e condicionamento | Informações de condicionamento físico | Sim | Opcional | Funcionalidade do app |
| Informações financeiras | Histórico de compras | Sim | Opcional | Funcionalidade do app |
| Informações financeiras | Outras informações financeiras | Sim | Opcional | Funcionalidade do app |
| Atividade no app | Interações com o app | Sim | Obrigatório | Análise |
| Atividade no app | Outro conteúdo gerado pelo usuário | Sim | Obrigatório | Funcionalidade do app, Personalização |
| Informações e desempenho do app | Registros de falhas, diagnóstico | **Não** | | |
| Áudio | Gravações de voz | **Não** (o texto da fala entra como conteúdo do usuário) | | |
| Localização, contatos, fotos, arquivos, agenda, mensagens, identificadores do dispositivo | | **Não** | | |

Dados processados de forma efêmera: não marcar (a conversa enviada à Anthropic serve para a resposta, mas a política trata como coletada; é o lado seguro).

## Google Play: outras declarações do Play Console

- **Acesso ao app:** todo o app pede login. Instruções: "Crie uma conta ou use a conta de demonstração abaixo. A IA já está liberada nela." (o login e a senha vão só no Play Console; ver [notas-revisao.md](notas-revisao.md)).
- **Anúncios:** o app não tem anúncios.
- **Público-alvo:** **18 anos ou mais** (recomendado; ver a decisão no fim). O app não é para crianças e não entra no programa Famílias.
- **Apps de saúde (declaração de recursos de saúde):** marcar só o que existe: Nutrição e controle de peso (dieta, peso), Condicionamento físico (treinos e corrida medidos),
  Saúde menstrual (ciclo), Sono (hábitos de sono). **Não marque Controle de medicamentos**: é categoria Médica e o Google exige conta de empresa (recusa de 28/12/2026); os lembretes de remédio saíram do app (`src/blocos/remedios/ligado.ts`). Não é dispositivo médico, não dá diagnóstico nem tratamento.
  Não usa Health Connect. Tudo atrás do aceite de saúde e desligável com exclusão.
- **Recursos financeiros:** "Meu app não oferece recursos financeiros" (o objetivo de juntar é só um acompanhamento que a pessoa anota; nada de banco, empréstimo ou pagamento a terceiros).
- **Conteúdo gerado por IA (política de IA generativa):** o app gera texto com IA (planos e respostas). Há o "Algo errado nesta resposta?" em cada resposta (`avisos_ia`),
  sem sair do app. A IA só gera texto (não gera imagens nem voz). As instruções (`supabase/functions/nivo-ia/instrucoes.ts`) mandam nunca diagnosticar nem indicar remédio, apontar onde procurar ajuda (médico, nutricionista, Procon, Defensoria) e, se a pessoa falar em se machucar, acolher e indicar o CVV (188); a recusa do modelo vira uma frase curta.
- **Apps governamentais, notícias, VPN, permissões sensíveis:** não se aplicam. Permissões pedidas: microfone e reconhecimento de fala (falar em vez de escrever), notificações (lembretes locais).
- **Exclusão de conta:** URL https://homya.app/nivo/excluir-conta e o caminho no app.

## Classificação etária

### App Store (questionário novo, com as perguntas de 16/11/2026)

| Pergunta | Resposta |
|---|---|
| Controles parentais | Não |
| Garantia de idade | Não |
| Acesso irrestrito à web | Não (as fontes do plano abrem no navegador do sistema; o app não tem navegador próprio) |
| Conteúdo gerado pelo usuário (distribuído a outras pessoas) | Não (tudo é individual) |
| Rede social | Não |
| Mensagens e chat entre pessoas | Não (a conversa é só com a IA) |
| Localização compartilhada | Não |
| Anúncios | Não |
| Palavrões, horror, álcool/tabaco/drogas, temas adultos, sexo, nudez, violência, armas | Nenhum |
| Namoro e relacionamentos (inclui companheiro virtual romântico) | Não |
| Informações médicas ou de tratamento | Não (o app não informa sobre remédios nem tratamento) |
| Temas de saúde ou bem-estar | **Sim** (dieta com calorias, exercício, sono, água) |
| Jogos de azar, simulados, concursos com prêmio, caixas de recompensa | Não |

A Apple calcula a idade a partir disso; não escolher na mão. No Brasil, a classificação vem do ClassInd pelas mesmas respostas.

### Google Play (IARC)

- Categoria: **Utilitários, produtividade, comunicação ou outros**.
- Violência, medo, sexualidade, linguagem imprópria, drogas, jogos de azar: **Não** a todas.
- Os usuários interagem ou trocam conteúdo entre si? **Não.**
- Compartilha a localização do usuário com outros usuários? **Não.**
- Permite compras de produtos digitais? **Sim** (Plus).
- Acesso irrestrito à internet? **Não.**
- Conteúdo gerado por IA? **Sim**, texto (planos e respostas), com o aviso dentro do app.

## Decisões que ficam com o Marcel ou o Gus

1. **Público-alvo no Play:** 18+ (recomendado: sem regras de menores da LGPD e do Famílias) ou 16+ (quem estuda para vestibular). Os termos devem dizer a mesma idade.
2. **Conta de demonstração** com a IA liberada (`privado.ia_liberada`): criar e pôr o login só nos consoles.
3. **Sentry:** se entrar antes do envio, mudar a política e marcar "Dados de falhas" nas duas lojas.
