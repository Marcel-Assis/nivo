# AGENTS.md: instruções para qualquer IA no Nivo

- O Nivo é o app pessoal com IA (Marcel, 22/12/2026): a pessoa conta o que quer mudar, a IA monta o **plano** (hábitos, tarefas com data,
  rotina do dia) e ajusta com ela. Nasceu do Pessoal do Homya, que fica só com a casa. O Nivo de vagas saiu (código e banco limpos).
- Tudo em pt-BR (código, comentários, textos, commits). Guia e histórico: [LEIA-ME.md](LEIA-ME.md).
- Stack: Expo + expo-router + NativeWind; web publicada no Cloudflare Workers (`npm run build:web`). Mesmo esquema do Homya.
- Funciona no celular e no computador (`useLargo()` em `src/components/ui.tsx`: menu lateral no largo, menu de baixo no estreito). Identidade **Cromo** (Marcel, 22/12/2026: nova, moderna, premium e futurista; nada do Nivo antigo): grafite, branco, um único laranja só no que pede ação agora, letra Sora fina e grande, linhas finas no lugar de cartões, botão principal invertido (branco). Hoje é o início; o campo do Nivo (`CampoIA`) fica embaixo, acima do menu. Sem sequência que zera e sem amontoar atrasadas.
- Cores só pelos nomes de `src/tema/cores.js` (fundo, cartao, borda, linha, texto, apagado, nivel, nivel-forte…); `nivel` é o laranja (preenchimento), texto laranja é `nivel-forte`. Peças em `src/components/ui.tsx` antes de criar outra.
  Ícones do Lucide. Toque com pelo menos 44 px. Campo com letra de 17 px. Apagar tem Desfazer (`Desfazer`), não pergunta "tem certeza?".
- Dados: `src/dados/loja.tsx` guarda no aparelho e, com login, sobe para o banco (`planos`, `feitos`, `registros`). Hábito que se mede: `medida` (`src/dados/medidas.ts`); o que vem do Pessoal do Homya entra por lotes. A proposta da IA e a conversa ficam só no aparelho.
- IA: só pela função `supabase/functions/nivo-ia` (Haiku conversa, Sonnet monta o plano; chave só lá, limite por dia em `usar_ia`). Sem login, `src/dados/exemplo.ts` responde.
- O repositório é público: nada de segredo nem dado pessoal. Só a chave pública do Supabase, e só no `.env`.
- Mudança no banco (Supabase `nivo`) ou em produção: só com o ok do Marcel. Layout novo: prints antes.
- Princípios: a IA propõe e a pessoa decide (nada é criado sem "Começar este plano"); plano pequeno que dá para seguir; você contra você mesmo, sem ranking.
