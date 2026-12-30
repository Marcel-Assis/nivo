/* Entrar. Com o login obrigatório (27/12/2026), é a primeira tela de quem ainda não entrou: diz em uma frase o que o Nivo faz.
   Só o Google e a Apple (Marcel, 28/12/2026: "vamos deixar somente o SSO"): entram e criam a conta, sem e-mail do Supabase.
   "Entrar com e-mail e senha" fica escondido numa linha, para as contas que já existem (a de teste da revisão das lojas);
   criar conta e esqueci a senha por e-mail saíram da tela. Se nenhum provedor está ligado no Supabase (ou sem internet ao abrir),
   volta o formulário antigo inteiro, para ninguém ficar sem entrar. A senha nova (link de um "esqueci" antigo) continua. Ao entrar, o que estava no aparelho sobe para a conta
   e a pessoa vai para onde queria (o link que abriu) ou para o Hoje, que abre o começo quando ela ainda não tem planos. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Aviso, Botao, Campo, Logo, Marca, Tela, Titulo } from '../components/ui';
import { BotoesProvedor } from '../conta/BotoesProvedor';
import { useProvedores } from '../conta/provedores';
import { LINKS } from '../conta/links';
import { destinoSeguro } from '../conta/Portao';
import { useConta } from '../dados/conta';
import { configurado } from '../dados/supabase';

type Modo = 'entrar' | 'criar' | 'esqueci';

export default function Entrar() {
  const { usuario, entrar, criar, esqueci, recuperando, novaSenha, veioDoLink } = useConta();
  /* depois: para onde voltar ao entrar (o link que a pessoa abriu antes de entrar) */
  const { depois } = useLocalSearchParams<{ depois?: string }>();
  const [modo, setModo] = useState<Modo>('criar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  /* com o Google ou a Apple ligados, o e-mail e a senha só abrem pela linha "Entrar com e-mail e senha" */
  const provedores = useProvedores();
  const sso = !!provedores?.length;
  const [comEmail, setComEmail] = useState(false);

  useEffect(() => {
    if ((usuario && !recuperando) || !configurado) router.replace(destinoSeguro(depois) as never);
  }, [usuario, recuperando]); // eslint-disable-line react-hooks/exhaustive-deps

  /* veio do link de confirmar aberto em outro navegador (ou no celular, com a conta criada no computador): a conta já está
     confirmada, falta entrar */
  useEffect(() => {
    if (!veioDoLink) return;
    setModo('entrar');
    setComEmail(true);
    setErro(null);
    setOk('Seu e-mail está confirmado. Agora entre com o e-mail e a senha que você criou.');
  }, [veioDoLink]);

  const enviar = async () => {
    setErro(null);
    setOk(null);
    if (!email.includes('@')) return setErro('Digite um e-mail válido.');
    if (modo !== 'esqueci' && senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.');
    setEnviando(true);
    const r = modo === 'entrar' ? await entrar(email, senha) : modo === 'criar' ? await criar(email, senha) : await esqueci(email);
    setEnviando(false);
    if (r.erro) return setErro(r.erro);
    if (modo === 'esqueci') return setOk('Se este e-mail tiver conta, enviamos um link para criar uma senha nova.');
    if ('confirmar' in r && r.confirmar) return setOk('Conta criada. Abra o link que enviamos para o seu e-mail e depois entre aqui.');
  };

  const salvarSenha = async () => {
    setErro(null);
    if (senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.');
    setEnviando(true);
    const r = await novaSenha(senha);
    setEnviando(false);
    if (r.erro) return setErro(r.erro);
    router.replace('/');
  };

  const trocar = (m: Modo) => {
    setModo(m);
    setErro(null);
    setOk(null);
  };

  /* veio do link "esqueci a senha": já está dentro, falta a senha nova */
  if (usuario && recuperando)
    return (
      <Tela estreito>
        <View className="mb-8 mt-2">
          <Logo />
        </View>
        <Titulo>Senha nova</Titulo>
        <Text className="-mt-1 mb-5 text-[17px] leading-6 text-apagado">Crie a senha que você vai usar para entrar daqui em diante.</Text>
        <View className="max-w-md">
          {erro ? <Aviso>{erro}</Aviso> : null}
          <Campo rotulo="Senha nova" value={senha} onChangeText={setSenha} secureTextEntry autoComplete="new-password" placeholder="Pelo menos 6 caracteres" onSubmitEditing={salvarSenha} />
          <Botao onPress={salvarSenha} desligado={enviando}>
            {enviando ? 'Salvando…' : 'Salvar senha'}
          </Botao>
        </View>
      </Tela>
    );

  const abertura = (
    <>
      <View className="mb-8 mt-2">
        <Logo />
      </View>
      <Text className="mb-8 font-titulo text-[26px] font-semibold leading-[31px] tracking-tight text-texto">
        Conte o que você quer mudar. O Nivo monta o plano com você e mostra o que <Marca>fazer hoje</Marca>.
      </Text>
    </>
  );

  /* ainda perguntando ao Supabase quais provedores estão ligados: só a abertura, sem piscar o e-mail */
  if (configurado && provedores === null)
    return (
      <Tela estreito>
        {abertura}
      </Tela>
    );

  if (sso)
    return (
      <Tela estreito>
        {abertura}
        <Titulo>Entrar</Titulo>
        <Text className="-mt-1 mb-5 text-[17px] leading-6 text-apagado">
          Use a sua conta da Apple ou do Google. Na primeira vez, ela cria a sua conta do Nivo, com seus objetivos em qualquer aparelho.
        </Text>
        <View className="max-w-md">
          <BotoesProvedor lista={provedores ?? []} />
          <Text className="mt-5 text-[15px] leading-[22px] text-apagado">
            Ao continuar, você concorda com os{' '}
            <Text className="text-texto underline" accessibilityRole="link" onPress={() => void Linking.openURL(LINKS.termos)}>
              Termos de uso
            </Text>{' '}
            e a{' '}
            <Text className="text-texto underline" accessibilityRole="link" onPress={() => void Linking.openURL(LINKS.privacidade)}>
              Política de privacidade
            </Text>
            .
          </Text>

          {comEmail ? (
            <View className="mt-10">
              <Text className="mb-3 text-[17px] font-semibold text-texto">Entrar com e-mail e senha</Text>
              {erro ? <Aviso>{erro}</Aviso> : null}
              {ok ? <Aviso tipo="ok">{ok}</Aviso> : null}
              <Campo rotulo="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" inputMode="email" placeholder="Ex.: voce@email.com" />
              <Campo rotulo="Senha" value={senha} onChangeText={setSenha} secureTextEntry autoComplete="current-password" placeholder="A senha da sua conta" onSubmitEditing={enviar} />
              <Botao onPress={enviar} desligado={enviando}>
                {enviando ? 'Entrando…' : 'Entrar'}
              </Botao>
              <Text className="mt-4 text-[15px] leading-[22px] text-apagado">
                Esqueceu a senha? Entre pela Apple ou pelo Google com o mesmo e-mail: é a mesma conta.
              </Text>
            </View>
          ) : (
            <View className="mt-8">
              <Link onPress={() => (setComEmail(true), trocar('entrar'))}>Entrar com e-mail e senha</Link>
            </View>
          )}
        </View>
      </Tela>
    );

  /* sem o Google e a Apple ligados: o formulário de antes, com criar conta e esqueci a senha */
  return (
    <Tela estreito>
      {abertura}
      <Titulo>{modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar conta' : 'Esqueci a senha'}</Titulo>
      <Text className="-mt-1 mb-5 text-[17px] leading-6 text-apagado">
        {modo === 'esqueci' ? 'Enviamos um link para você criar uma senha nova.' : 'Seus objetivos e o que você já fez ficam guardados na sua conta, em qualquer aparelho.'}
      </Text>

      <View className="max-w-md">
        {erro ? <Aviso>{erro}</Aviso> : null}
        {ok ? <Aviso tipo="ok">{ok}</Aviso> : null}
        <Campo rotulo="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" inputMode="email" placeholder="Ex.: voce@email.com" />
        {modo !== 'esqueci' ? (
          <Campo
            rotulo="Senha"
            value={senha}
            onChangeText={setSenha}
            secureTextEntry
            autoComplete={modo === 'criar' ? 'new-password' : 'current-password'}
            placeholder="Pelo menos 6 caracteres"
            onSubmitEditing={enviar}
          />
        ) : null}
        <Botao onPress={enviar} desligado={enviando}>
          {enviando ? 'Enviando…' : modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar conta' : 'Enviar link'}
        </Botao>

        <View className="mt-6 gap-1">
          {modo !== 'entrar' ? <Link onPress={() => trocar('entrar')}>Já tenho conta: entrar</Link> : null}
          {modo !== 'criar' ? <Link onPress={() => trocar('criar')}>Não tenho conta: criar</Link> : null}
          {modo === 'entrar' ? <Link onPress={() => trocar('esqueci')}>Esqueci a senha</Link> : null}
        </View>

        {modo === 'criar' ? (
          <Text className="mt-8 text-[15px] leading-[22px] text-apagado">
            Ao criar a conta, você concorda com os{' '}
            <Text className="text-texto underline" accessibilityRole="link" onPress={() => void Linking.openURL(LINKS.termos)}>
              Termos de uso
            </Text>{' '}
            e a{' '}
            <Text className="text-texto underline" accessibilityRole="link" onPress={() => void Linking.openURL(LINKS.privacidade)}>
              Política de privacidade
            </Text>
            .
          </Text>
        ) : null}
      </View>
    </Tela>
  );
}

function Link({ children, onPress }: { children: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" className="min-h-toque justify-center self-start">
      <Text className="text-base font-semibold text-texto underline">{children}</Text>
    </Pressable>
  );
}
