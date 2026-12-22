# AGENTS.md: instruções para qualquer IA no Nivo

- O Nivo é o app pessoal com IA (Marcel, 22/12/2026): a pessoa conta o que quer mudar, a IA monta o **plano** (hábitos, tarefas com data,
  rotina do dia) e ajusta com ela. Nasceu do Pessoal do Homya, que fica só com a casa. O Nivo de vagas saiu (código e banco limpos).
- Tudo em pt-BR (código, comentários, textos, commits). Guia e histórico: [LEIA-ME.md](LEIA-ME.md).
- Stack: Expo + expo-router + NativeWind; web publicada no Cloudflare Workers (`npm run build:web`). Mesmo esquema do Homya.
- Funciona no celular e no computador (`useLargo()` em `src/components/ui.tsx`: menu lateral no largo, menu de baixo no estreito). Identidade **papel, tinta e um degrau lima** (proposta de visual v1, Marcel, 22/12/2026; substitui o Cromo): claro é o padrão e o escuro (Noite) segue o aparelho; papel `#F4F2EC`, tinta `#15140F`, o lima `#D7FF3C` só no que avança (aba aberta, cartão principal do Hoje, nível atual, símbolo), sempre com tinta por cima; uma cor por plano (lilás, céu, pêssego, menta); títulos em Bricolage Grotesque, texto em Instrument Sans. Símbolo: o N ao contrário liso num quadrado lima (`Simbolo`). 3 abas: Hoje · Planos · Você (a constância mora em Você); o campo do assistente (`CampoIA`) fica no alto de cada aba, com a sugestão da tela; o menu é uma pílula de tinta flutuando. Sem sequência que zera e sem amontoar atrasadas.
- Cores só pelos nomes de `src/tema/cores.js` (fundo, cartao, sup2, borda, linha, texto, apagado, lima, sobre-lima, acao, sobre-acao, p1–p4, ok, perigo), que viram variáveis CSS (`src/global.css`, claro e escuro); a cor de cada plano vem de `corDoPlano()`. Nunca texto lima sobre fundo claro. Peças em `src/components/ui.tsx` antes de criar outra.
  Ícones do Lucide. Toque com pelo menos 44 px. Campo com letra de 17 px. Apagar tem Desfazer (`Desfazer`), não pergunta "tem certeza?".
- Dados: `src/dados/loja.tsx` guarda no aparelho e, com login, sobe para o banco (`planos`, `feitos`, `registros`). Hábito que se mede: `medida` (`src/dados/medidas.ts`); o que vem do Pessoal do Homya entra por lotes. A proposta da IA e a conversa ficam só no aparelho.
- IA: só pela função `supabase/functions/nivo-ia` (Haiku conversa, Sonnet monta o plano; chave só lá, limite por dia em `usar_ia`). Sem login, `src/dados/exemplo.ts` responde.
- O repositório é público: nada de segredo nem dado pessoal. Só a chave pública do Supabase, e só no `.env`.
- Mudança no banco (Supabase `nivo`) ou em produção: só com o ok do Marcel. Layout novo: prints antes.
- Princípios: a IA propõe e a pessoa decide (nada é criado sem "Começar este plano"); plano pequeno que dá para seguir; você contra você mesmo, sem ranking.
- Com o Homya: o combinado está em [docs/integracao-homya.md](docs/integracao-homya.md) (o do Nivo é o principal). No Nivo tudo é individual; nada da casa entra. Mudou algo do combinado: suba a versão e escreva no histórico.
