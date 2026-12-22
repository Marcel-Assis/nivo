/* Planos: um cartão por plano, na cor dele, com a escada das semanas ("Semana 3 de 12", "chega em 15/03") e, no fim,
   "Novo plano" tracejado. Pausados e terminados ficam embaixo. Um plano novo nasce na conversa. */
import { Plus } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Botao, CampoIA, Escada, Secao, Tela } from '../../components/ui';
import { chegada, placar, semanaDoPlano } from '../../dados/constancia';
import { curto, hoje, somarDias } from '../../dados/datas';
import { useLoja, visivel } from '../../dados/loja';
import type { Plano } from '../../dados/tipos';
import { COR } from '../../tema/cores';
import { corDoPlano } from '../../tema/useCores';

export default function Planos() {
  const { planos, feitos } = useLoja();
  const lista = planos.filter(visivel);
  const ativos = lista.filter(p => p.status === 'ativo');
  const outros: [string, Plano[]][] = [
    ['Pausados', lista.filter(p => p.status === 'pausado')],
    ['Terminados', lista.filter(p => p.status === 'concluido')],
  ];
  const dia = hoje();
  return (
    <Tela estreito>
      <CampoIA texto="Quero começar outro plano…" />
      <Text className="mb-4 font-titulo text-[34px] font-bold leading-[38px] text-texto">Planos</Text>

      {lista.length === 0 ? (
        <View className="rounded-3xl bg-lima p-5">
          <Text className="font-titulo text-[28px] font-bold leading-8 text-sobre-lima">Seu primeiro plano começa numa frase</Text>
          <Text className="mb-5 mt-2 text-base text-sobre-lima">Diga aonde quer chegar, como "quero voltar a correr". O Nivo monta o caminho para você aceitar ou mudar.</Text>
          <View className="self-start">
            <Botao href="/conversa">Começar um plano</Botao>
          </View>
        </View>
      ) : null}

      <View className="gap-3">
        {ativos.map(p => {
          const s = semanaDoPlano(p, dia);
          const { previstos, feitos: f } = placar(p, somarDias(dia, -6), dia, feitos);
          return (
            <Link key={p.id} href={`/plano/${p.id}`} asChild>
              <Pressable accessibilityRole="link" className={`rounded-3xl p-5 active:opacity-90 ${corDoPlano(planos, p.id).bg}`}>
                <View className="flex-row items-start gap-4">
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-sobre-lima">
                      Semana {s} de {p.semanas} · chega em {curto(chegada(p))}
                    </Text>
                    <Text className="mt-1 font-titulo text-[26px] font-bold leading-[30px] text-sobre-lima">{p.nome}</Text>
                  </View>
                  <View style={{ width: 64 }}>
                    <Escada total={Math.min(p.semanas, 6)} feitos={Math.round(((s - 1) / p.semanas) * Math.min(p.semanas, 6))} altura={44} sobreCor />
                  </View>
                </View>
                <Text className="mt-3 text-[15px] text-sobre-lima">
                  {previstos ? `${f} de ${previstos} passos nos últimos 7 dias` : 'Nada previsto nos últimos 7 dias'}
                </Text>
              </Pressable>
            </Link>
          );
        })}
        {lista.length ? (
          <Link href="/conversa" asChild>
            <Pressable accessibilityRole="link" className="min-h-[60px] flex-row items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-borda active:opacity-80">
              <Plus size={20} color={COR.texto} strokeWidth={2} />
              <Text className="text-base font-semibold text-texto">Novo plano</Text>
            </Pressable>
          </Link>
        ) : null}
      </View>

      {outros.map(([nome, l]) =>
        l.length ? (
          <View key={nome}>
            <Secao>{nome}</Secao>
            <View className="rounded-3xl border border-linha bg-cartao px-4 py-1">
              {l.map((p, n) => (
                <Link key={p.id} href={`/plano/${p.id}`} asChild>
                  <Pressable accessibilityRole="link" className={`min-h-[56px] flex-row items-center gap-3 py-2.5 ${n ? 'border-t border-linha' : ''}`}>
                    <View className={`h-3 w-3 rounded-full ${corDoPlano(planos, p.id).bg}`} />
                    <Text className="flex-1 text-base text-texto" numberOfLines={1}>
                      {p.nome}
                    </Text>
                    <Text className="text-sm text-apagado">{p.semanas} semanas</Text>
                  </Pressable>
                </Link>
              ))}
            </View>
          </View>
        ) : null,
      )}
    </Tela>
  );
}
