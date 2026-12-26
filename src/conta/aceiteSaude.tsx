/* Aceite de dados de saúde (frente 09; LGPD art. 11 e regras 5.1.1/5.1.3 da Apple). Antes de anotar dieta, remédios, ciclo ou
   peso pela primeira vez, a tela explica em três pontos e pede o aceite; "Agora não" volta sem guardar nada.
   O aceite fica neste aparelho (funciona sem conta e sem internet) e, com login, na tabela aceites (vale nos outros aparelhos).
   Uso numa tela de saúde, logo no começo:  const portao = usePortaoSaude('a dieta'); if (portao) return portao;
   Em fluxo que cria algo de saúde (hábito de ciclo ou peso): if (!(await comAceiteSaude())) return;  (a tela mostra o pedido) */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Text, View } from 'react-native';
import { Botao, Tela, Titulo } from '../components/ui';
import { useConta } from '../dados/conta';
import { configurado, supabase } from '../dados/supabase';
import { LINKS } from './links';

const CHAVE = 'nivo-aceite-saude-v1';
let aceitoEm: string | null | undefined; // undefined = ainda não leu
const ouvintes = new Set<(v: string | null) => void>();
const avisar = () => ouvintes.forEach(f => f(aceitoEm ?? null));

async function lerLocal() {
  if (aceitoEm === undefined) aceitoEm = (await AsyncStorage.getItem(CHAVE).catch(() => null)) ?? null;
  return aceitoEm;
}
async function guardar(v: string | null) {
  aceitoEm = v;
  if (v) await AsyncStorage.setItem(CHAVE, v).catch(() => {});
  else await AsyncStorage.removeItem(CHAVE).catch(() => {});
  avisar();
}

/* com login: junta o do aparelho com o da conta (o que tiver data ganha; a conta guarda o do aparelho se ainda não tem) */
export async function juntarAceiteComConta(usuario: string) {
  if (!configurado) return;
  const local = await lerLocal();
  const { data, error } = await supabase.from('aceites').select('saude_em').eq('owner_id', usuario).maybeSingle();
  if (error) return;
  const daConta = (data?.saude_em as string | null) ?? null;
  if (daConta && !local) await guardar(daConta);
  else if (local && !daConta) await supabase.from('aceites').upsert({ owner_id: usuario, saude_em: local, atualizado_em: new Date().toISOString() });
}

export async function aceitarSaude(usuario: string | null) {
  const agora = new Date().toISOString();
  await guardar(agora);
  if (configurado && usuario) await supabase.from('aceites').upsert({ owner_id: usuario, saude_em: agora, atualizado_em: agora });
}

export async function tirarAceiteSaude(usuario: string | null) {
  await guardar(null);
  if (configurado && usuario) await supabase.from('aceites').upsert({ owner_id: usuario, saude_em: null, atualizado_em: new Date().toISOString() });
}

export function useAceiteSaude() {
  const [v, setV] = useState<string | null | undefined>(aceitoEm);
  useEffect(() => {
    ouvintes.add(setV);
    lerLocal().then(setV);
    return () => void ouvintes.delete(setV);
  }, []);
  return v; // undefined: lendo; null: não aceitou; texto: a data do aceite
}

/* Para fluxos que criam algo de saúde fora de uma tela de saúde: leva à tela do aceite e responde se pode seguir */
export async function comAceiteSaude(): Promise<boolean> {
  if (await lerLocal()) return true;
  router.push('/conta/saude' as Href);
  return false;
}

const PONTOS = [
  'Ficam só com você. Não vão para propaganda nem para outras empresas.',
  'Servem só para o Nivo mostrar e lembrar o que você anotou.',
  'Você pode tirar o aceite e apagar tudo quando quiser, em Você › Conta.',
];

/* a tela do pedido (também usada como rota em /conta/saude) */
export function PedidoAceiteSaude({ assunto, voltar }: { assunto?: string; voltar?: Href }) {
  const { usuario } = useConta();
  const sair = () => (router.canGoBack() ? router.back() : router.replace((voltar ?? '/voce') as Href));
  return (
    <Tela voltar={voltar ?? '/voce'} estreito>
      <Titulo>{assunto ? `Antes de anotar ${assunto}` : 'Antes de anotar dados de saúde'}</Titulo>
      <Text className="-mt-1 mb-5 text-[17px] leading-6 text-apagado">
        Dieta, remédios, ciclo e peso são dados de saúde. A lei pede o seu aceite antes de guardá-los.
      </Text>
      <View className="mb-6 gap-4">
        {PONTOS.map((t, k) => (
          <View key={t} className="flex-row gap-3">
            <Text className="w-6 text-[17px] font-bold text-texto">{k + 1}</Text>
            <Text className="flex-1 text-[17px] leading-6 text-texto">{t}</Text>
          </View>
        ))}
      </View>
      <Botao onPress={() => void aceitarSaude(usuario)}>Concordo e continuar</Botao>
      <Botao tipo="secundario" onPress={sair}>
        Agora não
      </Botao>
      <Text accessibilityRole="link" onPress={() => Linking.openURL(LINKS.privacidade)} className="mt-2 min-h-toque self-center py-3 text-[15px] font-semibold text-texto underline">
        Ler a política de privacidade
      </Text>
    </Tela>
  );
}

/* numa tela de saúde: enquanto não há aceite, a tela vira o pedido; aceitou, segue a tela de sempre */
export function usePortaoSaude(assunto: string, voltar?: Href): ReactNode | null {
  const v = useAceiteSaude();
  if (v === undefined) return <Tela voltar={voltar ?? '/voce'} estreito>{null}</Tela>;
  if (!v) return <PedidoAceiteSaude assunto={assunto} voltar={voltar} />;
  return null;
}
