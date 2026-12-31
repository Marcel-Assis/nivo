/* Onde a web do Nivo mora: https://homya.app/nivo (Marcel, 31/12/2026), pelo Worker do Homya. CAMINHO vem do export (app.config.js) e é
   vazio no celular e no `expo start`. No endereço antigo (nivo.marcel-hrzn.workers.dev) o app continua funcionando, para quem já usava
   não perder o que está guardado naquele navegador: lá as voltas de login seguem sem o /nivo, que são as cadastradas no Supabase,
   e o public/index.html põe o /nivo no endereço ao abrir. */
export const CAMINHO = process.env.EXPO_BASE_URL ?? '';

/** O começo dos endereços de volta de login neste site (só na web). */
export const raizDaWeb = (l: { origin: string; hostname: string } = window.location, caminho = CAMINHO) =>
  l.hostname.endsWith('.workers.dev') ? l.origin : l.origin + caminho;

/** No homya.app, o navegador guarda as coisas do Homya junto: apagar tudo daqui apaga só o que é do Nivo. */
const OUTRAS = ['widgets-hoje', 'homya-tirados'];
export const chaveDoNivo = (k: string, sessao: string) => k.startsWith('nivo-') || OUTRAS.includes(k) || k.startsWith(sessao);
