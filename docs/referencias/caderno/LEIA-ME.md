# Nivo: padrão visual oficial (aprovado pelo Gus em 24/12/2026)

Cole este arquivo e as imagens no outro Claude. O **estilo minimalista** (pranchas `m1` a `m5`) é o padrão oficial do Nivo, aprovado pelo Gus em 24/12/2026 ("gostei muito do estilo, pode salvar como padrão oficial"). A pasta `fonte/` tem o HTML de cada prancha; `fonte/min.css` é a referência exata de medidas e cores. `v1-superada/` é só histórico (a primeira versão, com cartões).

## O que é o Nivo
App pessoal, separado do Homya (que é só da casa). Tudo é individual. Linguagem bem simples, contraste WCAG AA sempre, toque de pelo menos 44 px. Começa como PWA.

**Modelo (Gus, 24/12): as áreas organizam, o Hoje executa.** É a mesma ideia do Homya, mas para a vida pessoal.
- **Áreas da vida** (Estudo, Saúde, Leitura, Dinheiro… a pessoa cria as dela): é onde se cria e se organiza. A tela de uma área é um **resumo em blocos** (Planos, Hábitos, Listas, Anotações), cada um com o seu +.
- **Hoje:** junta o que é de hoje de todas as áreas, agrupado por área, e é onde a pessoa faz (marca).
- **Menu:** Áreas · Hoje (no meio) · Você.
- Um **plano** (o assistente monta o caminho em níveis e ajusta quando a vida muda) mora dentro de uma área.
- O **assistente** fica na primeira linha de toda tela.
- **Memória da pessoa no centro (Gus, 24/12):** "O que o Nivo sabe de você" é o que faz do Nivo um assistente pessoal de verdade. As preferências (horário em que rende mais, tempo livre, gostos, objetivos, o que já não funcionou) entram em toda decisão: na criação e no ajuste dos planos, nas sugestões do Hoje e nas respostas. A pessoa sempre vê, corrige e apaga o que ele sabe, e o Nivo diz quando usou uma preferência (ex.: "pus de manhã porque você rende mais cedo").

## Identidade
- Claro é o padrão: Papel `#F4F2EC` (fundo), Tinta `#15140F` (texto e botão), texto secundário `#5C5A52`, círculo vazio `#E4E1D8`.
- Escuro: fundo `#100F0C`, texto `#F2F0E8`, secundário `#A9A699`, círculo vazio `#24231F`; botão claro com texto escuro.
- Lima `#D7FF3C`: é a única cor forte (veja o marca-texto abaixo).
- Cor por área (só num ponto de 8 px): Céu `#3D8BDB`, Pêssego `#E07A3A`, Menta `#3FA866`, Lilás `#8A6CF0`.
- Letras: títulos em Bricolage Grotesque 700 (espaçamento -0,03 a -0,04em); o resto em Instrument Sans. Ícones Lucide, traço 2, só onde ajudam (microfone, setas, +, check, lápis).
- Símbolo: escada de 3 degraus com um quadradinho no alto (aonde você quer chegar), sobre um quadrado lima. No nome "nivo", o quadradinho lima é o pingo do "i" (veja `0-identidade.png`; as cores e as telas dessa prancha são da v1). O assistente não tem personagem: é o próprio Nivo.

## Regras do estilo (oficial)
- **Nada de cartão, contorno ou sombra.** A hierarquia vem só do tamanho da letra, do peso e do espaço. Texto secundário em cinza.
- **Destaque é o marca-texto lima** atrás da palavra (uma faixa de 60% a 96% da altura da linha), no claro; no escuro, a palavra fica em lima. Ele vai só no que avança ou foi escolhido: quanto falta hoje, o nível atual, a escolha feita, a aba ativa, a ação principal, uma sequência em dia.
- **Assistente:** uma linha de texto com o símbolo lima, a sugestão da tela em cinza e o microfone à direita, sem caixa.
- **Cartão principal vira frase grande** (Bricolage 26 px): "Faltam 4 coisas, uns 50 minutos."
- **Listas:** título de 18 px e, embaixo, uma linha cinza com o ponto da área. Para marcar, um círculo cheio e suave de 44 px à direita, sem contorno. Feito = círculo de tinta com check e título riscado em cinza.
- **Blocos de uma área:** título do bloco em Bricolage 22 px com o + à direita; as linhas mostram o nome à esquerda e o estado em cinza à direita.
- **Menu:** três palavras embaixo; a ativa fica em negrito com o marca-texto.
- **Ações:** texto em negrito com seta ("Usar a versão curta →") ou com + ("+ Nova área"). Só o passo final de um fluxo tem botão cheio de tinta, em pílula de 54 px (Continuar, Começar amanhã, Ajustar o plano).
- **Escolhas:** linhas de texto; a escolhida fica em negrito, com o marca-texto e o check.
- **Conversa:** a fala da pessoa vai em negrito, alinhada à direita; a do Nivo em texto normal; sem balões.
- **Constância:** a frase "21 dias com algum passo" e uma linha de pontinhos dos últimos dias.

## Pranchas
1. `m1-comecar.png`: começa com "Aonde você quer chegar?", depois 3 perguntas curtas e a prévia do plano numerada.
2. `m2-hoje.png`: o Hoje no claro e no escuro, e a "versão curta" do dia feita pelo assistente.
3. `m3-planos.png`: um plano por dentro (o caminho e a data de chegada) e a tela "Você ficou 4 dias fora. Tudo bem.", com 3 caminhos e a data nova.
4. `m4-voce.png`: a constância, "O que o Nivo sabe de você" (a memória à vista e editável) o Plus em uma frase, com dado real do que a pessoa perde, e "Abrir o Homya" (só para quem veio do Homya).
5. `m5-areas.png`: a lista de áreas (cada linha é o resumo da área), uma área em blocos e o Hoje agrupado por área.

## Tom
Sem culpa e sem bronca: nada zera e ninguém "perde a sequência". A IA propõe e a pessoa confirma. Datas, carga e cálculos ficam com o código, não com a IA. **"Abrir o Homya"** (Gus, 24/12): uma linha na tela Você, que aparece só para quem trouxe as coisas do Homya para o Nivo; abre o homya.app por cima (sem moldura).
