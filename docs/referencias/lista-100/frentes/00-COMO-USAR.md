# Nivo: frentes em paralelo (para o Claude do Nivo)

O código do Nivo é feito na outra conta do Claude (repo Marcel-Assis/nivo). Abra **uma conversa por frente** lá, colando:
1. a lista completa `../LISTA-para-o-claude-do-nivo.md`;
2. o arquivo da frente (01 a 09).

## Ordem
- **01 Base vem primeiro e sozinha** (as outras dependem dos tokens, do menu e do registro de blocos). Só abra as outras depois que o PR da 01 entrar.
- Depois, **02 a 09 rodam juntas**.

## Regras para não conflitar (valem para todas)
- Cada frente só mexe nas pastas que são dela (escrito no arquivo da frente). Precisa mudar algo de outra frente: pede ao Gus para avisar a dona.
- Arquivos comuns (menu, registro de blocos da área, tipos do banco, lista de migrações) recebem **só linhas novas**, nunca reescrita.
- Migração de banco: cada frente usa o seu prefixo de nome (ex.: `20261225_02_habitos_*.sql`) para não colidir número.
- Um PR por frente, pronto para revisão, com testes da própria frente.
- Tela nova: prints para o ok do Gus antes do merge.
- Ao terminar, marque `[x]` na lista completa só nos itens da frente.

## Pastas de cada frente (proposta; a 01 confirma com a estrutura real do repo e corrige aqui)
Base Expo + expo-router, como o Homya. Daqui não foi possível abrir o repo do Nivo, então os nomes são o combinado a seguir.

| Frente | Dona de (só ela muda) | Comuns onde só acrescenta linha |
|---|---|---|
| 01 Base | `app.json`, `eas.json`, `app/_layout.tsx`, `app/(abas)/_layout.tsx`, `app/(abas)/hoje.tsx`, `app/(abas)/areas/*`, `src/dados/fila.ts`, `src/dados/partes.ts`, `src/dados/areas.ts`, `src/blocos/registro.ts`, `src/tema/tokens.ts` (estrutura), `src/ui/*` (peças) | cria os comuns |
| 02 Hábitos e rotina | `src/blocos/habitos/*`, `src/blocos/rotina/*`, `app/habito/*`, `app/rotina/*`, `src/widgets/*`, `supabase/migrations/*_02_*` | `src/blocos/registro.ts`, `src/dados/partes.ts` |
| 03 Tarefas e notas | `src/blocos/tarefas/*`, `src/blocos/agenda/*`, `src/blocos/projetos/*`, `src/blocos/remedios/*`, `src/blocos/notas/*`, `src/blocos/listas/*`, `app/tarefa/*`, `app/nota/*`, `app/lista/*`, `supabase/migrations/*_03_*` | idem |
| 04 Dinheiro | `src/blocos/dinheiro/*`, `app/dinheiro/*`, `supabase/migrations/*_04_*` | idem |
| 05 Assistente | `supabase/functions/assistente/*`, `src/assistente/*`, `app/conversa/*`, `app/plano/*`, `app/(abas)/voce/memoria.tsx`, `supabase/migrations/*_05_*` | `src/blocos/registro.ts` (bloco Planos) |
| 06 Temas | `src/tema/seda.ts`, `src/tema/nivo.ts`, `src/tema/fundo/*`, fontes em `assets/fonts/*`, `app/(abas)/voce/aparencia.tsx`, `__tests__/contraste.test.ts` | `src/tema/tokens.ts` (só a lista de temas) |
| 07 Trazer do Homya | `supabase/functions/homya-levar/*`, `app/homya/*` (volta e importar), `src/importar/*`, `supabase/migrations/*_07_*` | linha "Abrir o Homya" em `app/(abas)/voce/index.tsx` |
| 08 Plus | `src/plus/*`, `app/plus/*`, `supabase/functions/compras/*`, `app/admin/*`, `supabase/migrations/*_08_*` | linha do Plus na Você |
| 09 Conta e lojas | `app/entrar/*`, `app/(abas)/voce/conta.tsx`, `src/dados/auth.ts`, `lojas/*`, `.github/workflows/lojas.yml`, `supabase/migrations/*_09_*` | `app.json` (só permissões e chaves de login, depois da 01) |

`app/(abas)/voce/index.tsx`: criada pela 01; as outras só acrescentam a sua linha.

## Ordem
1. **01 Base** sozinha (inclui a estrutura de tokens com dois temas vazios) → merge.
2. Em paralelo: 02, 03, 04, 05, 06, 08, 09.
3. **07** pode começar junto, mas o merge vem depois de 02, 03 e 04 (grava nos dados delas).
4. **06** pode começar pela estrutura; aplica o visual final quando os prints do tema Seda (thread de desenho) tiverem o ok do Gus.
5. **09** faz o build de teste das lojas por último, quando 01 a 08 estiverem na main.

## Regra do assistente (vale para 02, 03, 04, 07)
Cada frente que cria uma coisa nova entrega também o bloco do assistente para ver, criar e mudar essa coisa (arquivo próprio em `supabase/functions/assistente/blocos/<frente>.ts`, uma linha no registro). Sem bloco, o teste de cobertura da 05 falha.
