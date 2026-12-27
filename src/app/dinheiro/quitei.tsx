/* O momento "quitei" (frente 04): abre uma vez só, para a dívida que foi vista com saldo e chegou a zero. Diz quanto foi pago e para
   onde vai agora o dinheiro dela (a próxima dívida da ordem ou a reserva). Sem confete: uma frase grande e o próximo passo. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Botao, Frase, Marca, Tela, Titulo } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { Pronta } from '../../blocos/dinheiro/pecas';
import * as D from '../../blocos/dinheiro/regras';

export default function QuiteiPronto() {
  return <Pronta>{() => <Quitei />}</Pronta>;
}

function Quitei() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const f04 = useLoja04();
  const x = f04.dividas.find(d => d.id === id);
  useEffect(() => {
    if (x && !f04.plano.quitadasVistas.includes(x.id)) f04.mudarPlano(p => ({ ...p, quitadasVistas: [...p.quitadasVistas, x.id] }));
  }, [x?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!x) return <Tela voltar="/dinheiro" estreito><Titulo>Dívida não encontrada</Titulo></Tela>;
  const proxima = D.ordenar(f04.dividas, f04.plano.ordem)[0];
  const pago = x.pagamentos.reduce((s, p) => s + p.valor, 0);
  const meses = new Set(x.pagamentos.map(p => D.mesDe(p.dia))).size;
  const s = proxima ? D.simular(f04.dividas, D.porMesDe(f04), f04.plano.ordem) : null;
  const mes = D.mesDe(hoje());
  return (
    <Tela voltar="/dinheiro" estreito>
      <Titulo sobre="Dívidas">{x.nome}</Titulo>
      <Frase>
        Você quitou. <Marca>{x.nome} acabou.</Marca>
      </Frase>
      <Text className="-mt-3 mb-6 text-[17px] leading-6 text-apagado">
        {`Foram ${D.reais(pago)}${meses > 1 ? ` em ${meses} meses` : ''}. `}
        {proxima
          ? `O que ia para ela passa para ${proxima.nome}${s?.meses != null ? `, e você fica livre de tudo em ${D.nomeDoMes(D.mesLivre(mes, s.meses)!)} de ${D.mesLivre(mes, s.meses)!.slice(0, 4)}` : ''}.`
          : 'Era a última. Agora o que ia para dívidas pode virar a sua reserva.'}
      </Text>
      <View>
        <Botao onPress={() => router.replace(proxima ? '/dinheiro/dividas' : D.reservaDe(f04.objetivos) ? `/dinheiro/objetivo/${D.reservaDe(f04.objetivos)!.id}` : '/dinheiro/objetivo/reserva')}>
          {proxima ? 'Ver a próxima' : 'Começar a reserva'}
        </Botao>
      </View>
    </Tela>
  );
}
