# Notas para a revisão (App Store e Google Play)

> Para colar em App Store Connect › Informações para revisão do app › Notas, e no Play Console › Acesso ao app. Em inglês, porque os revisores
> leem inglês; a tradução fica embaixo. **O login e a senha da conta de demonstração não entram aqui** (o repositório é público): vão só nos consoles.

## Conta de demonstração (preencher só nos consoles)

- Uma conta criada pelo Marcel ou pelo Gus, com a IA liberada (`privado.ia_liberada`) e um plano pronto, para o revisor ver o Hoje cheio.
- No Play: em "Acesso ao app", "Todas ou algumas funcionalidades são restritas", com o e-mail, a senha e a frase "No 2FA. AI enabled on this account."

## Notes for App Review (colar)

```
Nivo is a personal goal coach. The user describes a goal (for example "pass an exam in February"), the AI proposes a small plan with stages, habits and dated tasks, and the user accepts, edits or builds a plan by hand. The app is in Brazilian Portuguese.

DEMO ACCOUNT
The sign-in details are in the fields above. The AI is enabled on this account and it already has a plan, so the Today tab is populated.

WHY AN ACCOUNT IS REQUIRED (Guideline 5.1.1)
The core features are account-based and cannot work without one:
- Plans, habits and progress sync between the user's phone, tablet and computer (the same account also works on the web version).
- The AI coach runs on our server function, which needs the account to enforce the monthly AI limits of the free tier and of the Plus subscription, and to keep the user's editable AI memory.
- Plus purchases (subscription or lifetime) are tied to the account, so they can be restored on any device.
Sign in with Apple is offered with the same size and position as the other sign-in option (Guideline 4.8). Users can delete their account inside the app: You > Account > Delete account (Guideline 5.1.1(v)), and download their data from the same screen.

AI AND PRIVACY (Guideline 5.1.2(i))
Before the first AI message the app shows a screen explaining that messages are sent to Anthropic to generate the answer, what is sent, and that the AI can make mistakes. Nothing is created until the user taps "Começar este plano" (Start this plan). Every AI answer has "Algo errado nesta resposta?" (Something wrong with this answer?) to report it.

HEALTH DATA (Guideline 5.1.3)
Optional diet, weight, cycle and medication reminders stay behind a separate health consent screen. The app does not use HealthKit, does not diagnose and does not recommend medication. Turning the consent off deletes that data (You > Account > Health data > Turn off).

SUBSCRIPTIONS (Guideline 3.1.2)
Nivo Plus: monthly (R$ 19,90), yearly (R$ 159,90) and a one-time lifetime purchase (R$ 399,90, limited to the first 200 buyers, with the same monthly AI limits as Plus). The purchase screen shows the price, the period, auto-renewal, Restore Purchases and links to the Terms of Use (https://homya.app/nivo/termos) and the Privacy Policy (https://homya.app/nivo/privacidade). The free tier keeps working: habits, lists, notes and hand-made plans have no limit.

Notifications are local reminders only. There are no ads and no tracking.
```

## Tradução (para conferir)

O Nivo é um coach pessoal de objetivos. A pessoa conta o objetivo, a IA propõe um plano pequeno com etapas, hábitos e tarefas com data, e a pessoa aceita, muda ou monta o plano à mão.

**Por que pede conta (5.1.1):** os planos, os hábitos e o progresso sincronizam entre celular, tablet e computador (a mesma conta abre a versão web);
a IA roda numa função do servidor, que precisa da conta para os limites do mês (grátis e Plus) e para a memória da IA, que a pessoa edita;
a compra do Plus fica na conta e se restaura em qualquer aparelho. Entrar com a Apple aparece do mesmo tamanho e no mesmo lugar que a outra opção (4.8).
Excluir a conta e baixar os dados: Você › Conta.

**IA (5.1.2(i)):** antes da primeira mensagem, a tela "Antes de conversar" diz que vai para a Anthropic, o que vai junto e que a IA pode errar. Nada é criado sem "Começar este plano". Toda resposta tem "Algo errado nesta resposta?".

**Saúde (5.1.3):** dieta, peso, ciclo e remédios ficam atrás do aceite de saúde; sem HealthKit, sem diagnóstico; desligar apaga.

**Assinaturas (3.1.2):** mensal R$ 19,90, anual R$ 159,90 e vitalício R$ 399,90 (só as 200 primeiras vagas, com os limites do mês do Plus). A tela mostra preço, período, renovação, Restaurar compras e os links dos termos e da privacidade.

## Antes de enviar, conferir

- [ ] Entrar com a Apple ligado no Supabase (sem ele, tirar a frase do 4.8 das notas; a Apple só exige o botão quando há outro login social).
- [ ] Produtos no RevenueCat e nas lojas com os mesmos preços, e o vitalício como compra não consumível.
- [ ] Conta de demonstração com a IA liberada e um plano pronto.
- [ ] A frase dos lembretes só se eles funcionarem com o app fechado no build.
