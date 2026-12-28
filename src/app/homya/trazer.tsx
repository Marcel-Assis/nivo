/* Frente 07 · a porta do "Abrir o Nivo" do Homya (Marcel, 27/12/2026: "achei que enviava os dados"). O Homya abre esta tela:
   - sem conta: a porta (src/conta/Portao.tsx) leva para entrar ou criar a conta; o aviso de src/importar/querTrazer.ts traz a pessoa
     de volta para cá quando a conta valer;
   - com conta: abre logo o Entrar com o Homya (fluxo "levar"); a volta (/homya/volta) grava e diz o que chegou.
   Trazer de novo não duplica nada. */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { Acao, Frase, Tela, Titulo } from '../../components/ui';
import { useConta } from '../../dados/conta';
import { configurado } from '../../dados/supabase';
import { entrarComHomya, textoDoErro } from '../../importar/entrar';
import { esquecerQuerTrazer, marcarQuerTrazer } from '../../importar/querTrazer';
import { COR } from '../../tema/cores';

export default function Trazer() {
  const { usuario, carregando } = useConta();
  const [erro, setErro] = useState<string | null>(null);
  const foi = useRef(false);

  const comecar = async () => {
    setErro(null);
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
    if (foi.current || !configurado) return;
    foi.current = true;
    comecar();
  }, [usuario, carregando]); // eslint-disable-line react-hooks/exhaustive-deps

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

  return (
    <Tela estreito>
      <Titulo>Homya</Titulo>
      <Frase>Abrindo o Homya para trazer o que é seu…</Frase>
      <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">No Homya, toque em Permitir. Você volta para cá com tudo no lugar.</Text>
      <ActivityIndicator color={COR.apagado} />
    </Tela>
  );
}
