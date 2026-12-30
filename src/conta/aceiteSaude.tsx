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
import { configurado, supabase } from '../dados/supabase';
import { aoTrocarConta } from './dono';
import { LINKS } from './links';

/* No aparelho: a data do aceite (ou null), quando mudou e se a mudança ainda não subiu para a conta. Aceitar e tirar valem pela
   hora em que mudaram: entre o aparelho e a conta, a mudança mais nova ganha (tirar num aparelho não volta por causa de outro).
   Mudança que não subiu (sem internet) fica pendente e tenta de novo com espera crescente, ao entrar e ao abrir o app. */
const CHAVE = 'nivo-aceite-saude-v2';
type Estado = { em: string | null; mudou: string | null; pendente: boolean };
let estado: Estado | undefined; // undefined = ainda não leu
let usuarioAtual: string | null = null;
let tentativa = 0;
let relogio: ReturnType<typeof setTimeout> | null = null;
const ouvintes = new Set<(v: string | null) => void>();
const avisar = () => ouvintes.forEach(f => f(estado?.em ?? null));
/* outra conta entrou neste aparelho: o aceite é lido de novo, da conta nova (src/conta/dono.ts) */
aoTrocarConta(() => {
  estado = undefined;
  avisar();
});

async function lerLocal(): Promise<Estado> {
  if (!estado) {
    try {
      estado = JSON.parse((await AsyncStorage.getItem(CHAVE)) ?? 'null') as Estado | null ?? undefined;
    } catch {
      estado = undefined;
    }
    estado ??= { em: null, mudou: null, pendente: false };
  }
  return estado;
}
async function guardar(e: Estado) {
  estado = e;
  await AsyncStorage.setItem(CHAVE, JSON.stringify(e)).catch(() => {});
  avisar();
}

/* sobe a mudança pendente; falhou, tenta de novo depois (2 s, 4 s… até 1 min) */
async function subir() {
  const e = await lerLocal();
  if (!configurado || !usuarioAtual || !e.pendente || !e.mudou) return;
  const { error } = await supabase.from('aceites').upsert({ owner_id: usuarioAtual, saude_em: e.em, atualizado_em: e.mudou });
  if (!error) {
    tentativa = 0;
    if (estado?.mudou === e.mudou) await guardar({ ...e, pendente: false });
    return;
  }
  tentativa += 1;
  if (relogio) clearTimeout(relogio);
  relogio = setTimeout(() => void subir(), Math.min(60_000, 2000 * 2 ** (tentativa - 1)));
}

async function mudar(em: string | null) {
  await guardar({ em, mudou: new Date().toISOString(), pendente: true });
  void subir();
}

/* com login: junta o do aparelho com o da conta pela hora da mudança (a mais nova ganha) e sobe o que estiver pendente */
export async function juntarAceiteComConta(usuario: string) {
  usuarioAtual = usuario;
  if (!configurado) return;
  const local = await lerLocal();
  const { data, error } = await supabase.from('aceites').select('saude_em, atualizado_em').eq('owner_id', usuario).maybeSingle();
  if (error) return void subir();
  const conta = data as { saude_em: string | null; atualizado_em: string } | null;
  const localMaisNovo = !!local.mudou && (!conta || local.mudou > conta.atualizado_em);
  if (localMaisNovo) {
    if (!local.pendente) await guardar({ ...local, pendente: true });
    return void subir();
  }
  if (conta) await guardar({ em: conta.saude_em, mudou: conta.atualizado_em, pendente: false });
}

export const aceitarSaude = () => mudar(new Date().toISOString());
/* tirar o aceite: as telas de saúde voltam a pedir antes de anotar. Quem apaga os dados é useDesligarSaude (desligarSaude.ts) */
export const tirarAceiteSaude = () => mudar(null);

export function useAceiteSaude() {
  const [v, setV] = useState<string | null | undefined>(estado ? estado.em : undefined);
  useEffect(() => {
    ouvintes.add(setV);
    lerLocal().then(e => setV(e.em));
    return () => void ouvintes.delete(setV);
  }, []);
  return v; // undefined: lendo; null: não aceitou; texto: a data do aceite
}

/* Para fluxos que criam algo de saúde fora de uma tela de saúde: leva à tela do aceite e responde se pode seguir */
export async function comAceiteSaude(): Promise<boolean> {
  if ((await lerLocal()).em) return true;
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
  const sair = () => (router.canGoBack() ? router.back() : router.replace((voltar ?? '/voce') as Href));
  return (
    <Tela voltar={voltar ?? '/voce'} estreito>
      <Titulo>{assunto ? `Antes de anotar ${assunto}` : 'Antes de anotar dados de saúde'}</Titulo>
      <Text className="-mt-1 mb-5 text-[17px] leading-6 text-apagado">
        Dieta, remédios, ciclo, peso e as perguntas sobre exames e dores são dados de saúde. A lei pede o seu aceite antes de guardá-los.
      </Text>
      <View className="mb-6 gap-4">
        {PONTOS.map((t, k) => (
          <View key={t} className="flex-row gap-3">
            <Text className="w-6 text-[17px] font-bold text-texto">{k + 1}</Text>
            <Text className="flex-1 text-[17px] leading-6 text-texto">{t}</Text>
          </View>
        ))}
      </View>
      <Botao onPress={() => void aceitarSaude()}>Concordo e continuar</Botao>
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
