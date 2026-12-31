/* "Continuar com a Apple" e "Continuar com o Google" (frente 09), o jeito de entrar e de criar a conta (28/12/2026). Caderno: a mesma pílula suave do campo de texto
   (sem contorno), com a marca de cada empresa; a Apple vem primeiro e do mesmo tamanho (regra 4.8 e guia da Apple).
   As marcas são as únicas cores fora dos tokens: o G do Google tem as cores dele (guia da marca); a maçã segue a cor do texto. */
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Aviso } from '../components/ui';
import { COR } from '../tema/cores';
import { useEscuro } from '../tema/useCores';
import { BotaoGoogleWeb } from './BotaoGoogleWeb';
import { prepararAppleNaWeb } from './googleWeb';
import { entrarCom, type Provedor } from './provedores';

function Maca() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        fill={COR.texto}
        d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.97.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.15.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.78.74 2.99.72 1.23-.02 2.01-1.12 2.77-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.42-3.66zM14.1 5.86c.63-.77 1.06-1.83.94-2.9-.91.04-2.02.61-2.67 1.37-.58.67-1.1 1.76-.96 2.8 1.02.08 2.06-.52 2.69-1.27z"
      />
    </Svg>
  );
}
function G() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </Svg>
  );
}

const NOME: Record<Provedor, string> = { apple: 'Continuar com a Apple', google: 'Continuar com o Google' };

export function BotoesProvedor({ lista }: { lista: Provedor[] }) {
  const [indo, setIndo] = useState<Provedor | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const escuro = useEscuro();
  /* a janelinha da Apple na web só abre no mesmo toque: o script e o nonce ficam prontos ao abrir a tela */
  useEffect(() => {
    if (Platform.OS === 'web' && lista.includes('apple')) prepararAppleNaWeb().catch(() => {});
  }, [lista]);
  /* no Android a Apple só pelo navegador: funciona, mas fica depois do Google */
  const ordem = Platform.OS === 'android' ? [...lista].sort(a => (a === 'google' ? -1 : 1)) : lista;
  if (!ordem.length) return null;

  const ir = async (p: Provedor) => {
    setErro(null);
    setIndo(p);
    const r = await entrarCom(p);
    setIndo(null);
    if (r && r !== 'cancelou') setErro('Não deu para entrar agora. Confira a internet e tente de novo.');
  };

  return (
    <View>
      {erro ? <Aviso>{erro}</Aviso> : null}
      <View className="gap-3">
        {ordem.map(p => {
          const pilula = (
            <Pressable
              key={p}
              accessibilityRole="button"
              onPress={indo ? undefined : () => void ir(p)}
              className="min-h-[54px] flex-row items-center justify-center gap-3 rounded-full bg-fraco px-6 active:opacity-70"
            >
              {p === 'apple' ? <Maca /> : <G />}
              <Text className="text-[17px] font-semibold text-texto">{indo === p ? 'Abrindo…' : NOME[p]}</Text>
            </Pressable>
          );
          /* na web, o Google entra pelo botão oficial dele (sem o endereço do Supabase); a pílula fica de reserva */
          if (p === 'google' && Platform.OS === 'web')
            return (
              <BotaoGoogleWeb
                key={p}
                escuro={escuro}
                reserva={pilula}
                aoComecar={() => {
                  setErro(null);
                  setIndo('google');
                }}
                aoTerminar={e => {
                  setIndo(null);
                  if (e) setErro('Não deu para entrar agora. Confira a internet e tente de novo.');
                }}
              />
            );
          return pilula;
        })}
      </View>
    </View>
  );
}
