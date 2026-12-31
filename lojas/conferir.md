# Conferência dos questionários das lojas com o código (frente 09)

> Conferida na `main` de 27/12/2026 (depois do PR 55), junto com a política de privacidade nova (homya.app/nivo/privacidade, versão de 27/12/2026).
> ✓ = o código faz o que a política e os questionários dizem · ✗ = falta (o que fazer ao lado) · … = depende de algo fora do código.
> Conferir de novo logo antes do primeiro envio às lojas. Serviço novo no app (Sentry, push) = política e questionários mudam antes.

| Ponto | Situação | O que o código faz / o que falta |
|---|---|---|
| Texto da conversa com a IA | ✓ | A conversa e a proposta ficam só no aparelho. No servidor: a contagem e o custo (`usar_ia`, `privado.uso_mes`, `privado.custo_ia`, `privado.ia_gratis`), sem texto. A memória fica na tabela `memoria`. |
| Provedor de IA | ✓ | Anthropic (Haiku conversa, Sonnet monta o plano), só pela função `nivo-ia`. A chave fica só lá. |
| "Antes de conversar" (Apple 5.1.2(i)) | ✓ | `src/app/conversa.tsx` (`AntesDeComecar`): uma vez por aparelho, antes da primeira mensagem com conta; diz que vai para a Anthropic, o que vai junto, que remédios não vão e que a IA pode errar. |
| Avisar sobre esta resposta (Play, IA generativa) | ✓ | Tabela `avisos_ia`: o texto da resposta avisada e o motivo; o painel mostra sem dizer quem. A política fala disso. |
| O que a IA não conseguiu fazer | ✓ | `privado.faltas_ia`: categoria e um resumo genérico escrito pela IA, nunca a mensagem. Na política. |
| Busca na web | ✓ | Só ao montar plano novo, ferramenta `web_search` da Anthropic, até 3 buscas; a prévia mostra a fonte. Na política. |
| Voz | ✓ | `expo-speech-recognition` (`src/assistente/voz.ts`), sem `requiresOnDeviceRecognition`: Apple ou Google podem processar o áudio nos servidores deles. O Nivo recebe só o texto. Questionário: "áudio" não é coletado pelo app; a política cita Apple e Google. |
| Dieta | ✓ | Base TACO dentro do app (`src/blocos/habitos/taco.ts`); nada sai para buscar. Atrás do aceite de saúde. |
| Ciclo (remédios fora do app desde 31/12/2026) | ✓ | Atrás do aceite (`usePortaoSaude`, e `porFrase.ts` confere antes de criar pelo que a IA prepara). O servidor nunca lê dieta, remédios nem ciclo (frente 05, PR 55). |
| Aceite de saúde | ✓ | Tela própria antes do primeiro dado de saúde. Sem aceite, a IA não guarda nem lê memória de "cuidado" (nivo-ia v19). |
| Tirar o aceite apaga (Apple 5.1.3, LGPD art. 18) | ✓ | `src/app/conta/desligar-saude.tsx` + `src/conta/desligarSaude.ts`: mostra o que sai, com o número de cada coisa, e apaga dieta, ciclo, remédios, pesos (e o kg da água), memória "cuidado" e o ciclo e o peso trazidos do Homya, no aparelho e na conta. Com conta, sem internet, não apaga nada e diz. |
| Uso do app e funil | ✓ | Tabela `eventos`: nome da ação (inclusive `onboarding_*`), dia, versão e plataforma, nunca o conteúdo; só com login. |
| Painel do admin | ✓ | `admin_painel`: por conta, e-mail, plano e custo da IA; o resto em totais. Na política ("Quem vê"). |
| Hoje junto com o Homya | ✓ | `homya-hoje`: o refresh token cifrado em `privado.homya_ligacao`; o Nivo manda ao Homya os nomes dos hábitos e passos de hoje, a área e se foram feitos. A política diz (a versão antiga dizia "nada do Nivo vai para o Homya"). |
| Dinheiro | ✓ | Nas telas só o objetivo de juntar (`Plano.juntar`). Contas e gastos trazidos do Homya ficam em `do_homya`, sem tela. |
| Compras | ✓ | RevenueCat (`react-native-purchases`, `src/plus/compras.ts`), só no app instalado. Plus vitalício nos termos. |
| Erros | ✗ | Sentry não está no app. A política já não cita o Sentry; ao ligar, voltar com ele na política e no questionário ("Diagnóstico › Dados de falhas"). |
| Avisos | ✓ | Só lembretes locais (`expo-notifications`); nenhum código de aparelho sai. Expo saiu da política; questionário: não marcar "identificadores do aparelho". |
| Sem conta | ✓ | Sem login nada vai ao servidor (`configurado && usuario` em todas as gravações). |
| Caminhos no app | ✓ | Você › Conta › Excluir conta; Baixar o que é meu; Dados de saúde › Desligar. |
| HealthKit / Health Connect | ✓ | Não usa. |
| Entrar com a Apple (4.8) | ✓ | Aparece junto com o Google, do mesmo tamanho e antes dele (quando o Supabase ligar os dois). |
| Excluir conta dentro do app (5.1.1(v)) | ✓ | Função `nivo-conta`: apaga todas as tabelas com `owner_id`, os arquivos e o cadastro; limpa o aparelho. |
| Conta de teste para a revisão | … | A Apple e o Google pedem login e senha de uma conta de demonstração com a IA liberada (`privado.ia_liberada`). |
