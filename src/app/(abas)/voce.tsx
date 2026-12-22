/* Você: a conta e as coisas raras (trazer do Homya, apagar a conversa). O progresso mora em Evolução. */
import { Text, View } from 'react-native';
import { Botao, CampoIA, Cartao, Secao, Tela, Titulo } from '../../components/ui';
import { useConta } from '../../dados/conta';
import { useLoja } from '../../dados/loja';
import { configurado } from '../../dados/supabase';

export default function Voce() {
  const { email, sair } = useConta();
  const { limparConversa, conversa } = useLoja();

  return (
    <Tela estreito>
      <Titulo>Você</Titulo>
      <CampoIA />

      <Secao>Conta</Secao>
      <Cartao>
        {email ? (
          <>
            <Text className="text-base text-apagado">Entrou como</Text>
            <Text className="mb-4 text-base font-semibold text-texto" numberOfLines={1}>
              {email}
            </Text>
            <View className="self-start">
              <Botao tipo="secundario" onPress={sair}>
                Sair deste aparelho
              </Botao>
            </View>
          </>
        ) : (
          <>
            <Text className="mb-4 text-base text-apagado">
              {configurado
                ? 'Crie a conta para guardar os planos em qualquer aparelho e conversar com a IA de verdade.'
                : 'Por enquanto tudo fica neste aparelho. A conta chega com o domínio do Nivo.'}
            </Text>
            {configurado ? (
              <View className="self-start">
                <Botao href="/entrar">Entrar ou criar conta</Botao>
              </View>
            ) : null}
          </>
        )}
      </Cartao>

      <Secao>Já usa o Homya?</Secao>
      <Cartao>
        <Text className="text-base text-apagado">Em breve: traga seus hábitos, planos e tarefas só seus do Homya com um toque.</Text>
      </Cartao>

      {conversa.length ? (
        <>
          <Secao>Conversa</Secao>
          <View className="self-start">
            <Botao tipo="secundario" onPress={limparConversa}>
              Começar uma conversa nova
            </Botao>
          </View>
          <Text className="mt-2 text-sm text-apagado">Os planos que você começou continuam; só as mensagens e as propostas não aceitas saem.</Text>
        </>
      ) : null}
    </Tela>
  );
}
