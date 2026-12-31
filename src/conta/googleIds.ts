/* IDs do Google Cloud (projeto nivo-519111). São públicos: aparecem na página de login de qualquer site e dentro do app.
   - web: o cliente "Nivo" (o do Supabase); no celular, é o "webClientId", e o token que o Google devolve é para ele.
   - iOS: o cliente "Nivo iPhone" (pacote app.nivo); o app.config.js tira dele o esquema de volta (iosUrlScheme).
   - Android: os clientes "Nivo Android (Play)" e "Nivo Android (EAS)" (pacote app.nivo, SHA-1 da assinatura da Play e da chave de
     upload do EAS) não entram no código: o Google reconhece o app pela assinatura. Chave nova = um cliente Android novo no Cloud. */
export const GOOGLE_ID_WEB =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '1020348104261-qghnrqfh3sbkvvnjjel2qcqhu805ttnc.apps.googleusercontent.com';
export const GOOGLE_ID_IOS =
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '1020348104261-33smnh79t0ihbt0fifdckd3i0eg63rbf.apps.googleusercontent.com';
