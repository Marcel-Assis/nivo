# Entrar só com o Google e a Apple

Decisão do Marcel (28/12/2026): "vamos deixar somente o SSO". O e-mail do Supabase manda cerca de 2 e-mails por hora para o projeto
todo, então criar conta e "esqueci a senha" por e-mail travariam. O Google e a Apple não mandam e-mail nenhum.

## Como a tela funciona (`src/app/entrar.tsx`)
- O app pergunta ao Supabase quais provedores estão ligados (`/auth/v1/settings`, `src/conta/provedores.ts`).
- **Google ou Apple ligados:** "Continuar com a Apple" e "Continuar com o Google" entram e criam a conta. Embaixo, a linha
  "Entrar com e-mail e senha" abre só o entrar, para as contas que já existem (a do Marcel e a conta de teste da revisão das lojas).
  Não há criar conta nem esqueci a senha por e-mail; quem esqueceu a senha entra pelo Google ou pela Apple com o mesmo e-mail.
- **Nenhum ligado (ou sem internet ao abrir):** volta o formulário antigo inteiro (criar conta, entrar, esqueci a senha),
  para ninguém ficar sem entrar enquanto os provedores não estão prontos.
- **Conta que já existe:** com o mesmo e-mail confirmado, o Supabase junta o Google ou a Apple à conta de e-mail (as identidades
  ficam na mesma pessoa, com os dados). Quem escolhe "Ocultar meu e-mail" na Apple ganha um endereço `privaterelay.appleid.com` e
  uma conta nova; o Trazer do Homya, que exige o mesmo e-mail, avisa para entrar pelo Google (`outro_email` em `src/importar/entrar.ts`).

## O que o Marcel ou o Gus ligam (uma vez)
Endereço de volta do Supabase, igual para o Google e a Apple: `https://nlmmfactdktyawjhvlqg.supabase.co/auth/v1/callback`

1. **Supabase › Authentication › URL Configuration › Redirect URLs:** conferir que estão `https://nivo.marcel-hrzn.workers.dev/**` e `nivo://**`.
2. **Google** (Google Cloud Console, num **projeto novo "Nivo"**: a tela de consentimento, com nome e logo, é uma por projeto, e mudar a do Homya mudaria o que o Homya mostra):
   - APIs e serviços › Tela de consentimento OAuth: nome "Nivo", e-mail de suporte, escopos `email`, `profile`, `openid`; publicar (sair de "Teste").
   - Credenciais › Criar ID do cliente OAuth › Aplicativo da Web, nome "Nivo".
     Origens JavaScript: `https://nivo.marcel-hrzn.workers.dev`. URIs de redirecionamento: o endereço de volta do Supabase, acima.
   - Supabase › Authentication › Sign In / Providers › Google: ligar, colar o ID do cliente e a chave secreta, salvar.
3. **Apple** (developer.apple.com › Certificates, Identifiers & Profiles, a conta do Homya):
   - Identifiers › App ID `app.nivo`: marcar "Sign in with Apple".
   - Identifiers › novo Services ID `app.nivo.web` ("Nivo"): ligar "Sign in with Apple" › Configure: App ID principal `app.nivo`,
     domínio `nlmmfactdktyawjhvlqg.supabase.co`, Return URL = o endereço de volta do Supabase.
   - Keys › nova chave com "Sign in with Apple" (App ID `app.nivo`): baixar o `.p8` (só baixa uma vez) e anotar o Key ID e o Team ID.
   - Gerar a chave secreta (um JWT) com o `.p8`, o Key ID, o Team ID e o Services ID: a página "Login with Apple" da documentação do
     Supabase tem o gerador. **Ela vence a cada 6 meses**: pôr um lembrete para gerar outra.
   - Supabase › Providers › Apple: ligar; Client IDs `app.nivo.web,app.nivo` (o Services ID para a web e o Android, o App ID para o
     pedido nativo do iPhone); colar a chave secreta; salvar.
4. Abrir https://nivo.marcel-hrzn.workers.dev/entrar: os dois botões aparecem sozinhos. Entrar pelo Google com o e-mail da conta que já
   existe e conferir que os planos estão lá.

Depois disso, a linha de e-mail e senha só serve para a conta de teste das lojas. Não desligar o provedor de e-mail no Supabase:
ele leva junto o entrar com senha dessa conta.
