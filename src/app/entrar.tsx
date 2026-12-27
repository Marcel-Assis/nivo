/* Entrar ou criar conta com e-mail e senha. Ao entrar, os planos do aparelho sobem para a conta. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Aviso, Botao, Campo, Tela, Titulo } from '../components/ui';
import { BotoesProvedor } from '../conta/BotoesProvedor';
import { useConta } from '../dados/conta';
import { configurado } from '../dados/supabase';

type Modo = 'entrar' | 'criar' | 'esqueci';

export default function Entrar() {
  const { usuario, entrar, criar, esqueci } = useConta();
  /* depois: para onde voltar ao entrar (o começo volta ao passo em que estava) */
  const { depois } = useLocalSearchParams<{ depois?: string }>();
  const [modo, setModo] = useState<Modo>('criar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (usuario || !configurado) router.replace(depois === '/comecar' ? '/comecar' : '/voce');
  }, [usuario]);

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

  const trocar = (m: Modo) => {
    setModo(m);
    setErro(null);
    setOk(null);
  };

  return (
    <Tela voltar="/voce" estreito>
      <Titulo>
        {modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar conta' : 'Esqueci a senha'}
      </Titulo>
      <Text className="-mt-1 mb-5 text-[17px] leading-6 text-apagado">Com a conta, seus planos e o que você já fez ficam guardados em qualquer aparelho, e o Nivo responde de verdade.</Text>

      <View className="max-w-md">
        {modo !== 'esqueci' ? <BotoesProvedor /> : null}
        {erro ? <Aviso>{erro}</Aviso> : null}
        {ok ? <Aviso tipo="ok">{ok}</Aviso> : null}
        <Campo rotulo="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" inputMode="email" placeholder="voce@email.com" />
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
