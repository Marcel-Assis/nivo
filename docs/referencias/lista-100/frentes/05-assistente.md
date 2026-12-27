# Frente 05: O Nivo (assistente do Nivo) e a memória
> O assistente se chama **Nivo** (Gus, 24/12/2026). Nos textos: "Pergunte ao Nivo", "O que o Nivo sabe de você", "isso fica no Homya" dito pelo Nivo. No código pode ficar `assistente`.
Itens: seção 3; nota e resumo da semana.
- Montar e refazer plano, "O que o Nivo sabe de você", criar por frase com prévia, voz, contador de conversas, parar.
- Custo até R$ 3/assinante/mês (cache, Haiku no dia a dia).
Dona de: funções da IA no servidor, telas de conversa, plano e memória. Para criar coisas usa as funções das frentes 02-04 (não grava direto nas tabelas delas).

## O Nivo sabe o que consegue mexer (como a Mya faz no Homya)
- **Blocos (ferramentas) registrados** para cada coisa que o Nivo vê, cria e muda: áreas, hábitos e registros, rotina e escala, tarefas, compromissos, projetos, remédios, anotações, listas, dinheiro (contas, gastos, guardar, dívidas), planos e a memória. Cada bloco tem nome, descrição simples e esquema dos campos. Modelo no homya-app: `supabase/functions/homya-mcp/blocos.ts`, `nucleo.ts` e `executar.ts`.
- Os blocos chamam as mesmas regras que o app usa (com o RLS da pessoa), nunca gravam por fora.
- **Instruções do assistente geradas a partir dos blocos** (a lista do que ele alcança não é escrita à mão; bloco novo entra sozinho). Um bloco `ver_capacidades` responde "o que você sabe fazer?".
- Mudança grande (3 ou mais que apagam ou mexem) pede prévia e confirmação; "fazer vários de uma vez" num pedido só.
- **Fora do alcance:** o que é da casa (compras da casa, contas da casa, tarefas dos moradores, Liga) responde "isso fica no Homya" e oferece "Abrir o Homya" se a pessoa usa os dois. O que o Nivo ainda não faz responde que ainda não faz, sem inventar.
- **Teste de cobertura:** toda tabela que o app lê tem um bloco ou um motivo escrito (como `__tests__/mcp-cobertura.test.ts` do Homya). Frente nova que cria tabela acrescenta o bloco dela.

## Planos para qualquer objetivo (Gus, 25/12/2026)
- O Nivo aceita qualquer objetivo em texto livre (competências, carreira, dinheiro, saúde, estudo, mudança de vida) e monta a estratégia inteira: etapas com o "cheguei" de cada uma, hábitos e tarefas na semana (respeitando rotina/escala), data de chegada, prévia e grava só com o sim.
- Sem lista fechada de tipos de plano. O formato do plano é um só (objetivo → etapas → hábitos/tarefas/marcos), e cada hábito ou tarefa do plano é gravado pelos blocos das frentes 02 e 03, ligado ao plano e à área.
- Usa a memória e diz onde usou; refaz quando a vida aperta; revisão da semana mede a etapa.
- Datas, carga da semana e cálculo da chegada ficam no código; a IA propõe o conteúdo.
- Base que pode copiar: Planos Pessoais do homya-app (migrações v183 a v188, `src/dados/planosPessoais.ts`, contrato homya.personal-plan v1 com revisões).
- Testes com objetivos variados (liderança, inglês, quitar dívida, correr 5 km, mudar de carreira) conferindo que todos viram etapas + semana.
