/* O PWA na web, no mesmo esquema do Homya: registra o /sw.js, guarda o pedido de instalação do Chrome (Android/desktop)
   e diz se o app já abriu instalado. No iPhone não existe o pedido: o aviso mostra os passos do Safari. */
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

type PedidoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let pedido: PedidoInstalar | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    pedido = e as PedidoInstalar;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    pedido = null;
    avisar();
  });
  if ('serviceWorker' in navigator) {
    const registrar = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
    if (document.readyState === 'complete') registrar();
    else window.addEventListener('load', registrar);
    /* versão nova publicada: recarrega uma vez, para ninguém ficar numa versão velha */
    navigator.serviceWorker.addEventListener('message', ev => {
      if (ev.data?.tipo === 'nova-versao' && !sessionStorage.getItem('nivo-recarregou')) {
        sessionStorage.setItem('nivo-recarregou', '1');
        location.reload();
      }
    });
  }
}

export const instalado = () =>
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true);

export const ehIphone = () => Platform.OS === 'web' && typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

export function useInstalar() {
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN(n => n + 1);
    ouvintes.add(f);
    return () => {
      ouvintes.delete(f);
    };
  }, []);
  return {
    podePedir: !!pedido,
    pedir: async () => {
      if (!pedido) return;
      await pedido.prompt();
      await pedido.userChoice.catch(() => null);
      pedido = null;
      avisar();
    },
  };
}
