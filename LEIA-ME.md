# Nivo

O app pessoal com IA: você conta o que quer mudar ("quero voltar a correr", "preciso estudar para a prova de março"),
a IA tira as dúvidas e monta um **plano** com hábitos, tarefas com data e a rotina do dia. Você aceita, pede para mudar ou edita,
e o Nivo mostra, dia a dia, o que o plano pede. Nasceu do Pessoal do Homya (Marcel, 22/12/2026); o Homya fica só com a casa.

Feito em **Expo (React Native) com TypeScript**, expo-router e NativeWind, no mesmo esquema do Homya: o mesmo código vira site
(PWA instalável) e, depois, app para iPhone e Android. Cores em `src/tema/cores.js`.

## Telas (versão 0.2)

Visual **papel, tinta e um degrau lima** (proposta v1 do Marcel, 22/12/2026; o Cromo saiu). Claro por padrão, escuro quando o aparelho está no escuro (as cores são variáveis CSS em `src/global.css`, geradas de `src/tema/cores.js`). Menu: Hoje · Planos · Você, numa pílula flutuando; a constância (dias com algum passo, sem sequência) e o placar dos planos moram em Você (`src/dados/constancia.ts`). A IA não é uma aba: o campo do alto de cada aba (`CampoIA`) abre a Conversa com a sugestão da tela. Letras na web: Bricolage Grotesque (títulos) e Instrument Sans (Google Fonts, em `public/index.html`). Símbolo: o N ao contrário liso (`Simbolo`, em `src/components/ui.tsx`).

- **Hoje** (início, `src/app/(abas)/index.tsx`): o que os planos valendo pedem hoje, no alto o **Agora** (a próxima coisa, com Feito e "Hoje não dá"), o resto em linhas finas, "Adicionar tarefa para hoje"
  (tarefa avulsa, no plano escondido `avulsos`) e a **rotina do dia**. O que ficou para trás **não amontoa** no dia seguinte: fica recolhido
  em "Ficou para trás (N)", com "Hoje" em cada linha e "Reorganizar com o Nivo".
- **Conversa** (`src/app/conversa.tsx`): conte o que quer mudar. A resposta pode trazer o **plano proposto** num cartão (`CartaoPlano`):
  "Começar este plano" cria tudo de uma vez; "Mudar algo" abre o campo para pedir a mudança. `?texto=` já deixa a frase no campo.
- **Planos**: valendo, pausados e terminados. A página do plano (`/plano/[id]`) mostra hábitos, tarefas com data, rotina e dicas;
  Pausar, Retomar, Terminar e Apagar (com Desfazer).
- **Hábito que se mede** (trazido do Pessoal do Homya, lote 1): água em ml, páginas, minutos, km, horas ou vezes (`src/dados/medidas.ts`,
  `PRONTAS`). No Hoje a linha tem o "+" (+250 ml) e mostra "750 ml de 2 L"; chegou no alvo, o dia conta como feito. A página do hábito
  (`/habito/[plano]/[id]`) tem o dia com − e +, "Completar", as últimas 4 semanas em bolinhas (sem sequência que zera), dias no alvo,
  média e melhor dia, e "Como medir" para trocar a unidade e o alvo. Plano antigo com alvo em texto ("2 litros") vira medida sozinho.
- **Evolução**: dias com algo feito nesta semana (sem sequência que zera) e, por plano, o feito sobre o previsto nos últimos 7 dias.
- **Você**: a conta, "Já usa o Homya?" (exportação, em breve) e começar uma conversa nova.

## Dados

- `src/dados/tipos.ts`: o Plano (`habitos` com dias da semana, hora e `medida` opcional, `tarefas` com o dia depois do início, `rotina`, `dicas`).
- `src/dados/loja.tsx`: tudo fica no aparelho (AsyncStorage, funciona sem internet e sem conta). Com login, os planos aceitos, os feitos e os registros
  (quanto foi anotado no dia de um hábito que se mede) sobem para o banco e, ao entrar em outro aparelho, o mais recente ganha. A conversa e as propostas não aceitas ficam só no aparelho.
- `src/dados/ia.ts`: com login chama a função `nivo-ia`; sem login responde a IA de demonstração (`src/dados/exemplo.ts`: corrida, estudo, sono, leitura).

## IA (função `nivo-ia`)

`supabase/functions/nivo-ia/index.ts`: recebe as últimas 20 mensagens, confere o login e o limite do dia (30 mensagens, `usar_ia()`),
e conversa no **Haiku** (`claude-haiku-5-5`, esforço baixo). Quando já dá para montar ou mudar um plano, o Haiku chama `montar_plano`
e o **Sonnet** (`claude-sonnet-5-6`, esforço médio, reserva automático em caso de recusa) monta o plano com `propor_plano` (esquema estrito);
o app mostra o cartão. Escolha do Marcel (22/12/2026), pelo custo: cerca de R$ 2 por assinante por mês no uso moderado. A chave fica só na função:
`supabase secrets set ANTHROPIC_API_KEY=...` e `supabase functions deploy nivo-ia`.

## Banco (Supabase `nivo`)

O banco do Nivo de vagas foi limpo em 22/12/2026 (com o ok do Marcel). O esquema novo está em `supabase/migrations/20261222010000_nivo_pessoal.sql`:
`planos` (o documento do plano aceito; chave `owner_id` + `id`), `feitos` (hábito por dia ou tarefa) e `privado.uso_ia` (mensagens por dia), tudo com RLS por `owner_id`.
`20261222100000_nivo_registros.sql`: `registros` (o valor do dia de um hábito que se mede, pela chave do feito). Sem ela no banco, os registros ficam só no aparelho.

## Rodar

```bash
npm install
npm run web          # abre no navegador
npm run build:web    # gera a pasta dist (o site publicado)
npm run tipos        # confere os tipos
```

## PWA

- `public/manifest.json`: nome, cores, ícones (`public/icons`).
- `public/sw.js`: abre rápido e sem internet (a página vem da cópia guardada e a nova é buscada por trás; versão nova recarrega uma vez).
- `src/lib/pwa.ts`: registra o service worker e guarda o pedido de instalação; `src/components/Instalar.tsx` é o aviso.

## Publicar (Cloudflare Workers, como o homya.app)

No painel do Cloudflare: Workers & Pages › Create › Import a repository › `Marcel-Assis/nivo`.
Build command `npm run build:web`, deploy command `npx wrangler deploy` (o `wrangler.jsonc` já aponta para a pasta `dist`).
Cada merge na `main` publica sozinho em `nivo.<sua-conta>.workers.dev`.

