/* A web do Nivo mora em https://homya.app/nivo (Marcel, 31/12/2026). O caminho só entra no export da web (npm run build:web põe
   NIVO_CAMINHO=/nivo); os builds das lojas e o `expo start` seguem o app.json, sem caminho. */
module.exports = ({ config }) => {
  const caminho = process.env.NIVO_CAMINHO;
  return caminho ? { ...config, experiments: { ...config.experiments, baseUrl: caminho } } : config;
};
