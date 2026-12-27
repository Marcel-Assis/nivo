/* O pedido do aceite de dados de saúde como tela (frente 09): aberto por Você › Conta ou por comAceiteSaude(). Aceitou, volta. */
import { router } from 'expo-router';
import { useEffect } from 'react';
import { PedidoAceiteSaude, useAceiteSaude } from '../../conta/aceiteSaude';

export default function AceiteSaude() {
  const v = useAceiteSaude();
  useEffect(() => {
    if (v) (router.canGoBack() ? router.back() : router.replace('/conta'));
  }, [v]);
  return <PedidoAceiteSaude voltar="/conta" />;
}
