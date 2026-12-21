import { useLocalSearchParams } from 'expo-router';
import { ConversaAberta } from '../../components/Conversas';

export default function Conversa() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ConversaAberta id={String(id)} lado="candidato" voltar="/mensagens" />;
}
