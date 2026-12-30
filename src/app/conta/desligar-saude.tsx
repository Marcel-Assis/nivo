/* Desligar os dados de saúde (frente 09): antes de tirar o aceite, a tela diz o que vai sair do aparelho e da conta, com o número de
   cada coisa, e oferece baixar uma cópia. Apagar dado de saúde não tem Desfazer (o banco apaga de verdade), então é uma das poucas
   confirmações do Nivo: o botão cheio no fim, em vez do Desfazer. Desligou, volta para Você › Conta. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Aviso, Botao, Tela, Titulo } from '../../components/ui';
import { useAceiteSaude } from '../../conta/aceiteSaude';
import { baixarOQueEMeu } from '../../conta/dados';
import { linhasDoQueSai, useDesligarSaude } from '../../conta/desligarSaude';

export default function DesligarSaude() {
  const aceite = useAceiteSaude();
  const { contagem, desligar, naConta } = useDesligarSaude();
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const voltar = () => (router.canGoBack() ? router.back() : router.replace('/conta'));
  const linhas = contagem ? linhasDoQueSai(contagem) : [];

  const confirmar = async () => {
    setErro(null);
    setIndo(true);
    const e = await desligar();
    setIndo(false);
    if (e) return setErro(e);
    voltar();
  };

  if (aceite === null) {
    return (
      <Tela voltar="/conta" estreito>
        <Titulo>Dados de saúde desligados</Titulo>
        <Text className="text-[17px] leading-6 text-apagado">O Nivo não guarda dados de saúde seus.</Text>
      </Tela>
    );
  }

  return (
    <Tela voltar="/conta" estreito>
      <Titulo>Desligar os dados de saúde</Titulo>
      <Text className="-mt-1 mb-5 text-[17px] leading-6 text-texto">
        {linhas.length
          ? `O Nivo apaga ${naConta ? 'deste aparelho e da sua conta' : 'deste aparelho'}:`
          : contagem
            ? 'Você ainda não anotou nada de saúde. Ao desligar, o Nivo volta a pedir o aceite antes de anotar dieta, remédios, ciclo ou peso.'
            : ' '}
      </Text>
      {linhas.length ? (
        <View className="mb-5 gap-4">
          {linhas.map(t => (
            <Text key={t} className="text-[17px] leading-6 text-texto">
              {t}
            </Text>
          ))}
        </View>
      ) : null}
      {linhas.length ? (
        <Text className="mb-4 text-[15px] leading-6 text-apagado">
          Os objetivos e os outros hábitos continuam. Não dá para desfazer: para anotar de novo, você liga outra vez e começa do zero.
        </Text>
      ) : null}
      {linhas.length ? (
        <View className="mb-6">
          <Acao onPress={() => void baixarOQueEMeu(naConta)}>Antes, baixar o que é meu</Acao>
        </View>
      ) : null}
      {erro ? <Aviso>{erro}</Aviso> : null}
      <Botao onPress={() => void confirmar()} desligado={!contagem || indo}>
        {indo ? 'Apagando…' : linhas.length ? 'Desligar e apagar' : 'Desligar'}
      </Botao>
      <Botao tipo="secundario" onPress={voltar}>
        Agora não
      </Botao>
    </Tela>
  );
}
