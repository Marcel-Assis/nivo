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
Leva uns 30 minutos. Faça na ordem: A (Supabase), B (Google), C (Apple), D (conferir). Pode parar entre B e C:
o botão do Google aparece sozinho assim que ele estiver ligado, mesmo sem a Apple.

**Valores que se repetem (copie daqui):**

| O quê | Valor |
|---|---|
| Endereço de volta do Supabase (callback) | `https://nlmmfactdktyawjhvlqg.supabase.co/auth/v1/callback` |
| Domínio do Supabase | `nlmmfactdktyawjhvlqg.supabase.co` |
| Endereço do Nivo | `https://nivo.marcel-hrzn.workers.dev` |
| App ID (Bundle ID) do Nivo | `app.nivo` |
| Services ID novo (Apple, para a web e o Android) | `app.nivo.web` |

### A. Supabase: endereços de volta (2 min)
1. Abra https://supabase.com/dashboard e entre no projeto **nivo**.
2. Menu da esquerda: **Authentication** › **URL Configuration**.
3. Em **Site URL**, confira que está `https://nivo.marcel-hrzn.workers.dev`.
4. Em **Redirect URLs**, confira que existem estas linhas (se faltar, **Add URL**, cole e salve):
   - `https://homya.app/nivo/**` (o endereço da web desde 31/12/2026)
   - `https://nivo.marcel-hrzn.workers.dev/**`
   - `nivo://**`
5. Deixe a aba aberta: você volta aqui em B e C.

### B. Google (10 min)
**B1. Projeto novo.** O Google mostra o nome e o logo do projeto na tela "Escolha uma conta"; o do Homya mostraria "Homya". Por isso, um projeto só do Nivo.
1. Abra https://console.cloud.google.com com a conta Google do Homya.
2. No alto, ao lado do logo "Google Cloud", clique no seletor de projeto › **Novo projeto**.
3. Nome do projeto: `Nivo`. Organização: deixe como está. **Criar**. Espere o aviso e selecione o projeto **Nivo** no seletor.

**B2. Tela de permissão** (o Google chama de "Google Auth Platform").
1. Na busca do alto, digite `Google Auth Platform` e abra. Clique em **Começar** (Get started).
2. **Informações do app:** nome `Nivo`; e-mail de suporte: o seu. **Próxima**.
3. **Público** (Audience): **Externo**. **Próxima**.
4. **Dados de contato:** o seu e-mail. **Próxima**, marque que concorda com a política e **Criar**.
5. Menu da esquerda: **Branding** (Marca). Envie o logo (`logo-google-120.png`, anexado na conversa; é o `assets/icone.png` em 120×120) e preencha:
   - Página inicial: `https://homya.app/nivo/sobre` (a página do Nivo no site do Homya, homya-app PR 549)
   - Política de privacidade: `https://homya.app/nivo/privacidade`
   - Termos de serviço: `https://homya.app/nivo/termos`
   - Domínios autorizados: **Adicionar domínio** › `homya.app`, de novo › `marcel-hrzn.workers.dev`, de novo › `nlmmfactdktyawjhvlqg.supabase.co` (o `supabase.co` sozinho o Google recusa, porque é domínio de muita gente). **Salvar**.
6. **Provar que o homya.app é seu** (o Google só mostra o nome e o logo com o domínio verificado): abra https://search.google.com/search-console
   com a mesma conta. Se o `homya.app` já aparece na lista, pule. Se não: **Adicionar propriedade** › **Domínio** › `homya.app` › **Continuar**;
   o Google mostra um registro TXT (começa com `google-site-verification=`). Copie e mande para o Claude, que põe no DNS do homya.app pelo Cloudflare
   (ou ponha você: Cloudflare › homya.app › DNS › Add record › Type TXT, Name `@`, Content = o texto). Volte e toque em **Verificar**.
   Depois, em Branding, **Ver problemas** › **Corrigi os problemas** › **Continuar**. A análise leva até 24 h; o login já funciona antes disso.
