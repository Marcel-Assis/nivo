# Nivo

O app pessoal com IA: você conta o que quer mudar ("quero voltar a correr", "preciso estudar para a prova de março"),
a IA tira as dúvidas e monta um **plano** com hábitos, tarefas com data e a rotina do dia. Você aceita, pede para mudar ou edita,
e o Nivo mostra, dia a dia, o que o plano pede. Nasceu do Pessoal do Homya (Marcel, 22/12/2026); o Homya fica só com a casa.

Feito em **Expo (React Native) com TypeScript**, expo-router e NativeWind, no mesmo esquema do Homya: o mesmo código vira site
(PWA instalável) e, depois, app para iPhone e Android. Cores em `src/tema/cores.js`.

## Telas (versão 0.2)

- **Conversa** (início, `src/app/(abas)/index.tsx`): pergunta "O que você quer mudar?", com 4 sugestões de um toque. A resposta da IA
  pode trazer o **plano proposto** num cartão (`CartaoPlano`): "Começar este plano" cria tudo de uma vez; "Mudar algo" abre o campo para pedir a mudança.
- **Hoje**: o que os planos valendo pedem hoje (hábitos do dia da semana e tarefas; a atrasada aparece até ser feita, em vermelho),
  marcar feito na linha (o feito vai para o fim) e a **rotina do dia** por horário.
- **Planos**: valendo, pausados e terminados. A página do plano (`/plano/[id]`) mostra hábitos, tarefas com data (marcar feita), rotina e dicas;
  Pausar, Retomar, Terminar e Apagar (com Desfazer).
- **Você**: dias seguidos, feitos em 7 dias, a conta, "Já usa o Homya?" (exportação, em breve) e começar uma conversa nova.

## Dados

- `src/dados/tipos.ts`: o Plano (`habitos` com dias da semana e hora, `tarefas` com o dia depois do início, `rotina`, `dicas`).
- `src/dados/loja.tsx`: tudo fica no aparelho (AsyncStorage, funciona sem internet e sem conta). Com login, os planos aceitos e os feitos
  sobem para o banco e, ao entrar em outro aparelho, o mais recente ganha. A conversa e as propostas não aceitas ficam só no aparelho.
- `src/dados/ia.ts`: com login chama a função `nivo-ia`; sem login responde a IA de demonstração (`src/dados/exemplo.ts`: corrida, estudo, sono, leitura).

## IA (função `nivo-ia`)

`supabase/functions/nivo-ia/index.ts`: recebe as últimas 20 mensagens, confere o login e o limite do dia (30 mensagens, `usar_ia()`),
e chama o Claude (`claude-opus-5-6`, esforço baixo, com o reserva automático em caso de recusa). Quando já sabe o objetivo e o prazo,
a IA chama a ferramenta `propor_plano` (esquema estrito) e o app mostra o cartão. A chave fica só na função:
`supabase secrets set ANTHROPIC_API_KEY=...` e `supabase functions deploy nivo-ia`.

## Banco (Supabase `nivo`)

O banco do Nivo de vagas foi limpo em 22/12/2026 (com o ok do Marcel). O esquema novo está em `supabase/migrations/20261222010000_nivo_pessoal.sql`:
`planos` (o documento do plano aceito), `feitos` (hábito por dia ou tarefa) e `privado.uso_ia` (mensagens por dia), tudo com RLS por `owner_id`.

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

