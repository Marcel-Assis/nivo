# Build e envio às lojas pelo GitHub (TestFlight e Google Play)

> Feito em 28/12/2026 (frente 09). Tudo roda no GitHub e nos servidores da Expo: ninguém precisa de Mac, Xcode nem eas-cli no computador.
> Workflow: `.github/workflows/lojas.yml` (Actions › **Build das lojas** › Run workflow). Os testes rodam antes de cada build (`npm test` e `npm run tipos`),
> e o workflow **Testes** (`.github/workflows/testes.yml`) roda os mesmos e a montagem nativa (`expo prebuild`) em cada PR.
> As contas de desenvolvedor são as do Homya (Marcel, 28/12). Nada de segredo neste arquivo: os valores vão só no GitHub e no expo.dev.

## O que o app pede nas lojas (conferido com `expo prebuild`)
- iPhone: dois identificadores, `app.nivo` (o app) e `app.nivo.ExpoWidgetsTarget` (o widget do Hoje), os dois no App Group `group.app.nivo`;
  o app usa Sign in with Apple e avisos (push). A Expo registra tudo isso sozinha no primeiro build, com a chave do App Store Connect (passo 3).
- Android: pacote `app.nivo`.
- `ios.config.usesNonExemptEncryption: false` no `app.json`: o app só usa HTTPS, então o TestFlight não pergunta de criptografia a cada build.
- A versão da loja sai de `public/versao.json` (a mesma do "Atualize o Nivo"); o número do build a Expo sobe sozinha (`appVersionSource: remote`).

## Uma vez só

### 1. Expo
1. Entrar no [expo.dev](https://expo.dev) com a conta que vai ser dona do Nivo (a mesma do Homya deixa reaproveitar as chaves da Apple e do Google).
2. Account settings › **Access tokens** › Create token (nome: `github-nivo`). Copiar.
3. No GitHub do Nivo: Settings › Secrets and variables › Actions › **New repository secret**: `EXPO_TOKEN` = o token.
4. Na aba **Variables** do mesmo lugar: `SUPABASE_URL` e `SUPABASE_KEY` (o endereço e a chave **pública** do Supabase `nivo`, os mesmos do `.env`).
5. No primeiro build o workflow cria o projeto "nivo" no expo.dev e escreve o `projectId` no resumo da execução: mande esse número numa mensagem para o Claude fixar no `app.json`.

### 2. Android primeiro, sem loja: APK de teste
Com os passos 1.1 a 1.4 já dá: Run workflow com **perfil = teste**. Sai um APK com link para instalar direto no Android (expo.dev › Nivo › Builds).
Serve para testar o widget, os avisos com o app fechado e o compartilhar nativo antes de o Play estar pronto.

### 3. Apple (App Store Connect)
1. [App Store Connect](https://appstoreconnect.apple.com) › Users and Access › **Integrations** › App Store Connect API › **Team Keys** › +.
   Nome `expo-nivo`, acesso **Admin** (precisa ser chave de equipe com Admin para criar certificados e perfis). Baixar o `.p8` (só dá para baixar uma vez).
   Se o Homya já tem uma chave assim guardada no expo.dev, pode usar a mesma.
2. No GitHub: segredo `ASC_API_KEY_P8` = o texto inteiro do `.p8` (abrir no editor de texto e colar, com as linhas BEGIN e END).
   Variáveis: `ASC_KEY_ID` (Key ID da chave), `ASC_ISSUER_ID` (Issuer ID, no alto da página das chaves),
   `APPLE_TEAM_ID` (developer.apple.com › Membership details › Team ID) e `APPLE_TEAM_TYPE` (`INDIVIDUAL` se a conta é de pessoa física, `COMPANY_OR_ORGANIZATION` se é de empresa).
3. No expo.dev: Nivo › Credentials › iOS › `app.nivo` › **App Store Connect API Key** › subir o mesmo `.p8` e marcar para usar no envio (EAS Submit).
   É essa que o envio ao TestFlight usa, porque o envio roda nos servidores da Expo.
4. Run workflow com **plataforma = ios** e **enviar desligado**. Esse primeiro build registra `app.nivo`, o widget e o App Group na conta Apple.
5. App Store Connect › Apps › **+ New App**: iOS, nome `Nivo: coach de objetivos` (de `textos.md`), idioma Português (Brasil), Bundle ID `app.nivo`, SKU `nivo`.
6. App Information › copiar o **Apple ID** (número de 10 dígitos) para a variável `ASC_APP_ID` no GitHub.
7. Run workflow com **plataforma = ios** e **só enviar ligado**: o build do passo 4 vai ao TestFlight (de 10 a 15 minutos para aparecer).
8. TestFlight › Internal Testing › + grupo "Equipe", com o Gus e o Marcel. Os próximos builds entram sozinhos nesse grupo.

### 4. Google Play
1. [Play Console](https://play.google.com/console) (a conta pessoal do Homya) › **Create app**: nome `Nivo: coach de objetivos`, Português (Brasil), App, Gratuito (o Plus é compra dentro do app), aceitar as declarações.
2. Conta de serviço para o envio: pode ser a mesma que o Homya já usa (Google Cloud › IAM › Service accounts).
   Play Console › **Users and permissions** › Invite new users › o e-mail da conta de serviço › App permissions › o Nivo, com "Release apps to testing tracks" e "Manage testing tracks and edit tester lists".
3. Baixar a chave JSON da conta de serviço (Keys › Add key › JSON; ou usar a mesma do Homya) e subir no expo.dev: Nivo › Credentials › Android › `app.nivo` › **Service account key**. A chave nunca entra no repositório.
4. Run workflow com **plataforma = android**, **enviar ligado**, **trilha = internal** e **play_rascunho ligado**.
   Na primeira vez o Google só aceita rascunho, porque o app nunca foi lançado (sem isso o erro é "Only releases with status draft may be created on draft app").
5. Play Console › Testing › **Internal testing** › a versão em rascunho › Review release › **Start rollout**. Em Testers, criar a lista com os e-mails e copiar o link de convite.
6. Dali para frente, sempre com **play_rascunho desligado**: cada build entra sozinho na trilha.
7. Para chegar à produção (conta pessoal): o **teste fechado** com pelo menos 12 testadores por 14 dias seguidos. Criar a trilha Closed testing (a primeira se chama `alpha` por dentro) e rodar com **trilha = alpha**.

## Cada build novo
Actions › **Build das lojas** › Run workflow, plataforma `all`, perfil `loja`, enviar ligado, trilha `internal` (ou `alpha` no teste fechado).
Os testes rodam antes; se falharem, nenhum build é pedido. Acompanhe em expo.dev › Nivo › Builds e Submissions (uns 20 minutos).
Se o build passou e só o envio falhou: Run workflow com **só enviar** ligado.

## Depois (fora deste passo a passo)
- Entrar com Google e Apple no Supabase (thread do SSO), RevenueCat e os produtos do Plus (`docs/referencias/planos-e-limites.md`), conta de teste para a revisão (`notas-revisao.md`), textos e imagens (`LEIA-ME.md`).
- `EXPO_PUBLIC_REVENUECAT_IOS` e `EXPO_PUBLIC_REVENUECAT_ANDROID` entram como variáveis do ambiente production no expo.dev quando o RevenueCat existir.
