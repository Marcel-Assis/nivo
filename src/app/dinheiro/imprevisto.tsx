/* Deu um imprevisto (frente 04): a pessoa diz quanto foi e o Nivo mostra de onde tirar sem virar dívida: primeiro até metade do que
   sobra nos limites dos desejos (do maior para o menor), depois a reserva, depois o extra das dívidas deste mês. As chaves começam
   ligadas só até cobrir. "Ajustar o mês" anota o gasto, baixa os limites, tira da reserva e pausa o extra; um Desfazer volta tudo. */
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Botao, Campo, Frase, Marca, Marcar, Tela, Titulo } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { CampoValor, Nota, Pronta, useDesfazer } from '../../blocos/dinheiro/pecas';
import * as D from '../../blocos/dinheiro/regras';

export default function ImprevistoPronto() {
  return <Pronta>{() => <Imprevisto />}</Pronta>;
}

const nomeFonte = (f: D.Fonte_) => (f.tipo === 'limite' ? `do limite de ${D.nomeDoTipo(f.k).toLowerCase()}` : f.tipo === 'reserva' ? 'da reserva' : 'do extra das dívidas deste mês');

function Imprevisto() {
  const f04 = useLoja04();
  const dia = hoje();
  const mes = D.mesDe(dia);
  const [nome, setNome] = useState('');
  const [valor, setValor] = useState<number | null>(null);
  const [desligadas, setDesligadas] = useState<Set<number>>(new Set());
  const [feito, setFeito] = useState(false);
  const { avisar, aviso } = useDesfazer();
  const prop = useMemo(() => (valor ? D.deOndeTirar(f04, valor, mes) : null), [valor, f04, mes]);
  const ligadas = prop ? prop.fontes.filter((_, i) => !desligadas.has(i)) : [];
  const cobre = ligadas.reduce((s, f) => s + f.valor, 0);

  const ajustar = () => {
    if (!valor) return;
    const gasto: D.Gasto = { ...D.novoGasto(dia, f04.plano.area), nome: nome.trim() || 'Imprevisto', valor, tipo: D.tipoPeloNome(nome) };
    const antesPlano = f04.plano;
    const reserva = D.reservaDe(f04.objetivos);
    const tirarReserva = ligadas.find(f => f.tipo === 'reserva');
    f04.gravar('gastos', gasto);
    f04.mudarPlano(p => {
      const limites = { ...p.limites };
      for (const f of ligadas) if (f.tipo === 'limite') limites[f.k] = Math.max(0, (limites[f.k] ?? 0) - f.valor);
      return { ...p, limites, pausa: ligadas.some(f => f.tipo === 'extra') ? mes : p.pausa };
    });
    const antesReserva = reserva && tirarReserva ? f04.gravar('objetivos', { ...reserva, lancamentos: [...reserva.lancamentos, { dia, valor: -tirarReserva.valor }], atualizado: Date.now() }) : undefined;
    setFeito(true);
    avisar('Mês ajustado', () => {
      f04.apagar('gastos', gasto.id);
      f04.mudarPlano(() => antesPlano);
      if (antesReserva) f04.gravar('objetivos', antesReserva);
      setFeito(false);
    });
  };

  return (
    <View className="flex-1">
      <Tela voltar="/dinheiro" estreito>
        <Titulo sobre="Dinheiro">Deu um imprevisto</Titulo>
        {feito ? (
          <>
            <Frase>
              Mês ajustado. <Marca>Respira.</Marca>
            </Frase>
            <Nota>O gasto foi anotado e os limites do mês já estão menores. Se mudar de ideia, use o Desfazer.</Nota>
            <Acao href="/dinheiro">Voltar ao dinheiro</Acao>
          </>
        ) : (
          <>
            <Frase>Acontece. Vamos ver de onde tirar sem virar dívida.</Frase>
            <Campo rotulo="O que foi" value={nome} onChangeText={setNome} placeholder="Conserto do celular" maxLength={60} />
            <CampoValor rotulo="Quanto" valor={valor} onValor={v => (setValor(v), setDesligadas(new Set()))} autoFocus />
            {prop ? (
              <>
                {prop.fontes.map((f, i) => (
                  <View key={i} className="min-h-[68px] flex-row items-center gap-3 py-3">
                    <View className="flex-1">
                      <Text className={`text-lg font-semibold ${desligadas.has(i) ? 'text-apagado' : 'text-texto'}`}>{`${D.reais(f.valor)} ${nomeFonte(f)}`}</Text>
                      <Text className="mt-0.5 text-[15px] text-apagado">
                        {f.tipo === 'limite' ? 'metade do que ainda sobra nele' : f.tipo === 'reserva' ? 'é para isso que ela existe' : 'as dívidas andam 1 mês'}
                      </Text>
                    </View>
                    <Marcar
                      feito={!desligadas.has(i)}
                      rotulo={`Usar ${D.reais(f.valor)} ${nomeFonte(f)}`}
                      onPress={() => setDesligadas(s => {
                        const n = new Set(s);
                        if (n.has(i)) n.delete(i);
                        else n.add(i);
                        return n;
                      })}
                    />
                  </View>
                ))}
                <Text className="mb-4 mt-2 text-[17px] leading-6 text-texto">
                  {cobre >= valor! ? (
                    <>
                      Cobre <Marca>tudo</Marca>.
                    </>
                  ) : (
                    `Cobre ${D.reais(cobre)} de ${D.reais(valor!)}. O resto sai da sobra do mês.`
                  )}
                </Text>
                {!prop.fontes.length ? <Nota>Sem limites com folga nem reserva: o valor sai da sobra do mês. Vale começar uma reserva depois.</Nota> : null}
                <Botao onPress={ajustar}>Ajustar o mês</Botao>
              </>
            ) : null}
          </>
        )}
      </Tela>
      {aviso}
    </View>
  );
}
