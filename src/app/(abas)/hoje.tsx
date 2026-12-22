/* Hoje: o que os planos ativos pedem hoje (hábitos do dia e tarefas, as atrasadas primeiro) e a rotina do dia.
   Marcar feito é na própria linha; o que já foi feito vai para o fim. */
import { Text, View } from 'react-native';
import { Botao, Cartao, Marcar, Secao, Tela } from '../../components/ui';
import { curto, hoje } from '../../dados/datas';
import { useLoja, type ItemDoDia } from '../../dados/loja';

export default function Hoje() {
  const { doDia, alternar, planos } = useLoja();
  const dia = hoje();
  const itens = doDia(dia);
  const feitos = itens.filter(i => i.feito).length;
  const ativos = planos.filter(p => p.status === 'ativo');
  const rotina = ativos.flatMap(p => p.rotina.map(b => ({ ...b, plano: p.nome }))).sort((a, b) => a.hora.localeCompare(b.hora));

  return (
    <Tela estreito>
      <Text className="mb-6 text-3xl font-bold text-texto">
        Hoje <Text className="text-apagado">{curto(dia)}</Text>
      </Text>

      {ativos.length === 0 ? (
        <Cartao>
          <Text className="text-xl font-bold text-texto">Nenhum plano ainda</Text>
          <Text className="mb-5 mt-1 text-base text-apagado">Conte na Conversa o que você quer mudar. O plano que você aceitar aparece aqui, dia a dia.</Text>
          <Botao href="/">Pedir um plano</Botao>
        </Cartao>
      ) : (
        <>
          <Cartao destaque>
            <Text className="text-base text-apagado">{itens.length === 0 ? 'Dia livre nos seus planos' : 'Feito hoje'}</Text>
            <Text className="mt-1 text-3xl font-bold text-texto">{itens.length === 0 ? 'Descanse' : `${feitos} de ${itens.length}`}</Text>
            {itens.length ? (
              <View className="mt-4 h-2 overflow-hidden rounded-full bg-cartao">
                <View className="h-full rounded-full bg-nivel-forte" style={{ width: `${(feitos / itens.length) * 100}%` }} />
              </View>
            ) : null}
          </Cartao>

          {itens.length ? (
            <View className="overflow-hidden rounded-2xl border border-borda bg-cartao">
              {itens.map((i, n) => (
                <Linha key={i.chave} item={i} primeira={n === 0} comPlano={ativos.length > 1} onMarcar={() => alternar(i.chave)} />
              ))}
            </View>
          ) : null}

          {rotina.length ? (
            <>
              <Secao>Rotina do dia</Secao>
              <View className="overflow-hidden rounded-2xl border border-borda bg-cartao">
                {rotina.map((b, n) => (
                  <View key={`${b.hora}${b.nome}`} className={`min-h-toque flex-row items-center gap-4 px-4 py-3 ${n ? 'border-t border-borda' : ''}`}>
                    <Text className="w-14 text-base font-semibold text-texto">{b.hora}</Text>
                    <Text className="flex-1 text-base text-texto">{b.nome}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </Tela>
  );
}

/* com mais de um plano valendo, o nome do plano entra no detalhe para a pessoa saber de onde veio */
function Linha({ item, primeira, comPlano, onMarcar }: { item: ItemDoDia; primeira: boolean; comPlano: boolean; onMarcar: () => void }) {
  const nome = item.tipo === 'habito' ? item.habito.nome : item.tarefa.nome;
  const detalhe =
    item.tipo === 'habito'
      ? [item.habito.hora, item.habito.alvo].filter(Boolean).join(' · ')
      : item.atrasado
        ? `Era para ${curto(item.data)}`
        : 'Tarefa de hoje';
  return (
    <View className={`min-h-toque flex-row items-center gap-1 py-1.5 pl-2 pr-4 ${primeira ? '' : 'border-t border-borda'}`}>
      <Marcar feito={item.feito} onPress={onMarcar} rotulo={`Marcar ${nome} como feito`} />
      <View className="flex-1 py-1">
        <Text className={`text-base ${item.feito ? 'text-apagado line-through' : 'text-texto'}`}>{nome}</Text>
        <Text className={`text-sm ${item.atrasado && !item.feito ? 'text-perigo' : 'text-apagado'}`} numberOfLines={1}>
          {detalhe}
          {comPlano ? ` · ${item.plano.nome}` : ''}
        </Text>
      </View>
    </View>
  );
}
