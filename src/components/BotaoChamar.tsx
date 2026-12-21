/* "Mandar mensagem": a empresa verificada abre (ou reabre) a conversa com o candidato e vai para ela. */
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { chamar } from '../dados/mensagens';
import { useEmpresa } from './AreaEmpresa';
import { Botao } from './ui';

export function BotaoChamar({ candidato, vaga }: { candidato: string; vaga?: string }) {
  const { empresa } = useEmpresa();
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  if (!empresa?.verificada) return null;
  const ir = async () => {
    setOcupado(true);
    setErro('');
    const r = await chamar(empresa.id, candidato, vaga);
    setOcupado(false);
    if (r.erro) return setErro(r.erro);
    router.push(`/empresa/mensagens/${r.id}` as Href);
  };
  return (
    <View className="mt-3 self-start">
      <Botao tipo="secundario" onPress={ir} desligado={ocupado}>
        {ocupado ? 'Abrindo…' : 'Mandar mensagem'}
      </Botao>
      {erro ? <Text className="mt-1 text-sm text-perigo">{erro}</Text> : null}
    </View>
  );
}