7. Menu da esquerda: **Público** (Audience) › **Publicar app** › **Confirmar**. Sem isso, só as contas de teste conseguem entrar.
   Os escopos que o Nivo pede (nome e e-mail) não precisam de verificação do Google.

**B3. Cliente OAuth.**
1. Menu da esquerda: **Clientes** (Clients) › **Criar cliente**.
2. Tipo de aplicativo: **Aplicativo da Web**. Nome: `Nivo`.
3. **Origens JavaScript autorizadas** › **Adicionar URI** › `https://nivo.marcel-hrzn.workers.dev`
4. **URIs de redirecionamento autorizados** › **Adicionar URI** › `https://nlmmfactdktyawjhvlqg.supabase.co/auth/v1/callback`
5. **Criar**. Abre uma janela com o **ID do cliente** (termina em `.apps.googleusercontent.com`) e a **Chave secreta do cliente**.
   Copie os dois agora (a chave secreta não aparece de novo; se perder, crie outra no mesmo cliente). Não cole a chave em conversa nem no repositório.

**B4. Ligar no Supabase.**
1. Na aba do Supabase: **Authentication** › **Sign In / Providers** › **Google**.
2. Ligue **Enable Sign in with Google**.
3. **Client IDs:** cole o ID do cliente. **Client Secret (for OAuth):** cole a chave secreta.
4. Deixe "Skip nonce checks" desligado. **Save**.
5. Teste já: abra `https://nivo.marcel-hrzn.workers.dev/entrar` numa janela anônima. O botão "Continuar com o Google" aparece.

### B2. Google sem o endereço do Supabase (feito em 31/12/2026)
O Google nativo no Android e o botão do Google na web conferem o token direto no Supabase (`signInWithIdToken`), sem a página do Supabase no meio.
No Google Cloud (projeto nivo-519111), em **Clientes**:
- **Nivo** (web): `https://homya.app` em **Origens JavaScript autorizadas**.
- **Nivo iPhone** (iOS, pacote `app.nivo`, equipe 7TM5LPN2KV): o ID está em `src/conta/googleIds.ts` e no `app.config.js`.
- **Nivo Android (Play)** e **Nivo Android (EAS)** (Android, pacote `app.nivo`): o SHA-1 da **Assinatura de apps** da Play e o da chave de upload
  (Play Console › Nivo › Proteger › Assinatura de apps). Chave nova = cliente Android novo; sem ele, o app volta ao navegador (DEVELOPER_ERROR).
No Supabase, Google › **Client IDs**: o ID da web e o do iPhone, separados por vírgula, e **Skip nonce checks** ligado (Marcel, 31/12/2026):
o SDK do iOS põe um nonce que a biblioteca grátis não mostra. Com ele desligado, troque `GOOGLE_NATIVO_IOS` para `false`.

Apple na web (0.8.13): a janelinha da Apple aberta pelo homya.app (`entrarComAppleNaWeb`). Feito em 31/12/2026: no Services ID **app.nivo.web**
(Certificates, IDs & Profiles › Identifiers › Services IDs › Sign In with Apple › Configure), de `homya.app` em **Domains** e de `https://homya.app` em **Return URLs**.
Apple no Android continua pelo navegador: a Apple não tem login nativo no Android, e o caminho dela pela web precisa de um endereço que receba a resposta.

### C. Apple (15 min)
Tudo em https://developer.apple.com/account com a conta de desenvolvedor do Homya, em **Certificates, Identifiers & Profiles**.

**C1. Anotar o Team ID.** No alto à direita da página da conta aparece o nome do time e um código de 10 letras e números: é o **Team ID**. Anote.

**C2. App ID do Nivo.**
1. **Identifiers** › procure `app.nivo` na lista.
2. Se não existir: botão **+** › **App IDs** › **Continue** › **App** › **Continue**. Description: `Nivo`. Bundle ID: **Explicit** › `app.nivo`.
3. Na lista de Capabilities, marque **Sign in with Apple** (deixe "Enable as a primary App ID"). **Continue** › **Register** (ou **Save**, se já existia).

