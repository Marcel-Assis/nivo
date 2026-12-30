/* Excluir conta (frente 09; Apple 5.1.1(v) e Play: dentro do app, sem mandar e-mail). Não tem Desfazer, então é a única
   confirmação do Nivo: escrever EXCLUIR. Antes, o convite para baixar o que é seu. Sem conta: apaga só o que está neste aparelho. */
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Aviso, Botao, Campo, Tela, Titulo } from '../../components/ui';
import { baixarOQueEMeu, excluirTudo } from '../../conta/dados';
import { useConta } from '../../dados/conta';

export default function Excluir() {
  const { usuario, email } = useConta();
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  const pronto = texto.trim().toUpperCase() === 'EXCLUIR';

  const excluir = async () => {
    setErro(null);
    setIndo(true);
    const r = await excluirTudo(!!usuario);
    setIndo(false);
    if (r.erro) setErro(r.erro);
  };

  return (
    <Tela voltar="/conta" estreito>
      <Titulo>{email ? 'Excluir conta' : 'Apagar tudo deste aparelho'}</Titulo>
      <Text className="-mt-1 mb-4 text-[17px] leading-6 text-texto">
        {email
          ? 'Apaga a sua conta e tudo o que o Nivo guarda de você: áreas, objetivos, hábitos, tarefas, anotações, o que o Nivo sabe de você e o que está neste aparelho. Não dá para desfazer.'
          : 'Apaga tudo o que o Nivo guardou neste aparelho: áreas, objetivos, hábitos, tarefas e anotações. Não dá para desfazer.'}
      </Text>
      {email ? (
        <Text className="mb-4 text-[15px] leading-6 text-apagado">
          A assinatura do Plus, se houver, se cancela na loja (App Store ou Google Play): excluir a conta não para a cobrança.
        </Text>
      ) : null}
      <View className="mb-6">
        <Acao onPress={() => void baixarOQueEMeu(!!usuario)}>Antes, baixar o que é meu</Acao>
      </View>
      {erro ? <Aviso>{erro}</Aviso> : null}
      <Campo rotulo="Para confirmar, escreva EXCLUIR" value={texto} onChangeText={setTexto} autoCapitalize="characters" autoCorrect={false} placeholder="EXCLUIR" />
      <Botao onPress={excluir} desligado={!pronto || indo}>
        {indo ? 'Excluindo…' : email ? 'Excluir minha conta' : 'Apagar tudo'}
      </Botao>
    </Tela>
  );
}
