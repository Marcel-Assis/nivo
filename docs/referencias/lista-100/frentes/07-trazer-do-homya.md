# Frente 07: Trazer do Homya e Abrir o Homya
Itens: seção 5 (combinado v8, seção 4b).
- Função `homya-levar`, tela "Trazer agora?", mapear o pacote para as áreas, id de origem, `nivo://homya/volta`, "Abrir o Homya".
- Grava pelos dados das frentes 02-04; se uma tabela ainda não existir, deixa a parte guardada e importa quando existir.
- Avisar o Gus quando o esquema `nivo://` estiver certo.
Dona de: função homya-levar, tela de importar.

## Hoje junto (combinado v9, seção 10; telas esperam o ok do Gus aos prints em hoje-junto/2-hoje-do-nivo.png)
- Ligação que fica valendo: função `homya-hoje` guarda o refresh token do Homya só no servidor do Nivo, cifrado.
- Hoje: bloco "Da casa" depois do que é da pessoa (tarefas da casa dela de hoje e contas que ela paga, sem valor); marcar e "Paguei" chamam `POST homya-mcp/nivo/feito`.
- Mandar a lista de hoje do Nivo ao Homya (`POST homya-mcp/nivo/do-nivo`) e buscar o que foi marcado lá (`POST homya-mcp/nivo/feitos-no-homya`), ao abrir o Hoje, ao voltar ao app e depois de marcar.
- Você › Homya: "Juntar o Hoje com o Homya", "Onde você quer ver tudo?" (No Nivo, No Homya, Nos dois), Desligar. Quando o principal é o Homya, o Hoje mostra só a linha "A casa está no Homya".
- Dona também de: `supabase/functions/homya-hoje/*`, `src/hojeJunto/*`; no Hoje só acrescenta o bloco.
