/* Para onde foi (frente 04): só o que já saiu até hoje, sem previsão e sem o guardar (o guardar não é gasto). Por tipo, comparado
   com o mês anterior; as contas que mudaram (10% e R$ 5 contra a média dos 3 meses antes); o que parece assinatura; e os últimos
   6 meses. Tudo por regra, sem o Nivo. */
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Frase, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { Barra, Linha, Mes, Nota, Pronta } from '../../blocos/dinheiro/pecas';
import * as D from '../../blocos/dinheiro/regras';

export default function AnalisesPronta() {
  return <Pronta>{() => <Analises />}</Pronta>;
}

function Analises() {
  const f04 = useLoja04();
  const p = useLocalSearchParams<{ mes?: string }>();
  const dia = hoje();
  const agora = D.mesDe(dia);
  const [mes, setMes] = useState(p.mes ?? agora);
  const porTipo = D.saiuPorTipo(f04, mes, mes === agora ? dia : undefined);
  const total = D.soma(porTipo);
  const antes = D.soma(D.saiuPorTipo(f04, D.somarMeses(mes, -1), mes === agora ? D.diaNoMes(D.somarMeses(mes, -1), Number(dia.slice(8))) : undefined));
  const tipos = (Object.entries(porTipo) as [D.TipoGasto, number][]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const maior = tipos[0]?.[1] ?? 0;
  const mudaram = D.contasQueMudaram(f04, mes);
  const assin = D.assinaturas(f04, mes);
  const seis = [5, 4, 3, 2, 1, 0].map(n => D.somarMeses(mes, -n)).map(m => ({ m, v: D.soma(D.saiuPorTipo(f04, m)) }));
  const maiorMes = Math.max(...seis.map(x => x.v), 1);

  return (
    <Tela voltar="/dinheiro" estreito>
      <Mes mes={mes} hojeMes={agora} onMes={setMes} />
      <Titulo>Para onde foi</Titulo>
      <Frase>
        {total ? (
          <>
            Saiu <Marca>{D.reais(total)}</Marca> {mes === agora ? 'até hoje' : `em ${D.nomeDoMes(mes)}`}.
          </>
        ) : (
          'Nada saiu ainda neste mês.'
        )}
      </Frase>
      {total && antes ? (
        <Text className="-mt-3 mb-2 text-[17px] leading-6 text-apagado">
          {total === antes ? `Igual a ${D.nomeDoMes(D.somarMeses(mes, -1))}` : `${D.reais(Math.abs(total - antes))} a ${total > antes ? 'mais' : 'menos'} que ${D.nomeDoMes(D.somarMeses(mes, -1))}`}
          {mes === agora ? ' no mesmo dia.' : '.'}
        </Text>
      ) : null}

      {tipos.length ? <Secao>Por tipo</Secao> : null}
      {tipos.map(([k, v]) => (
        <View key={k}>
          <Linha texto={D.nomeDoTipo(k)} valor={`${D.reais(v)} · ${Math.round((v / total) * 100)}%`} />
          <Barra parte={v} total={maior} />
        </View>
      ))}

      {mudaram.length ? (
        <>
          <Secao>Contas que mudaram</Secao>
          {mudaram.map(c => (
            <Linha key={c.x.conta.id} texto={c.x.conta.nome} valor={`${c.dif > 0 ? '+' : '−'}${D.reais(Math.abs(c.dif)).replace('R$\u00a0', 'R$\u00a0')} da média`} perigo={c.dif > 0} />
          ))}
        </>
      ) : null}

      {assin.length ? (
        <>
          <Secao>Parece assinatura</Secao>
          {assin.map(a => (
            <Linha key={a.nome} texto={a.nome.replace(/^./, s => s.toUpperCase())} valor={`${D.reais(a.valor)} por mês`} />
          ))}
          <Nota>Aparece todo mês nos gastos. Se for fixa, vale virar uma conta, para entrar no que falta pagar.</Nota>
        </>
      ) : null}

      <Secao>Últimos 6 meses</Secao>
      {seis.map(x => (
        <View key={x.m}>
          <Linha texto={D.nomeDoMes(x.m).replace(/^./, s => s.toUpperCase())} valor={x.v ? D.reais(x.v) : '—'} destaque={x.m === mes} />
          <Barra parte={x.v} total={maiorMes} />
        </View>
      ))}
    </Tela>
  );
}
