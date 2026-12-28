/* Os widgets no Hoje (Caderno): duas colunas de número grande, sem caixa nem contorno; o nome em cinza em cima (com o ponto da
   área quando vem de um plano) e uma linha cinza embaixo. Tocar abre de onde o número vem (o hábito, o plano) ou, no contador e na
   semana, a página dos widgets. No Seda, o grupo vai num Cartao de vidro, como o resto do Hoje. */
import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Cartao, Ponto } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { useExtras } from '../habitos/guardar';
import { useWidgets } from './guardar';
import { mostrar, type Mostrar } from './regras';

export function WidgetsDoHoje() {
  const { lista } = useWidgets();
  const { planos, feitos, registros, areas } = useLoja();
  const extras = useExtras();
  const dia = hoje();
  const agora = Date.now();
  const itens = lista
    .map(w => ({ w, m: mostrar(w, { planos, feitos, registros, extras: extras.de }, dia, agora) }))
    .filter((x): x is { w: (typeof lista)[number]; m: Mostrar } => !!x.m);
  if (!itens.length) return null;
  const corDe = (plano?: string) => areas.find(a => a.id === planos.find(p => p.id === plano)?.area)?.cor;
  return (
    <Cartao>
      <View className="mb-4 flex-row flex-wrap" accessibilityLabel="Widgets">
        {itens.map(({ w, m }) => {
          const href: Href = m.habito
            ? { pathname: '/habito/[plano]/[id]', params: { plano: m.plano!, id: m.habito } }
            : m.plano
              ? { pathname: '/plano/[id]', params: { id: m.plano } }
              : { pathname: '/widgets', params: { id: w.id } };
          const cor = corDe(m.plano);
          return (
            <Pressable
              key={w.id}
              onPress={() => router.push(href)}
              accessibilityRole="link"
              accessibilityLabel={`${m.rotulo}: ${m.numero}${m.unidade ? ` ${m.unidade}` : ''}${m.detalhe ? `, ${m.detalhe}` : ''}`}
              className="mb-3 w-1/2 pr-3 active:opacity-70"
            >
              <View className="flex-row items-center gap-1.5">
                {cor ? <Ponto cor={cor} /> : null}
                <Text className="shrink text-[15px] text-apagado" numberOfLines={1}>
                  {m.rotulo}
                </Text>
              </View>
              <View className="mt-0.5 flex-row items-baseline gap-1">
                <Text className="shrink font-titulo text-[30px] font-bold leading-[36px] tracking-tight text-texto" numberOfLines={1}>
                  {m.numero}
                </Text>
                {m.unidade ? (
                  <Text className="shrink text-[17px] text-apagado" numberOfLines={1}>
                    {m.unidade}
                  </Text>
                ) : null}
              </View>
              {m.detalhe ? (
                <Text className="text-[15px] text-apagado" numberOfLines={1}>
                  {m.detalhe}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </Cartao>
  );
}
