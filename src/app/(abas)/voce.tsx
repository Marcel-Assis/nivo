/* Você: a conta, o seu resumo (dias seguidos e o que fez na semana) e as coisas raras (trazer do Homya, apagar a conversa). */
import { Text, View } from 'react-native';
import { Botao, Cartao, Secao, Tela, Titulo } from '../../components/ui';
import { useConta } from '../../dados/conta';
import { diaDe, hoje, somarDias } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { configurado } from '../../dados/supabase';

export default function Voce() {
  const { email, sair } = useConta();
  const { feitos, planos, limparConversa, conversa } = useLoja();
  const diasComFeito = new Set(Object.values(feitos).map(t => diaDe(new Date(t))));
  let seguidos = 0;
  for (let d = hoje(); diasComFeito.has(d); d = somarDias(d, -1)) seguidos++;
  const semana = new Set(Array.from({ length: 7 }, (_, i) => somarDias(hoje(), -i)));
  const naSemana = Object.values(feitos).filter(t => semana.has(diaDe(new Date(t)))).length;

  return (
    <Tela estreito>
      <Titulo>Você</Titulo>

      <View className="flex-row gap-4">
        <View className="flex-1">
          <Cartao>
            <Text className="text-base text-apagado">Dias seguidos</Text>
            <Text className="mt-1 text-3xl font-bold text-texto">{seguidos}</Text>
          </Cartao>
        </View>
        <View className="flex-1">
          <Cartao>
            <Text className="text-base text-apagado">Feitos em 7 dias</Text>
            <Text className="mt-1 text-3xl font-bold text-texto">{naSemana}</Text>
          </Cartao>
        </View>
      </View>
      <Text className="text-base text-apagado">
        {planos.filter(p => p.status === 'ativo').length} {planos.filter(p => p.status === 'ativo').length === 1 ? 'plano valendo' : 'planos valendo'}.
      </Text>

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
