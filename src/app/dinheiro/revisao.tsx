/* Rever o mês (frente 04): o mês que fechou numa tela (entrou, saiu, guardou, sobrou), os limites que passaram e sobraram e a virada:
   o limite que passou sobe para perto do real (de 50 em 50, até 1,5 vez) e os que sobraram cobrem a diferença; o total não muda.
   "Usar estes limites" grava com Desfazer; rever marca o mês como visto (a chamada some da tela do Dinheiro). */
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Acao, Botao, Frase, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { Linha, Nota, Pronta, useDesfazer } from '../../blocos/dinheiro/pecas';
import * as D from '../../blocos/dinheiro/regras';

export default function RevisaoPronta() {
  return <Pronta>{() => <Revisao />}</Pronta>;
}

function Revisao() {
  const f04 = useLoja04();
  const dia = hoje();
  const agora = D.mesDe(dia);
  const mes = D.somarMeses(agora, -1);
  const { avisar, aviso } = useDesfazer();
  const entrou = D.rendaDoMes(f04, mes);
  const saiu = D.soma(D.saiuPorTipo(f04, mes));
  const guardou = D.guardadoNoMes(f04, mes);
  const dividas = D.pagoEmDividas(f04, mes);
  const sobra = entrou - saiu - guardou;
  const porTipo = D.saiuPorTipo(f04, mes);
  const lims = (Object.entries(f04.plano.limites) as [D.TipoGasto, number][]).map(([k, v]) => ({ k, v, saiu: porTipo[k] ?? 0 }));
  const novos = D.virada(f04, mes);
  const muda = lims.filter(l => novos[l.k] !== l.v);
  const marcarVisto = () => f04.mudarPlano(p => ({ ...p, revistos: [...new Set([...p.revistos, mes])] }));

  return (
    <View className="flex-1">
      <Tela voltar="/dinheiro" estreito>
        <Titulo sobre="Dinheiro">{`Rever ${D.nomeDoMes(mes)}`}</Titulo>
        <Frase>
          {!entrou && !saiu ? (
            `Nada anotado em ${D.nomeDoMes(mes)}.`
          ) : !entrou ? (
            `${D.nomeDoMes(mes).replace(/^./, s => s.toUpperCase())} fechou com ${D.reais(saiu)} de gastos.`
          ) : sobra >= 0 ? (
            <>
              {D.nomeDoMes(mes).replace(/^./, s => s.toUpperCase())} fechou com <Marca>{D.reais(sobra)}</Marca> sobrando.
            </>
          ) : (
            `${D.nomeDoMes(mes).replace(/^./, s => s.toUpperCase())} fechou ${D.reais(-sobra)} acima do que entrou. Acontece; dá para ajustar.`
          )}
        </Frase>
        <Linha texto="Entrou" valor={D.reais(entrou)} />
        <Linha texto="Saiu" valor={D.reais(saiu)} />
        {guardou ? <Linha texto="Guardou" valor={D.reais(guardou)} /> : null}
        {dividas ? <Linha texto="Pagou de dívidas" valor={D.reais(dividas)} /> : null}

        {lims.length ? (
          <>
            <Secao>Limites</Secao>
            {lims.map(l => (
              <Linha key={l.k} texto={D.nomeDoTipo(l.k)} valor={l.saiu > l.v ? `passou ${D.reais(l.saiu - l.v)}` : `sobrou ${D.reais(l.v - l.saiu)}`} perigo={l.saiu > l.v} />
            ))}
          </>
        ) : null}

        {muda.length ? (
          <>
            <Secao>{`Para ${D.nomeDoMes(agora)}`}</Secao>
            {muda.map(l => (
              <Linha key={l.k} texto={D.nomeDoTipo(l.k)} valor={`${D.reais(l.v)} → ${D.reais(novos[l.k] ?? 0)}`} />
            ))}
            <Nota>O que passou sobe para perto do real e o que sobrou cobre a diferença. O total continua o mesmo.</Nota>
            <View className="mt-2">
              <Botao onPress={() => {
                const antes = f04.mudarPlano(p => ({ ...p, limites: { ...p.limites, ...novos }, revistos: [...new Set([...p.revistos, mes])] }));
                avisar('Limites ajustados', () => f04.mudarPlano(() => antes));
              }}>Usar estes limites</Botao>
            </View>
            <Acao onPress={() => (marcarVisto(), router.back())}>Manter como estão</Acao>
          </>
        ) : (
          <View className="mt-6">
            {!lims.length && entrou ? <Acao href="/dinheiro/plano">Pôr limites para o próximo mês</Acao> : null}
            <Acao onPress={() => (marcarVisto(), router.back())}>Pronto, mês revisto</Acao>
          </View>
        )}
        <Text className="h-4" />
      </Tela>
      {aviso}
    </View>
  );
}
