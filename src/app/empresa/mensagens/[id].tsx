import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEmpresa } from '../../../components/AreaEmpresa';
import { ConversaAberta } from '../../../components/Conversas';

export default function ConversaEmpresa() {
  const { empresa } = useEmpresa();
  if (!empresa) return <Redirect href="/empresa" />;
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ConversaAberta id={String(id)} lado={{ empresa: empresa.id }} voltar="/empresa/mensagens" />;
}
