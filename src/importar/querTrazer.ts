/* "Abrir o Nivo" no Homya leva tudo num toque (Marcel, 27/12/2026): o Homya abre /homya/trazer. Sem conta, a porta leva para entrar
   ou criar a conta; este aviso guarda no aparelho que a pessoa veio trazer as coisas, para voltar a /homya/trazer assim que a conta
   valer, mesmo que ela entre pelo link de confirmar o e-mail (que volta em /voce) ou noutra aba. Vale por um dia. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { useConta } from '../dados/conta';
import { publica } from '../conta/Portao';

const CHAVE = 'nivo-quer-trazer-v1';
export const CAMINHO_TRAZER = '/homya/trazer';
const DIA = 24 * 3600_000;

export const marcarQuerTrazer = () => AsyncStorage.setItem(CHAVE, String(Date.now())).catch(() => {});
export const esquecerQuerTrazer = () => AsyncStorage.removeItem(CHAVE).catch(() => {});
export async function querTrazer() {
  const t = Number(await AsyncStorage.getItem(CHAVE).catch(() => null));
  return t > 0 && Date.now() - t < DIA;
}

/* no alto do app: com a conta valendo e o aviso guardado, leva para /homya/trazer */
export function VoltarATrazer() {
  const { usuario, carregando, recuperando } = useConta();
  const p = usePathname();
  useEffect(() => {
    /* abriu /homya/trazer antes de a conta valer: guarda o aviso já (a porta leva para entrar logo em seguida) */
    if (p === CAMINHO_TRAZER && !usuario) marcarQuerTrazer();
    if (carregando || recuperando || !usuario || p === CAMINHO_TRAZER || p.startsWith('/homya/') || publica(p)) return;
    let vivo = true;
    querTrazer().then(sim => { if (sim && vivo) router.replace(CAMINHO_TRAZER); });
    return () => { vivo = false; };
  }, [usuario, carregando, recuperando, p]);
  return null;
}
