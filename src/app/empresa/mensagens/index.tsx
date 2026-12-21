import { Redirect } from 'expo-router';
import { useEmpresa } from '../../../components/AreaEmpresa';
import { ListaConversas } from '../../../components/Conversas';

export default function MensagensEmpresa() {
  const { empresa } = useEmpresa();
  if (!empresa) return <Redirect href="/empresa" />;
  return <ListaConversas lado={{ empresa: empresa.id }} base="/empresa/mensagens" voltar="/empresa" />;
}
