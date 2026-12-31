/* Frente 07 · a porta do "Abrir o Nivo" do Homya (Marcel, 27/12/2026: "achei que enviava os dados"). O Homya abre esta tela:
   - sem conta: a porta (src/conta/Portao.tsx) leva para entrar ou criar a conta; o aviso de src/importar/querTrazer.ts traz a pessoa
     de volta para cá quando a conta valer;
   - com conta: diz o que vai acontecer e espera o toque em Trazer agora (Marcel, 31/12/2026: o login do Nivo terminava, sem aviso, na
     página de entrar do Homya, porque o navegador não tem a sessão do app). O toque abre o Entrar com o Homya (fluxo "levar"); a volta
     (/homya/volta) grava e diz o que chegou. Agora não: abre o Hoje, e o Trazer continua em Você › Homya.
   Trazer de novo não duplica nada. */
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Acao, Botao, Frase, Tela, Titulo } from '../../components/ui';
import { useConta } from '../../dados/conta';
import { entrarComHomya, textoDoErro } from '../../importar/entrar';
import { esquecerQuerTrazer, marcarQuerTrazer } from '../../importar/querTrazer';
import { COR } from '../../tema/cores';

export default function Trazer() {
  const { usuario, carregando } = useConta();
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);

  const comecar = async () => {
    setErro(null);
    setIndo(true);
    await esquecerQuerTrazer();
    try {
      const p = await entrarComHomya('levar');
      if (p) router.replace({ pathname: '/homya/volta', params: p });
      else if (typeof window === 'undefined') setErro('nao_permitiu'); // no app, a pessoa fechou o navegador sem Permitir
    } catch (e) {
      setErro(e instanceof Error ? e.message : '');
    }
  };

  useEffect(() => {
    if (carregando) return;
    if (!usuario) {
      marcarQuerTrazer();
      return;
    }
    void esquecerQuerTrazer(); // chegou aqui com a conta: não volta sozinho para esta tela
  }, [usuario, carregando]);

  if (erro !== null)
    return (
      <Tela estreito voltar="/">
        <Titulo>Homya</Titulo>
        <Frase>Não deu certo.</Frase>
        <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">{textoDoErro(erro)}</Text>
        <Acao ir onPress={comecar}>Tentar de novo</Acao>
        <Acao href="/">Ver o Hoje</Acao>
      </Tela>
    );

  if (!indo)
    return (
      <Tela estreito voltar="/">
        <Titulo>Homya</Titulo>
        <Frase>Trazer o que é só seu do Homya?</Frase>
        <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">
          O Homya abre neste navegador. Se ele pedir, entre com o mesmo e-mail que você usa aqui e toque em Permitir. Depois você volta para o Nivo.
        </Text>
        <Botao onPress={comecar}>Trazer agora</Botao>
        <View className="mt-3">
          <Botao tipo="secundario" href="/">Agora não</Botao>
        </View>
      </Tela>
    );

  return (
    <Tela estreito>
      <Titulo>Homya</Titulo>
      <Frase>Abrindo o Homya para trazer o que é seu…</Frase>
      <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">No Homya, toque em Permitir. Você volta para cá com tudo no lugar.</Text>
      <ActivityIndicator color={COR.apagado} />
    </Tela>
  );
}
