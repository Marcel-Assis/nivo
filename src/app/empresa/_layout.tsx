/* A área da empresa: a porta (login, cadastro) fica em src/components/AreaEmpresa.tsx. */
import { Stack } from 'expo-router';
import { Porta } from '../../components/AreaEmpresa';
import { COR } from '../../tema/cores';

export default function LayoutEmpresa() {
  return (
    <Porta>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COR.fundo } }} />
    </Porta>
  );
}
