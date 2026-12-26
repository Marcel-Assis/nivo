/* Plano do mês (frente 04): a divisão da renda em Essencial, Desejos e Guardar (50/30/20 ou outra) e os limites por tipo de gasto.
   Cada grupo mostra quanto cabe pela renda e quanto já foi (o que saiu mais o que falta pagar). O limite sugerido é a média dos meses
   fechados com gasto, de 50 em 50. Tudo muda depois e tem Desfazer. */
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Escolha, Frase, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { Barra, CampoValor, Linha, Nota, Pronta, useDesfazer } from '../../blocos/dinheiro/pecas';
import * as D from '../../blocos/dinheiro/regras';

const DIVISOES: [D.Divisao, string][] = [
  [{ necessidades: 50, desejos: 30, guardar: 20 }, '50/30/20, o mais usado'],
  [{ necessidades: 60, desejos: 30, guardar: 10 }, '60/30/10, quando as contas pesam'],
  [{ necessidades: 70, desejos: 20, guardar: 10 }, '70/20/10, mês apertado'],
  [{ necessidades: 50, desejos: 20, guardar: 30 }, '50/20/30, para guardar mais'],
];
const igual = (a: D.Divisao, b: D.Divisao) => a.necessidades === b.necessidades && a.desejos === b.desejos && a.guardar === b.guardar;

export default function PlanoPronto() {
  return <Pronta>{() => <Plano />}</Pronta>;
}

function Plano() {
  const f04 = useLoja04();
  const dia = hoje();
  const mes = D.mesDe(dia);
  const { renda, teto, usado } = D.planoDoMes(f04, mes, dia);
  const [editando, setEditando] = useState<D.TipoGasto | null>(null);
  const { avisar, aviso } = useDesfazer();
  const saiu = D.previstoPorTipo(f04, mes);
  const tipos = D.TIPOS_DE_GASTO.filter(t => t.k !== 'dividas');
  const sugeridos = Object.fromEntries(tipos.map(t => [t.k, D.limiteSugerido(f04, t.k, mes)]).filter(([, v]) => v)) as Partial<Record<D.TipoGasto, number>>;
  const mudarLimite = (k: D.TipoGasto, v: number | null) =>
    f04.mudarPlano(p => {
      const limites = { ...p.limites };
      if (v) limites[k] = v;
      else delete limites[k];
      return { ...p, limites };
    });

  return (
    <View className="flex-1">
      <Tela voltar="/dinheiro" estreito>
        <Titulo sobre={`Dinheiro · ${D.nomeDoMes(mes)}`}>Plano do mês</Titulo>
        <Frase>
          {renda ? (
            <>
              Com <Marca>{D.reais(renda)}</Marca> entrando, cada real tem um lugar.
            </>
          ) : (
            'Anote o que entra para dividir o mês.'
          )}
        </Frase>
        {!renda ? <Acao href="/dinheiro/renda">Anotar o que entra</Acao> : null}

        {renda ? (
          (Object.keys(teto) as D.Grupo[]).map(g => (
            <View key={g}>
              <Linha texto={`${D.NOME_GRUPO[g]} · ${f04.plano.divisao[g]}%`} valor={`${D.reais(usado[g])} de ${D.reais(teto[g])}`} perigo={usado[g] > teto[g]} />
              <Barra parte={usado[g]} total={teto[g]} />
            </View>
          ))
        ) : null}
        <Nota>Essencial: moradia, contas, mercado, transporte, saúde e estudo. Desejos: comer fora, lazer, compras e assinaturas. Guardar: o que vai para os objetivos e para as dívidas.</Nota>

        <Secao>Divisão</Secao>
        <View accessibilityRole="radiogroup">
          {DIVISOES.map(([dv, nome]) => (
            <Escolha key={nome} ativa={igual(dv, f04.plano.divisao)} onPress={() => {
              const antes = f04.mudarPlano(p => ({ ...p, divisao: dv }));
              avisar(`Divisão ${dv.necessidades}/${dv.desejos}/${dv.guardar}`, () => f04.mudarPlano(() => antes));
            }}>
              {nome}
            </Escolha>
          ))}
        </View>

        <Secao>Limites por tipo</Secao>
        <Nota>Um teto para o que costuma escapar. Passou, o Nivo avisa no mês, sem bronca.</Nota>
        {tipos.map(t => {
          const lim = f04.plano.limites[t.k];
          const sug = sugeridos[t.k];
          if (!lim && !sug && editando !== t.k) return null;
          return (
            <View key={t.k}>
              <Linha
                texto={t.nome}
                valor={lim ? `${D.reais(saiu[t.k] ?? 0)} de ${D.reais(lim)}` : sug ? `sugerido ${D.reais(sug)}` : 'sem limite'}
                perigo={!!lim && (saiu[t.k] ?? 0) > lim}
                onPress={() => setEditando(editando === t.k ? null : t.k)}
              />
              {lim ? <Barra parte={saiu[t.k] ?? 0} total={lim} /> : null}
              {editando === t.k ? <CampoValor rotulo={`Limite de ${t.nome.toLowerCase()} por mês (vazio tira)`} valor={lim ?? sug ?? null} vazioPode onValor={v => mudarLimite(t.k, v)} autoFocus /> : null}
            </View>
          );
        })}
        {Object.keys(sugeridos).some(k => !f04.plano.limites[k as D.TipoGasto]) ? (
          <Acao destaque onPress={() => {
            const antes = f04.mudarPlano(p => ({ ...p, limites: { ...sugeridos, ...p.limites } }));
            avisar('Limites sugeridos postos', () => f04.mudarPlano(() => antes));
          }}>Usar os limites sugeridos</Acao>
        ) : null}
        <Text className="mb-1 mt-4 text-[15px] text-apagado">Pôr limite em outro tipo</Text>
        <View className="flex-row flex-wrap gap-x-4">
          {tipos.filter(t => !f04.plano.limites[t.k] && !sugeridos[t.k]).map(t => (
            <Acao key={t.k} mais onPress={() => setEditando(t.k)}>{t.nome}</Acao>
          ))}
        </View>
      </Tela>
      {aviso}
    </View>
  );
}
