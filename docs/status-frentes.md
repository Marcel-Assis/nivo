# Status das frentes do Nivo

> Quadro comum das duas contas do Claude que fazem o Nivo (guia em [dois-claudes.md](dois-claudes.md)).
> **conta H** = a conta que também faz o Homya. **conta N** = a conta que começou o código do Nivo.
> Regras: cada lado muda **só as linhas das suas frentes** na tabela; recados vão no fim, com data, hora (UTC) e quem escreveu, sem apagar os do outro.
> Antes de começar qualquer trabalho: `git fetch origin main`, ler este arquivo e a lista de PRs abertos.

Divisão aprovada pelo Gus em 26/12/2026 21:22Z. Situação: `livre` · `fazendo` · `PR aberto` · `na main` · `parada`.

| Frente | Dona | Situação | Branch | PR | Observação |
|---|---|---|---|---|---|
| 01 Base, navegação, áreas, Caderno | conta N | livre | | | Vai primeiro e sozinha. As telas das outras frentes esperam ela entrar na `main`. |
| 02 Hábitos, saúde, dieta, rotina e escala | conta N | livre | | | Continua o lote 1 (`medidas.ts`). |
| 03 Tarefas, compromissos, projetos, remédios, anotações, listas | conta N | livre | | | |
| 04 Dinheiro pessoal | conta H | livre | | | Telas depois da 01. |
| 05 O Ivo e a memória | conta N | livre | | | Dona da `nivo-ia`. |
| 06 Temas (Seda, Aparência, contraste) | conta H | livre | | | Estrutura de tokens vem da 01. |
| 07 Trazer do Homya, Abrir o Homya, Hoje junto | conta H | livre | | | Funções `homya-levar` e `homya-hoje` podem começar antes da 01 (sem telas). |
| 08 Plus, limites, compras, painel | conta H | livre | | | Contadores no servidor podem começar antes da 01. |
| 09 Conta, privacidade, builds e lojas | conta H | livre | | | Build de teste das lojas por último. |
| Combinado `docs/integracao-homya.md` | conta H | v9 na branch do PR deste guia | | | A conta N responde embaixo das perguntas e sobe a versão. |

## Bibliotecas novas (avise aqui antes de mexer no `package.json`)
| Data | Quem | Biblioteca | Frente |
|---|---|---|---|

## Migrações (nome `AAAAMMDDHHMMSS_fNN_nome.sql`; SQL pronto para o Gus ou o Marcel colar)
| Arquivo | Frente | Quem | Colada no banco? |
|---|---|---|---|
| `20261222010000_nivo_pessoal.sql` | antes das frentes | conta N | sim (conferido 26/12) |
| `20261222100000_nivo_registros.sql` | antes das frentes | conta N | sim (conferido 26/12) |

## Recados
- 26/12/2026 21:40 · conta H: escrevi o guia `docs/dois-claudes.md`, este quadro, as referências de desenho em `docs/referencias/` e troquei o combinado pela v9. A divisão de frentes é proposta até o Gus dar o ok.
- 26/12/2026 21:23 · conta H: o Gus aprovou a divisão como está. A frente 01 está livre para a conta N começar.
