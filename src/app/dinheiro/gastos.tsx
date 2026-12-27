/* Os gastos do mês (frente 04): todos, do mais novo para o mais velho, agrupados por dia, com o total no alto. */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Frase, Item, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { curto, hoje } from '../../dados/datas';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { Mes, Pronta } from '../../blocos/dinheiro/pecas';
import * as D from '../../blocos/dinheiro/regras';

export default function GastosPronto() {
  return <Pronta>{() => <Gastos />}</Pronta>;
}

function Gastos() {
  const f04 = useLoja04();
  const p = useLocalSearchParams<{ mes?: string }>();
  const agora = D.mesDe(hoje());
  const [mes, setMes] = useState(p.mes ?? agora);
  const gastos = D.gastosDoMes(f04.gastos, mes);
  const dias = [...new Set(gastos.map(g => g.dia))];
  return (
    <Tela voltar="/dinheiro" estreito>
      <Mes mes={mes} hojeMes={agora} onMes={setMes} />
      <Titulo>Gastos</Titulo>
      <Frase>
        {gastos.length ? (
          <>
            {gastos.length === 1 ? '1 gasto' : `${gastos.length} gastos`}, <Marca>{D.reais(gastos.reduce((s, g) => s + g.valor, 0))}</Marca>.
          </>
        ) : (
          `Nenhum gasto em ${D.nomeDoMes(mes)}.`
        )}
      </Frase>
      {dias.map(d => (
        <View key={d}>
          <Secao>{curto(d)}</Secao>
          {gastos.filter(g => g.dia === d).map(g => (
            <Item
              key={g.id}
              titulo={g.nome}
              detalhe={`${D.nomeDoTipo(g.tipo)}${g.forma === 'cartao' ? ' · cartão' : ''}`}
              onAbrir={() => router.push({ pathname: '/dinheiro/gasto/[id]', params: { id: g.id } })}
              direita={<Text className="text-[17px] text-texto">{D.reais(g.valor)}</Text>}
            />
          ))}
        </View>
      ))}
      <Acao mais href={{ pathname: '/dinheiro/gasto/[id]', params: { id: 'nova' } }}>
        Novo gasto
      </Acao>
    </Tela>
  );
}
