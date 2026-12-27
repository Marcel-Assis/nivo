# Conferência dos questionários das lojas com o código (frente 09)

> A tabela "Conferir com o código" de `project-files/nivo-lojas/questionarios.md`, conferida na `main` de 26/12/2026 (conta H).
> ✓ = o código faz o que as respostas supõem · ✗ = diferente ou falta (o que fazer ao lado) · … = depende de frente que ainda não entrou.
> Conferir de novo logo antes do primeiro envio às lojas.

| Ponto | Situação | O que o código faz / o que falta |
|---|---|---|
| Texto da conversa com o Ivo | ✓ | A conversa e a proposta ficam só no aparelho. O servidor guarda só a contagem (`privado.uso_ia`: dia e número de mensagens) e a amostra do grátis (`privado.ia_amostra`). A memória ("O que o Ivo sabe de você") fica no banco, tabela `memoria`, e a política já fala dela. |
| Provedor de IA | ✓ | Anthropic (Haiku conversa, Sonnet monta o plano), só pela função `nivo-ia`. |
| Janela "Antes de começar" (Apple 5.1.2(i)) | ✗ | **Não existe.** Falta pedir o ok antes do primeiro pedido ao Ivo (frente 05). Sem ela a Apple recusa. |
| Busca na web pelo Ivo | ✓ | Não busca (sem ferramenta de busca na `nivo-ia`). |
| Compras | … | Frente 08 ainda não entrou. Se não usar RevenueCat, tirar o nome da política. |
| Erros | ✗ | Sentry ainda não está no app (espera a conta do Sentry). Até lá, tirar o Sentry da ficha ou ligar antes do envio. |
| Avisos | ✗ | Hoje só avisos **no próprio aparelho** (`expo-notifications`, lembretes locais); nenhum código de aparelho sai para servidor. Sem push: tirar "Código do aparelho para avisos" e o Expo da política, ou manter se a frente 03 ligar push antes. |
| Uso do app | ✓ | Tabela `eventos` do banco do Nivo: nome da ação, dia, versão e plataforma, nunca o conteúdo; só com login. |
| Sem conta | ✓ | Sem login nada vai ao servidor (`configurado && usuario` em todas as gravações). |
| Voz | ✓ | O microfone do `CampoIA` ainda é só desenho; nenhum áudio sai do aparelho. Quando a voz entrar, usar o reconhecimento do celular. |
| Caminhos no app | ✓ (com o PR da frente 09) | Você › Conta › Excluir conta; Você › Conta › Baixar o que é meu. O caminho do Plus depende da frente 08. |
| Aceite de saúde | ✗ em parte | A tela própria existe (dieta e remédios; a frente 02 chama `comAceiteSaude()` no ciclo e no peso). Dá para **tirar** o aceite em Você › Conta, mas tirar ainda **não apaga** os dados de saúde: falta apagar dieta, remédios, ciclo e peso juntos (próximo lote da 09, com a 02 e a 03). |
| HealthKit / Health Connect | ✓ | Não usa. |
| Entrar com a Apple (4.8) | ✓ (com o PR da frente 09) | Aparece junto com o Google, do mesmo tamanho e antes dele. |
| Excluir conta dentro do app (5.1.1(v)) | ✓ (com o PR da frente 09) | Função `nivo-conta`: apaga todas as tabelas com `owner_id`, os arquivos e o cadastro; limpa o aparelho. |
