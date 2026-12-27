# Frente 03 (conta N): tarefas, compromissos, projetos, remédios, anotações e listas

Guia geral: `docs/dois-claudes.md` e `docs/status-frentes.md` (PR 7). Lista: `docs/referencias/lista-100/LISTA.md`, seção 2.

## Lote 1: as regras, sem tela (este PR)
Partiu da `main` enquanto a frente 01 não entra (recado da 01: nada em `loja.tsx`, `tipos.ts`, `ui.tsx`, `Menu.tsx`, `(abas)`, `tema` nem `package.json`).
Tudo em `src/blocos/`, só funções puras (recebem o item e devolvem o item novo; a tela guarda o de antes para o Desfazer).

| Pasta | O que tem |
|---|---|
| `tarefas/repetir.ts` | repetir: a cada N dias, N dias depois de feita, dias da semana a cada N semanas, dia do mês (-1 = último), todo ano; os textos ("Seg, qua e sex", "Dias úteis", "Todo dia 5") |
| `tarefas/regras.ts` | tarefa com data, hora, repetir, até quando, passos e tempo (cronômetro e "Quanto tempo levou"); concluir, pular, adiar, sem data; sem bronca: a que repete e passou vai para a próxima vez, a avulsa fica em "Ficou para trás" numa linha só e dá para espalhar pelos próximos dias; "Amanhã" depois das 20h; `deFora` para o que vem do Nivo (com `plano` e `etapa`) ou do Homya |
| `tarefas/comum.ts` | `ItemHoje`, a linha que cada bloco entrega ao Hoje (adapta ao registro de blocos da 01 quando ele existir); horas e ordem do Hoje |
| `tarefas/lembretes.ts` | os avisos do dia (tarefa com hora, compromisso com aviso, dose de remédio, lembrete de anotação), em ordem, com limite diário; o remédio sempre avisa |
| `agenda/regras.ts` | compromisso: dia, hora, fim (o plantão que termina no dia seguinte), lugar, aviso, todo ano (29/02 cai em 28/02); não se marca |
| `projetos/regras.ts` | projeto com etapas em ordem (prazo e o que conta como "cheguei"); no Hoje só a etapa de agora com prazo vencido, uma por projeto |
| `remedios/regras.ts` | horários, dias, prazo ("por 7 dias"), tomar a dose, parar e retomar; uma linha por dose no Hoje |
| `notas/regras.ts` | pasta, fixar, arquivar, itens marcáveis (as linhas `- [ ] leite` viram itens), data e lembrete, busca sem acento |
| `listas/regras.ts` | listas (compras, desejos, para ler, outra) com preço, link (só http/https), feito e "repetir a cada X dias" (volta sozinho), total do que falta |

Testes: só o Node, sem biblioteca nova:
`node --experimental-strip-types --no-warnings --import ./src/blocos/tarefas/carregar-ts.mjs --test 'src/blocos/*/*.test.mjs'`
(quando a 01 criar o CI, esta linha entra nele).

## Lote 2: as telas de Tarefas, Listas e Anotações (feito, falta o ok nos prints)
- Os dados ficam no aparelho, numa chave própria (`nivo-f03-v1`, `src/blocos/tarefas/loja03.tsx`); subir para o banco é o lote 3.
- Blocos na área em `src/blocos/tarefas/blocos03.ts` (uma linha em `registro.ts`); bloco sem nada na área some e a área mostra "+ Nova tarefa", "+ Nova lista", "+ Nova anotação" no fim (campo `criar` do bloco).
- O Hoje recebe as linhas da 03 em cada grupo de área, conta as que se marcam na frase e junta as tarefas atrasadas em "Ficou para trás".
- Telas: `src/app/tarefa/[id].tsx`, `src/app/lista/[id].tsx`, `src/app/nota/[id].tsx`. Compromissos, projetos e remédios ficam para o lote seguinte.

### Plano original
No tema Caderno, dentro de uma área, cada coisa é um bloco com o seu + (Tarefas, Agenda, Projetos, Remédios, Anotações, Listas), registrado no registro de blocos da 01; o Hoje recebe os `noHoje` de cada um, agrupados por área.
Telas: `src/app/tarefa/[id]`, `src/app/nota/[id]` (abre na leitura, Editar no alto), `src/app/lista/[id]`, e as janelas de compromisso, projeto e remédio. Prints antes, só do pedaço que muda.

## Lote 4: compromissos, projetos e remédios
- Telas `src/app/compromisso/[id].tsx`, `projeto/[id].tsx`, `remedio/[id].tsx` (o comum em `src/blocos/tarefas/telaItem.tsx`), blocos Compromissos, Projetos e Remédios na área e as linhas no Hoje (a dose do remédio e a etapa do projeto se marcam ali). Remédio não vai para o Nivo.

## Lote 3: o banco e o Nivo
- Feito (26/12/2026, ok do Marcel): a tabela `itens` (migração `f03_itens`), uma só para as seis coisas, com o item inteiro em `documento` e `apagado` para o outro aparelho saber. `loja03.tsx` sobe pela fila e lê por partes, como a loja da 01.
- Uma tabela por coisa (`tarefas`, `compromissos`, `projetos`, `remedios`, `notas`, `listas`), RLS por `owner_id`, no mesmo formato de sincronia que a 01 escolher (fila e leitura por partes). SQL pronto para colar (`AAAAMMDDHHMMSS_f03_*.sql`), só com o ok do Marcel ou do Gus.
- Os blocos do Nivo para ver, criar e mudar cada coisa (no formato da 05). Remédio é dado de saúde: só vai para o Nivo com o aceite (frente 09).

## Decidido
- "Para assistir" (filmes e séries) fica fora da 1.0 (Marcel, 26/12/2026).