**C3. Services ID (para a web e o Android).**
1. **Identifiers** › **+** › **Services IDs** › **Continue**.
2. Description: `Nivo` (é o nome que a Apple mostra ao entrar). Identifier: `app.nivo.web`. **Continue** › **Register**.
3. Abra o `app.nivo.web` na lista › marque **Sign in with Apple** › **Configure**.
4. Primary App ID: `app.nivo`.
5. **Domains and Subdomains:** `nlmmfactdktyawjhvlqg.supabase.co`
6. **Return URLs:** `https://nlmmfactdktyawjhvlqg.supabase.co/auth/v1/callback`
7. **Next** › **Done** › **Continue** › **Save**.

**C4. Chave (.p8).**
1. **Keys** › **+**. Key Name: `Nivo Sign in with Apple`.
2. Marque **Sign in with Apple** › **Configure** › Primary App ID `app.nivo` › **Save** › **Continue** › **Register**.
3. **Download**: baixa um arquivo `AuthKey_XXXXXXXXXX.p8`. **Só dá para baixar uma vez**: guarde num lugar seguro (fora do repositório).
4. Anote o **Key ID** (os 10 caracteres depois de `AuthKey_`, também mostrados na página).

**C5. Gerar a chave secreta.** O Supabase pede um texto gerado a partir do `.p8` (um JWT), não o arquivo.
1. Abra https://supabase.com/docs/guides/auth/social-sign-in/auth-apple e procure o gerador de chave secreta da Apple na página
   (ele roda no navegador; o `.p8` não sai do seu computador).
2. Preencha: Team ID (C1), Key ID (C4), Services ID `app.nivo.web`, e escolha o arquivo `.p8`.
3. Gere e copie o texto longo (começa com `eyJ`).
4. **Ele vence em 6 meses.** Ponha um lembrete na agenda para 5 meses a partir de hoje: gerar outro igual (com o mesmo `.p8`) e colar no Supabase. Se vencer, o botão da Apple para de funcionar na web e no Android (no iPhone continua).

**C6. Ligar no Supabase.**
1. **Authentication** › **Sign In / Providers** › **Apple**. Ligue **Enable Sign in with Apple**.
2. **Client IDs:** `app.nivo.web,app.nivo` (os dois, separados por vírgula, sem espaço).
3. **Secret Key (for OAuth):** cole o texto de C5. **Save**.

### D. Conferir (3 min)
1. Janela anônima em `https://nivo.marcel-hrzn.workers.dev/entrar`: aparecem "Continuar com a Apple" e "Continuar com o Google", e embaixo "Entrar com e-mail e senha".
2. Toque em "Continuar com o Google" e escolha **o mesmo e-mail da sua conta do Nivo**. Você deve cair no Hoje com os seus planos (é a mesma conta).
3. Saia (Você › Sair) e entre pela Apple. Se aparecer "Compartilhar ou ocultar meu e-mail", escolha **Compartilhar**: assim também cai na mesma conta e o Trazer do Homya continua funcionando.
4. Avise na conversa: o Claude confere no banco que as identidades entraram na sua conta.

### Se algo der errado
- **"redirect_uri_mismatch" (Google):** o endereço de B3.4 não está igual ao callback. Copie de novo da tabela, sem barra no fim.
- **"invalid_client" (Apple):** o Services ID, o domínio ou a Return URL de C3 não batem, ou a chave de C5 foi gerada com o Services ID errado.
- **"Acesso bloqueado: o app não foi verificado" ou só contas de teste entram:** falta **Publicar app** (B2.7).
- **O botão não aparece:** o provedor não foi salvo ligado no Supabase, ou a página foi aberta antes; recarregue.

Depois disso, a linha de e-mail e senha só serve para a conta de teste das lojas. Não desligar o provedor de e-mail no Supabase:
ele leva junto o entrar com senha dessa conta.
