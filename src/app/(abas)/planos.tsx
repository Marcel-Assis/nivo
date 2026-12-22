/* Planos: os que estão valendo, os pausados e os terminados. Um plano novo nasce na Conversa. */
import { Text, View } from 'react-native';
import { CartaoPlano } from '../../components/CartaoPlano';
import { Botao, CampoIA, Cartao, Secao, Tela, Titulo } from '../../components/ui';
import { useLoja, visivel } from '../../dados/loja';

export default function Planos() {
  const planos = useLoja().planos.filter(visivel);
  const grupos: [string, typeof planos][] = [
    ['Valendo agora', planos.filter(p => p.status === 'ativo')],
    ['Pausados', planos.filter(p => p.status === 'pausado')],
    ['Terminados', planos.filter(p => p.status === 'concluido')],
  ];
  const nenhum = grupos.every(([, l]) => l.length === 0);
  return (
    <Tela estreito>
      <Titulo>Planos</Titulo>
      <CampoIA texto="Novo plano: conte o que quer mudar" />
      {nenhum ? (
        <Cartao>
          <Text className="text-xl font-bold text-texto">Seu primeiro plano começa numa frase</Text>
          <Text className="mb-5 mt-1 text-base text-apagado">Diga o que quer, como "quero voltar a correr", e o Nivo monta o plano para você aceitar ou mudar.</Text>
          <Botao href="/conversa">Pedir um plano</Botao>
        </Cartao>
      ) : (
        <>
          {grupos.map(([nome, lista]) =>
            lista.length ? (
              <View key={nome}>
                <Secao>{nome}</Secao>
                <View className="gap-4">
                  {lista.map(p => (
                    <CartaoPlano key={p.id} plano={p} />
                  ))}
                </View>
              </View>
            ) : null,
          )}
          <View className="mt-8 self-start">
            <Botao href="/conversa" tipo="secundario">
              Pedir outro plano
            </Botao>
          </View>
        </>
      )}
    </Tela>
  );
}
