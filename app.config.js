/* A web do Nivo mora em https://homya.app/nivo (Marcel, 31/12/2026). O caminho só entra no export da web (npm run build:web põe
   NIVO_CAMINHO=/nivo); os builds das lojas e o `expo start` seguem o app.json, sem caminho. */
/* O Google nativo (src/conta/provedores.ts): o plugin pede o esquema de volta do cliente iOS do Google Cloud (Nivo iPhone). */
const GOOGLE_ID_IOS = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '1020348104261-33smnh79t0ihbt0fifdckd3i0eg63rbf.apps.googleusercontent.com';
const google = ['@react-native-google-signin/google-signin', { iosUrlScheme: `com.googleusercontent.apps.${GOOGLE_ID_IOS.replace('.apps.googleusercontent.com', '')}` }];

module.exports = ({ config }) => {
  const caminho = process.env.NIVO_CAMINHO;
  const comGoogle = { ...config, plugins: [...(config.plugins ?? []), google] };
  return caminho ? { ...comGoogle, experiments: { ...comGoogle.experiments, baseUrl: caminho } } : comGoogle;
};
