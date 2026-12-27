# Nivo: planos e limites aprovados (Gus, 24/12/2026)

Cole este arquivo no Claude que faz o código do Nivo. O assistente do Nivo se chama **Nivo** (Gus, 24/12): em todo texto que a pessoa lê, é "o Nivo". Plano completo: https://claude.ai/artifact/QF5Jd6FbATpjAEUAcXpW74

## Grátis
- 2 áreas da vida; hábitos, listas e anotações sem limite.
- 1 plano montado pelo Nivo.
- Refazer o plano quando a vida muda: 1 vez, para sentir.
- 10 conversas com o Nivo por mês.
- "O que o Nivo sabe de você": vê e edita.
- Revisão da semana: só o resumo.

## Plus
- R$ 19,90 por mês ou R$ 159,90 por ano. Plus vitalício: R$ 399,90 uma vez, só as 200 primeiras vagas, com os mesmos limites do mês do Plus (Marcel, 27/12/2026; substitui a oferta de fundador). Na tela, o anual vem escolhido e o vitalício fica por último.
- Áreas sem limite; 3 planos novos por mês; refazer até 10 vezes grandes por mês.
- Conversas: 100 no primeiro mês de assinatura e 50 por mês depois.
- Só conta a conversa com o Nivo. Marcar, criar e editar à mão nunca conta.
- Revisão da semana com o ajuste pronto para aceitar.
- Sem pacote com o Homya: as assinaturas não se conhecem.

## O Plus sempre mostra o que a pessoa perde, com dado real
- "Seu plano de Inglês ficou 4 dias sem passo. No Plus, o Nivo já teria refeito a semana: chegada em 12/03 em vez de 02/04."
- "Faltam 2 conversas este mês. No Plus são 50."
- "Saúde e Estudo já estão aqui. Leitura entra no Plus."

## Custo que o código precisa segurar
A IA tem que ficar em até R$ 3 por assinante por mês: cache do começo fixo do contexto e Haiku no dia a dia.

## Lançamento
Sem domínio próprio: o PWA (nivo.marcel-hrzn.workers.dev) é só para teste. Divulgação aponta para as lojas (teste aberto da Play com pré-registro, TestFlight público). A política de privacidade pode ficar no endereço de teste.

## O que o Gus cria nas lojas e no RevenueCat (vitalício)
O app e o banco já estão prontos; falta só o produto. Enquanto ele não existir, a opção aparece na tela, mas o botão não compra.
1. **App Store Connect:** compra dentro do app do tipo **Não consumível**, id `nivo_plus_vitalicio`, R$ 399,90, nome "Nivo Plus vitalício".
2. **Google Play Console:** produto de compra única (não assinatura), id `nivo_plus_vitalicio`, R$ 399,90.
3. **RevenueCat:** importe os dois produtos, ligue ao direito (entitlement) `plus` e ponha na oferta `default` como o pacote **Lifetime** (`$rc_lifetime`). O id precisa ter "vitalicio" no nome: é por ele que o banco grava o Plus sem data de fim.
4. Tire da oferta o pacote `fundador`, se já tiver criado.
5. **Vagas:** o app esconde a opção quando as 200 acabam (`privado.plus_limites.vitalicios`, contado em `meu_plano`). A loja não sabe disso: depois das 200, tire o pacote Lifetime da oferta no RevenueCat.
