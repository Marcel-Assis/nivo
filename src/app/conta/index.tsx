/* Você › Conta (frente 09): a conta, os dados da pessoa e as páginas legais. Caderno: linhas de texto, sem cartões.
   Baixar o que é meu e Excluir conta são pedidos das lojas (Apple 5.1.1(v), Play) e da LGPD. */
import { router, type Href } from 'expo-router';
import { ChevronRight, ExternalLink } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Aviso, Secao, Tela, Titulo } from '../../components/ui';
import { AvisoSair, useSair } from '../../conta/Sair';
import { useAceiteSaude } from '../../conta/aceiteSaude';
import { baixarOQueEMeu } from '../../conta/dados';
import { LINKS } from '../../conta/links';
import { useConta } from '../../dados/conta';
import { configurado } from '../../dados/supabase';
import { COR } from '../../tema/cores';

const dataCurta = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

export default function Conta() {
  const { email, usuario } = useConta();
  const saida = useSair();
  const aceite = useAceiteSaude();
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const baixar = async () => {
    setErro(null);
    setBaixando(true);
    const r = await baixarOQueEMeu(!!usuario);
    setBaixando(false);
    if (r.erro) setErro(r.erro);
  };
  /* tirar o aceite apaga os dados de saúde: a tela diz antes o que sai (src/app/conta/desligar-saude.tsx) */
  const tirarAceite = () => router.push('/conta/desligar-saude' as Href);

  return (
    <Tela voltar="/voce" estreito>
      <Titulo>Conta</Titulo>
      {erro ? <Aviso>{erro}</Aviso> : null}

      <Secao>Sua conta</Secao>
      {email ? (
        <>
          <Linha texto="E-mail" valor={email} />
          <Linha texto="Sair deste aparelho" onPress={() => void saida.tentar()} />
          <AvisoSair aviso={saida.aviso} tentar={() => void saida.tentar()} />
        </>
      ) : configurado ? (
        <Linha texto="Entrar ou criar conta" onPress={() => router.push('/entrar')} seta />
      ) : (
        <Text className="mb-2 text-[15px] text-apagado">Por enquanto tudo fica neste aparelho.</Text>
      )}

      <Secao>Seus dados</Secao>
      <Linha texto={baixando ? 'Preparando o arquivo…' : 'Baixar o que é meu'} onPress={baixando ? undefined : () => void baixar()} seta />
      <Linha
        texto="Dados de saúde"
        valor={aceite ? `desde ${dataCurta(aceite)}` : 'desligados'}
        onPress={aceite ? tirarAceite : () => router.push('/conta/saude' as Href)}
        acao={aceite ? 'Desligar' : 'Ligar'}
      />
      <Linha texto={email ? 'Excluir conta' : 'Apagar tudo deste aparelho'} onPress={() => router.push('/conta/excluir' as Href)} perigo seta />

      <Secao>Sobre o Nivo</Secao>
      <Linha texto="Política de privacidade" onPress={() => void Linking.openURL(LINKS.privacidade)} fora />
      <Linha texto="Termos de uso" onPress={() => void Linking.openURL(LINKS.termos)} fora />
      <Linha texto="Ajuda e contato" onPress={() => void Linking.openURL(LINKS.suporte)} fora />
    </Tela>
  );
}

function Linha({
  texto,
  valor,
  onPress,
  seta,
  fora,
  perigo,
  acao,
}: {
  texto: string;
  valor?: string;
  onPress?: () => void;
  seta?: boolean;
  fora?: boolean;
  perigo?: boolean;
  acao?: string;
}) {
  const corpo = (
    <>
      <Text className={`grow shrink-0 basis-auto text-[17px] ${perigo ? 'text-perigo' : 'text-texto'}`}>{texto}</Text>
      {valor ? (
        <Text className="shrink text-right text-[17px] text-apagado" numberOfLines={1}>
          {valor}
        </Text>
      ) : null}
      {acao ? <Text className="text-[17px] font-bold text-texto">{acao}</Text> : null}
      {fora ? <ExternalLink size={18} color={COR.apagado} /> : seta ? <ChevronRight size={18} color={COR.apagado} /> : null}
    </>
  );
  return onPress ? (
    <Pressable accessibilityRole={fora ? 'link' : 'button'} onPress={onPress} className="min-h-[48px] flex-row items-center gap-3 py-1.5 active:opacity-70">
      {corpo}
    </Pressable>
  ) : (
    <View className="min-h-[48px] flex-row items-center gap-3 py-1.5">{corpo}</View>
  );
}
