/* A Roda da Vida no alto de Áreas, em barras (Marcel, 31/12/2026: "esse colorido não está me agradando"; escolheu as barras):
   uma linha por área com o nome, UM número de 0 a 10 (src/dados/roda.ts) e a barra. A parte em tinta é a nota que a pessoa deu;
   a parte em lima é o que os objetivos somaram desde a nota (o lima marca só o que avança). Tocar na linha abre a área.
   A frase de cima diz o que mudou (quem subiu nesta semana, com o marca-texto lima) ou sugere a área mais baixa, com
   "Conversar sobre…". Com menos de 3 áreas, as clássicas que faltam aparecem como linhas com "+ criar".
   A nota é pedida numa linha embaixo quando nunca foi dada e de novo depois de 30 dias, sem cobrar. */
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { hoje } from '../dados/datas';
import { useLoja } from '../dados/loja';
import { MAX, NOTA_DIAS, diasDaNota, numero, roda } from '../dados/roda';
import { COR } from '../tema/cores';
import { CLASSICAS } from './NotaAreas';
import { Acao, Frase, Marca } from './ui';

const igual = (a: string, b: string) => a.trim().toLocaleLowerCase('pt-BR') === b.trim().toLocaleLowerCase('pt-BR');

/* simples: só a frase e a roda (o começo usa assim, sem o Conversar nem o pedido da nota) */
export function Roda({ simples }: { simples?: boolean } = {}) {
  const { areas, planos, feitos } = useLoja();
  const lista = roda(areas, planos, feitos, hoje()).slice(0, 8);
  const dias = diasDaNota(areas, hoje());
  const vazias = areas.length < 3 ? CLASSICAS.filter(n => !areas.some(a => igual(a.nome, n))).slice(0, 6 - areas.length) : [];
  const n = lista.length + vazias.length;
  if (!n) return null;
  const subiram = lista.filter(x => x.subiu);
  const baixa = lista.length >= 2 ? [...lista].sort((a, b) => a.valor - b.valor)[0] : null;
  const somaram = lista.some(x => x.somou >= 0.05);

  return (
    <View className="mb-4">
      <Frase>
        {subiram.length ? (
          <>
            <Marca>{subiram.length > 2 ? `${subiram.length} áreas` : subiram.map(x => x.area.nome).join(' e ')}</Marca>{' '}
            {subiram.length === 1 ? `subiu para ${numero(subiram[0])}` : 'subiram'} nesta semana.
          </>
        ) : simples ? (
          'Esta é a sua roda hoje.'
        ) : baixa ? (
          `${baixa.area.nome} está em ${numero(baixa)}. Quer começar por ela?`
        ) : (
          'Cada passo dos objetivos faz a barra da área crescer.'
        )}
      </Frase>
      <View className="mt-2" accessibilityRole="image" accessibilityLabel={lista.map(x => `${x.area.nome}: ${numero(x)} de 10`).join('; ')}>
        {lista.map(x => (
          <Pressable
            key={x.area.id}
            onPress={() => router.push(`/area/${x.area.id}`)}
            accessibilityRole="link"
            accessibilityLabel={`${x.area.nome}: ${numero(x)} de 10`}
            className="min-h-toque justify-center py-1.5 active:opacity-70"
          >
            <View className="flex-row items-baseline justify-between gap-3">
              <Text numberOfLines={1} className="shrink text-[17px] text-texto">
                {x.area.nome}
              </Text>
              <Text className="font-titulo text-[20px] font-bold text-texto">{numero(x)}</Text>
            </View>
            <View className="mt-1.5 h-2 flex-row overflow-hidden rounded-full" style={{ backgroundColor: COR.fraco }}>
              <View style={{ width: `${(Math.min(MAX, x.base) / MAX) * 100}%`, backgroundColor: COR.texto }} />
              {x.somou >= 0.05 ? <View style={{ width: `${(Math.max(0, Math.min(MAX, x.valor) - Math.min(MAX, x.base)) / MAX) * 100}%`, backgroundColor: COR.lima }} /> : null}
            </View>
          </Pressable>
        ))}
        {vazias.map(v => (
          <Pressable
            key={v}
            onPress={() => router.push({ pathname: '/area/nova', params: { nome: v } })}
            accessibilityRole="link"
            accessibilityLabel={`Criar a área ${v}`}
            className="min-h-toque flex-row items-center justify-between py-1.5 active:opacity-70"
          >
            <Text className="text-[17px] text-apagado">{v}</Text>
            <Text className="text-[15px] font-bold text-texto">+ criar</Text>
          </Pressable>
        ))}
      </View>
      {somaram ? <Text className="mt-1 text-[15px] text-apagado">Em lima, o que os seus objetivos somaram.</Text> : null}
      {!simples && baixa && !subiram.length ? (
        <View className="mt-3">
          <Acao ir onPress={() => router.push({ pathname: '/conversa', params: { sugestao: `Quero melhorar ${baixa.area.nome.toLowerCase()}`, area: baixa.area.id } })}>
            {`Conversar sobre ${baixa.area.nome}`}
          </Acao>
        </View>
      ) : null}
      {!simples && (dias === null || dias >= NOTA_DIAS) ? (
        <View className="mt-3">
          <Text className="mb-1 text-[15px] text-apagado">
            {dias === null ? 'Dê uma nota a cada área, de 0 a 10: a roda começa de onde você está.' : `Sua última nota foi há ${dias} dias.`}
          </Text>
          <Acao href="/roda/nota">{dias === null ? 'Dar a nota de cada área' : 'Dar a nota de novo'}</Acao>
        </View>
      ) : null}
    </View>
  );
}
