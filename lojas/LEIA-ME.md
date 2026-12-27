# Lojas: o material da App Store e do Google Play

Preparado em 27/12/2026 para a versão 1.0. Nada foi enviado às lojas: o envio é do Marcel ou do Gus, depois do teste completo e do build.

| Arquivo | O que tem |
|---|---|
| [textos.md](textos.md) | nome, subtítulo, palavras-chave, descrições, novidades, URLs, legendas e texto alternativo das imagens |
| [questionarios.md](questionarios.md) | privacidade (App Store e Segurança dos dados do Play), classificação etária, saúde, IA generativa, finanças, público-alvo |
| [notas-revisao.md](notas-revisao.md) | as notas para a revisão da Apple (por que o login é obrigatório) e o acesso ao app do Play |
| [conferir.md](conferir.md) | a conferência dos questionários com o código (frente 09) |
| `imagens/iphone-6.9/` | 9 imagens (conversas em balões com a tela do app, e o Hoje, o progresso e as áreas desenhados) 1320 × 2868 (iPhone 6,9", a que a Apple exige; ela reduz para os menores) |
| `imagens/ipad-13/` | 9 imagens 2064 × 2752 (iPad 13", exigido porque o app roda no iPad, `supportsTablet`) |
| `imagens/play-celular/` | 8 imagens (o máximo do Play) 1080 × 1920 (9:16, o mínimo para o Play destacar o app) |
| `imagens/play-arte-destaque-1024x500.png` | a arte de destaque do Play |
| `imagens/play-icone-lima-512.png` · `play-icone-escuro-512.png` | o ícone de 512 px do Play: o lima (o da loja) e o escuro (igual ao do celular). Na App Store o ícone sai do próprio app (o escuro). |

Limites conferidos em 27/12/2026 na [ajuda do App Store Connect](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications),
na [ajuda do Play Console](https://support.google.com/googleplay/android-developer/answer/9866151) e nas [classificações etárias da Apple](https://developer.apple.com/help/app-store-connect/reference/age-ratings).
`python3 tools/lojas/contar.py` confere o tamanho de cada texto.

## Refazer as imagens

As imagens são conversas em balões com a tela de verdade do app (`tools/lojas/cenas.json`: as falas, o título e a tela de cada uma).

1. As telas cruas, com dados fictícios montados pelo próprio fluxo do app sem conta (a IA de exemplo responde), com o relógio parado em 28/12/2026, 19:40:
   `EXPO_PUBLIC_LOGIN=nao npx expo export --platform web --output-dir /tmp/lj/web` e `node tools/lojas/serve.js` (porta 8123);
   em `/tmp/lj`, com cópias de `monta.js`, `semear.py`, `foto.js`, `telas.json` e `extra.js`: `node monta.js`, `python3 semear.py`,
   `node foto.js semeado.json cel3 390 844 3`, `node foto.js semeado.json ipad 1032 1376 2` e `node extra.js` (a proposta e o plano de juntar).
   Para o iPad, recorte a coluna do conteúdo: `ipad-col/` = `ipad/` de x 640 a 1920.
2. Fontes em `/tmp/lj`: `brico.ttf` (Bricolage Grotesque 700) e `inst500.ttf` (Instrument Sans 500), do Google Fonts.
3. Na raiz: `node tools/lojas/cenas.js` (as imagens nos 3 tamanhos; `fora` numa cena tira ela de um tamanho) e `python3 tools/lojas/arte.py` (a arte de destaque e o ícone do Play).
