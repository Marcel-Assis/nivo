# AGENTS.md: instruções para qualquer IA no Nivo

- Tudo em pt-BR (código, comentários, textos, commits). Guia e histórico: [LEIA-ME.md](LEIA-ME.md).
- Stack: Expo + expo-router + NativeWind; web publicada no Cloudflare Workers (`npm run build:web`). Mesmo esquema do Homya.
- Desktop primeiro (`useLargo()` em `src/components/ui.tsx`), celular continua funcionando. Tema claro.
- Cores só pelos nomes de `src/tema/cores.js` (fundo, cartao, borda, texto, apagado, nivel, nivel-suave, nivel-forte…); o verde-limão `nivel` é só preenchimento, texto verde é `nivel-forte`. Peças em `src/components/ui.tsx` antes de criar outra.
  Ícones do Lucide. Toque com pelo menos 44 px. Campo com letra de 17 px.
- O repositório é público: nada de segredo nem dado pessoal. Só a chave pública do Supabase, e só no `.env`.
- Mudança no banco (Supabase `nivo`) ou em produção: só com o ok do Marcel.
- Princípios do produto: transparência (endereço e salário à vista), sem destaque pago, IA que explica o motivo, resposta para todos,
  competência portátil (a prova é da competência, não do curso).
