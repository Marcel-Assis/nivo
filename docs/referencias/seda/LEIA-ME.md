# Nivo · tema Seda

**Rumo escolhido pelo Gus (24/12/2026 23:12Z): o Seda fica IGUAL AO HOMYA**, com as telas e funções do Nivo. Valem os prints `v2/` (v2-1-telas, v2-2-claro-aparencia; fonte `fonte/seda2.css` e `fonte/gerar2.py`), APROVADOS pelo Gus em 24/12/2026 23:19Z (referência final):
cartões de vidro (`#1414149E` + desfoque 22, borda `#FFFFFF14`, raio 19; claro `#FFFFFFB3`), campo do assistente em pílula de vidro com o símbolo do Nivo, cartão principal com frase e barra, listas com faixa de 3 px na cor da área à esquerda e check de 24 px (toque de 44) à direita, menu de vidro flutuante com ícones (Áreas, Hoje no meio em círculo, Você), Aparência em cartões com a chave Escuro | Claro | Celular. Cores, fundo Vidro, Hanken e destaque abaixo continuam valendo.

**O assistente do Nivo se chama Nivo** (Gus, 24/12/2026 23:14Z): o campo diz "Pergunte ao Nivo" e a memória vira "O que o Nivo sabe de você". O app continua Nivo (Nivo Plus, Nivo claro/escuro).

## Versão minimalista (v1, NÃO escolhida, só histórico)

Para a frente 06 (Temas). Mesmas telas, medidas e regras do Nivo minimalista (`../fonte/min.css`); muda só a pele. Fonte exata: `fonte/seda.css` (por cima do min.css) e `fonte/gerar.py`.

- Pranchas: `s1-telas` (Hoje, uma área, Você no escuro verde), `s2-cores` (as 4 cores), `s3-claro`, `s4-aparencia`.
- Fundo: o papel de parede **Vidro** do Homya na cor escolhida (`fonte/img/vidro-*.jpg`, os mesmos de `assets/images/fundos` do homya-app), alinhado ao alto, cobrindo a tela; sem cartões de vidro.
- Letra: Hanken Grotesk em tudo (título 700, -0,035em; frase 600).
- Escuro (padrão do Seda): fundo `#050607`, texto `#ECECEC`, secundário `#A8A8A8`, botão e check invertidos (`#ECECEC` com `#0D0D0D`).
- Claro: fundo `#F7F8F8`, texto `#0D0D0D`, secundário `#5D5D5D`, botão `#0D0D0D` com branco.
- Destaque (no lugar do lima): escuro = a palavra na cor (`#4CC38A`, `#7AAEFF`, `#F0A35E`, `#B79CFF`); claro = faixa da cor forte a 24% atrás da palavra, texto em tinta (`#087450`, `#2A62C9`, `#A64F0A`, `#7A4FD1`). A cor só pinta: a luz do fundo, o quadradinho do símbolo e a palavra em destaque (inclusive a aba ativa do menu).
- Símbolo: quadrado na cor, escada `#0D0D0D` no escuro e branca no claro.
- Ponto das áreas: escuro mantém as cores do Nivo; claro usa os tons fortes `#2F6FDB`, `#B4570B`, `#0A7F5A`, `#7A4FD1` (os do Nivo ficam abaixo de 3:1 no claro).
- **Círculo vazio de marcar:** `#777777` no escuro e `#7A7A7A` no claro, para dar 3:1 (o que se toca). Os valores da lista (`#2A2A2A` e `#F0F0F2`) dão 1,4:1 e 1,07:1. O mesmo vale para o Nivo claro/escuro (`#E4E1D8`, `#24231F`): o teste de contraste da frente 06 vai acusar; depende do ok do Gus.
- Aparência (Você › Aparência): Tema = Nivo claro (padrão), Nivo escuro, Seguir o celular, Seda. Escolhido o Seda, aparecem "Cor do Seda" (4 círculos de 44 px com o nome embaixo) e "Fundo" (Escuro, Claro, Seguir o celular).
