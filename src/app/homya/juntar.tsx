/* Frente 07 · <endereço do Nivo>/homya/juntar: a porta que o Homya abre em Ajustes › "Juntar o Hoje com o Nivo" (combinado v9,
   seção 10). Explica em duas frases e faz o Entrar com o Homya; a volta (/homya/volta) liga. Sem conta no Nivo, pede para entrar antes. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { Acao, Aviso, Frase, Marca, Tela, Titulo } from '../../components/ui';
import { useConta } from '../../dados/conta';
import { configurado } from '../../dados/supabase';
import { useHomya } from '../../hojeJunto/HojeJunto';
import { entrarComHomya, textoDoErro } from '../../importar/entrar';

export default function Juntar() {
  const { email, carregando } = useConta();
  const h = useHomya();
  const [erro, setErro] = useState<string | null>(null);

  if (h.ligado && !h.entrar)
    return (
      <Tela estreito voltar="/">
        <Titulo>Homya</Titulo>
        <Frase>
          O Hoje já está <Marca>junto com o Homya</Marca>.
        </Frase>
        <Acao href="/">Ver o Hoje</Acao>
        <Acao href="/homya">Escolher onde ver tudo</Acao>
      </Tela>
    );

  return (
    <Tela estreito voltar="/">
      <Titulo>Homya</Titulo>
      <Frase>Juntar o Hoje do Nivo com o do Homya</Frase>
      <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">
        No Hoje do Nivo aparecem as suas tarefas da casa e as contas que você paga, sem o valor. No Homya, só você vê os seus passos de hoje.
        Você escolhe depois onde quer ver tudo.
      </Text>
      {carregando ? null : !configurado ? (
        <Text className="text-[17px] text-apagado">A conta do Nivo ainda não está ligada neste endereço.</Text>
      ) : !email ? (
        <>
          <Text className="mb-3 text-[17px] text-apagado">Primeiro, entre no Nivo com o mesmo e-mail do Homya.</Text>
          <Acao href="/entrar" destaque>
            Entrar ou criar conta
          </Acao>
        </>
      ) : (
        <Acao
          destaque
          ir
          onPress={async () => {
            setErro(null);
            try {
              const p = await entrarComHomya('juntar');
              if (p) router.push({ pathname: '/homya/volta', params: p });
            } catch (e) {
              setErro(textoDoErro(e instanceof Error ? e.message : ''));
            }
          }}
        >
          Entrar com o Homya
        </Acao>
      )}
      {erro ? <Aviso>{erro}</Aviso> : null}
    </Tela>
  );
}
