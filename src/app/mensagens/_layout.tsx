/* Mensagens do candidato: precisa de conta (com o login desligado, mostra o "em breve"). */
import { Stack } from 'expo-router';
import { Text } from 'react-native';
import { Botao, Tela, Titulo } from '../../components/ui';
import { useConta } from '../../dados/conta';
import { configurado } from '../../dados/supabase';
import { COR } from '../../tema/cores';

export default function LayoutMensagens() {
  const { usuario, carregando } = useConta();
  if (!configurado)
    return (
      <Tela estreito>
        <Titulo sub="Empresas vão poder chamar você por aqui, sem ver o seu e-mail nem o seu telefone.">Mensagens</Titulo>
        <Text className="text-base text-apagado">Em breve.</Text>
      </Tela>
    );
  if (carregando)
    return (
      <Tela estreito>
        <Text className="text-base text-apagado">Carregando…</Text>
      </Tela>
    );
  if (!usuario)
    return (
      <Tela estreito>
        <Titulo sub="Entre na sua conta para ver as mensagens das empresas.">Mensagens</Titulo>
        <Botao href="/entrar">Entrar</Botao>
      </Tela>
    );
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COR.fundo } }} />;
}
