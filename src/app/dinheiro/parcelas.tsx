/* Compras parceladas (frente 04): cada compra em vezes, quantas já foram e quanto ainda falta, com a próxima parcela. */
import { router } from 'expo-router';
import { Text } from 'react-native';
import { Acao, Frase, Item, Marca, Tela, Titulo } from '../../components/ui';
import { curto, hoje } from '../../dados/datas';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { Nota, Pronta } from '../../blocos/dinheiro/pecas';
import * as D from '../../blocos/dinheiro/regras';

export default function ParcelasPronta() {
  return <Pronta>{() => <Parcelas />}</Pronta>;
}

function Parcelas() {
  const f04 = useLoja04();
  const dia = hoje();
  const compras = D.comprasParceladas(f04.gastos, dia);
  const falta = compras.reduce((s, c) => s + c.falta, 0);
  const proximoMes = D.somarMeses(D.mesDe(dia), 1);
  const noProximo = compras.flatMap(c => c.parcelas).filter(p => D.mesDe(p.dia) === proximoMes).reduce((s, p) => s + p.valor, 0);
  return (
    <Tela voltar="/dinheiro" estreito>
      <Titulo sobre="Dinheiro">Compras parceladas</Titulo>
      <Frase>
        {compras.length ? (
          <>
            Ainda faltam <Marca>{D.reais(falta)}</Marca> em parcelas.
          </>
        ) : (
          'Nenhuma compra em vezes.'
        )}
      </Frase>
      {noProximo ? <Text className="-mt-3 mb-2 text-[17px] leading-6 text-apagado">{`Em ${D.nomeDoMes(proximoMes)}, ${D.reais(noProximo)} já estão comprometidos.`}</Text> : null}
      {compras.map(c => (
        <Item
          key={c.grupo}
          titulo={c.nome}
          detalhe={`${c.pagas} de ${c.n} · próxima ${c.proxima ? curto(c.proxima) : ''}`}
          onAbrir={() => router.push({ pathname: '/dinheiro/gasto/[id]', params: { id: c.parcelas.find(p => p.dia > dia)?.id ?? c.parcelas[0].id } })}
          direita={<Text className="text-[17px] text-texto">{`faltam ${D.reais(c.falta)}`}</Text>}
        />
      ))}
      <Nota>Para parcelar, anote o gasto no cartão e escolha em quantas vezes. Cada parcela cai na fatura do mês dela.</Nota>
      <Acao mais href={{ pathname: '/dinheiro/gasto/[id]', params: { id: 'nova' } }}>
        Novo gasto
      </Acao>
    </Tela>
  );
}
