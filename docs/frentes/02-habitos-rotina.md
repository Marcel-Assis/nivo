# Frente 02 (conta N): hábitos, saúde, dieta, rotina e escala

Lista da frente: `docs/referencias/lista-100/frentes/02-habitos-rotina.md` e a seção 2 da `LISTA.md` (PR 7).
Pastas da frente: `src/blocos/habitos/*`, `src/blocos/rotina/*`, `src/app/habito/*`, `src/app/rotina/*`, `src/dados/medidas.ts`, `supabase/migrations/*_f02_*`.

## Como é feita
As telas dependem da frente 01 (menu Áreas · Hoje · Você, registro de blocos, Caderno). Até ela entrar na `main`, a 02 faz só regras puras,
sem tela, sem banco e sem biblioteca nova. Depois, cada lote liga as regras a um bloco da área e ao Hoje pelo registro de blocos.

## Lotes
| Lote | O quê | Situação |
|---|---|---|
| A | Regras puras: escala (5x2, 12x36, 24x48, 6x1, 5x1, 4x4, turnos que giram, plantão que vira a noite), histórico de escala que não reescreve o passado, mudar um dia (folga, plantão extra, trocar dois dias, atrasar, desfazer), tipos de dia do acordar ao dormir, rotina do dia, buracos livres para o Nivo pôr hábitos e tarefas; tipos de hábito com os nomes do Homya e as contas de água, sono, leitura, pomodoro, treino, corrida, parar de, peso e ciclo; `Origem` (plano e etapa do Nivo) | este PR |
| B | Dieta (regras em `src/blocos/habitos/dieta.ts`; a base de alimentos depois): refeições do dia, base de alimentos com medidas caseiras e kcal, "Comi isto" com gramas e macros, calorias de hoje (meta, comeu, gastou no treino, resta), custo | regras neste PR |
| B2 | Base TACO (`src/blocos/habitos/taco.ts`, gerada do JSON do taco-br e conferida por amostra) e a tela da dieta (`/habito/dieta`, em Você › Dieta) | feito |
| C | Telas: bloco Hábitos e bloco Rotina da área, página de cada tipo, criar hábito fácil com ideias prontas, rotina e escala, mudar um dia, linhas no Hoje | depois da 01, com prints antes |
| D | Banco: tabela `dados02` (migração `20261226230432_f02_dados.sql`, aplicada), três documentos por pessoa (rotina, habitos, dieta); `src/blocos/habitos/fonte02.ts` e `Sincronizar02.tsx` sobem e descem, o mais novo ganha | feito |
| E | Serviço de avisos `src/blocos/avisos/` (expo-notifications no celular; no navegador, com o Nivo aberto): `definirAvisos(origem, lista)` troca os avisos de uma frente; limite por dia e silêncio da noite em Você › Avisos. Lembretes dos hábitos com hora já usam | feito |
| E2 | Widget do Hoje (`src/widget/`, `expo-widgets`): iPhone pequeno, médio e tela bloqueada (só o número); Android 4 × 2 e 2 × 2. Lê só o que o app deixou (hoje e amanhã); sem login, o convite para entrar. Marcar no widget: depois | feito (falta a build) |
| F | Bloco do Nivo para ver, criar e mudar hábitos e rotina (`supabase/functions/.../blocos/02`) | quando a 05 publicar o registro |

## Regras que ficam no código, não na IA
- O dia de trabalho, as folgas, as horas da semana e os buracos livres vêm de `src/blocos/rotina/`. O Nivo só pergunta e grava a escala.
- Trocar a escala entra no histórico com "desde": o passado continua igual.
- Mudar um dia é uma exceção daquele dia; desfazer volta ao que a escala diz.
- Nada zera: "parar de" guarda a melhor marca e o total; recomeçar não apaga nada.
- Ciclo e peso são dados de saúde: na tela, só depois do aceite da frente 09.

## Escolhas (fáceis de mudar)
- Jejum intermitente e Respirar: tipos `fast` e `breathe`, só no Nivo, até o Homya ter nomes para eles.
- Base de alimentos da dieta: a tabela TACO, 4ª edição (NEPA/Unicamp, 2011). A obra diz "É permitida a reprodução parcial ou total desta obra, desde que citada a fonte" e não restringe uso comercial: citar a fonte na tela da dieta e na Ajuda.

## Testes
`node --import ./testes/frente-02/ts.mjs --test testes/frente-02/*.test.mjs` (Node 22.18 ou mais novo; sem biblioteca nova).
Quando a 01 criar o CI, estes testes entram nele.
