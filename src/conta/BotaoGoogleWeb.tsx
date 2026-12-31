/* O botão do Google no site (homya.app/nivo): o botão oficial do Google, desenhado por ele, que abre a janela do Google a partir
   do próprio homya.app (sem passar pelo endereço do Supabase; Marcel, 31/12/2026, como o Homya). Sem o script do Google (sem
   internet, bloqueador) ou em outro endereço, mostra a pílula de sempre (reserva), que entra pelo caminho antigo. */
import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { carregarScript, entrarComTokenDoGoogle, GOOGLE_ID_WEB, googleDiretoNaWeb, novoNonce } from './googleWeb';

type GIS = {
  accounts: {
    id: {
      initialize: (o: Record<string, unknown>) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    };
  };
};

export function BotaoGoogleWeb({ escuro, reserva, aoComecar, aoTerminar }: { escuro: boolean; reserva: ReactNode; aoComecar: () => void; aoTerminar: (erro: string | null) => void }) {
  const caixa = useRef<React.ComponentRef<typeof View>>(null);
  const [pronto, setPronto] = useState<boolean | null>(googleDiretoNaWeb() ? null : false);
  const fim = useRef(aoTerminar);
  const comeco = useRef(aoComecar);
  useEffect(() => {
    fim.current = aoTerminar;
    comeco.current = aoComecar;
  });
  useEffect(() => {
    if (!googleDiretoNaWeb()) return;
    let vivo = true;
    (async () => {
      try {
        await carregarScript('https://accounts.google.com/gsi/client');
        const google = (window as unknown as { google?: GIS }).google;
        const el = caixa.current as unknown as HTMLElement | null;
        if (!vivo || !google || !el) return;
        const n = await novoNonce();
        google.accounts.id.initialize({
          client_id: GOOGLE_ID_WEB,
          nonce: n.resumo,
          ux_mode: 'popup',
          callback: async ({ credential }: { credential?: string }) => {
            if (!credential) return fim.current('O Google não confirmou a entrada.');
            comeco.current();
            fim.current(await entrarComTokenDoGoogle(credential, n.cru));
          },
        });
        const largura = Math.min(400, Math.round(el.getBoundingClientRect().width) || 320);
        google.accounts.id.renderButton(el, { type: 'standard', theme: escuro ? 'filled_black' : 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', locale: 'pt-BR', width: largura });
        if (vivo) setPronto(true);
      } catch {
        if (vivo) setPronto(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [escuro]);
  return (
    <>
      <View ref={caixa} style={{ minHeight: pronto ? 44 : 0, alignItems: 'center', display: pronto === false ? 'none' : 'flex' }} />
      {pronto !== true ? reserva : null}
    </>
  );
}
