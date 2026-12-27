/* As telas do Dinheiro completo ficam fora da 1.0 (src/blocos/dinheiro/ligado.ts): um endereço antigo volta para o Hoje. */
import { Redirect, Stack } from 'expo-router';
import { DINHEIRO_COMPLETO } from '../../blocos/dinheiro/ligado';

export default function DinheiroLayout() {
  if (!DINHEIRO_COMPLETO) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'var(--cor-fundo)' } }} />;
}
