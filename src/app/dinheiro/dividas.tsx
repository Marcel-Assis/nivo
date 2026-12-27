/* Dívidas (frente 04): quanto falta, em que ordem pagar e a data de ficar livre. Mês a mês cada dívida cresce pelos juros; pagam-se
   as mínimas de todas e o resto do valor por mês vai para a primeira da ordem; quando uma acaba, o dela passa para a próxima.
   O valor por mês e a ordem ficam no plano da pessoa e são os mesmos em toda tela. Sem o Nivo: tudo por regra. */
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { Acao, Escolha, Frase, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { Linha, Nota, Pronta, useDesfazer } from '../../blocos/dinheiro/pecas';
import * as D from '../../blocos/dinheiro/regras';
import { COR } from '../../tema/cores';

const curtoMes = (mes: string | null) => (mes ? `${D.nomeDoMes(mes).slice(0, 3)} ${mes.slice(0, 4)}` : '');

export default function DividasPronta() {
  return <Pronta>{() => <Dividas />}</Pronta>;
}

function Dividas() {
  const f04 = useLoja04();
  const dia = hoje();
  const mes = D.mesDe(dia);
  const { avisar, aviso } = useDesfazer();
  const vivas = D.ordenar(f04.dividas, f04.plano.ordem);
  const quitadas = f04.dividas.filter(x => D.saldoDa(x) === 0);
  const minimas = D.somaDasMinimas(f04.dividas);
  const porMes = D.porMesDe(f04);
  const pausado = f04.plano.pausa === mes;
  const s = D.simular(f04.dividas, porMes, f04.plano.ordem, pausado);
  const soMinimas = D.simular(f04.dividas, minimas, f04.plano.ordem);
  const total = vivas.reduce((t, x) => t + D.saldoDa(x), 0);

  /* as dívidas vistas com saldo: só elas abrem o momento "quitei" depois */
  useEffect(() => {
    const novas = vivas.map(x => x.id).filter(id => !f04.plano.abertas.includes(id));
    if (novas.length) f04.mudarPlano(p => ({ ...p, abertas: [...p.abertas, ...novas] }));
  }, [vivas.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const passo = (n: number) => {
    const v = Math.max(minimas, porMes + n * 5000);
    f04.mudarPlano(p => ({ ...p, porMes: v }));
  };

  return (
    <View className="flex-1">
      <Tela voltar="/dinheiro" estreito>
        <Titulo sobre="Dinheiro">Dívidas</Titulo>
        {vivas.length ? (
          <>
            <Frase>
              {s.meses == null ? (
                'Com esse valor por mês, os juros não deixam a dívida acabar.'
              ) : (
                <>
                  Livre das dívidas em <Marca>{`${D.nomeDoMes(D.mesLivre(mes, s.meses)!)} de ${D.mesLivre(mes, s.meses)!.slice(0, 4)}`}</Marca>.
                </>
              )}
            </Frase>
            <Text className="-mt-3 mb-2 text-[17px] leading-6 text-apagado">
              {`Faltam ${D.reais(total)}.`}
              {s.meses != null && s.juros ? ` Até lá, uns ${D.reais(s.juros)} de juros.` : ''}
              {s.meses != null && soMinimas.meses != null && soMinimas.meses > s.meses ? ` Só com as mínimas, levaria ${soMinimas.meses - s.meses} meses a mais.` : ''}
            </Text>

            <Secao>Quanto vai por mês</Secao>
            <View className="flex-row items-center gap-2">
              <Pressable onPress={() => passo(-1)} accessibilityRole="button" accessibilityLabel="Menos 50 reais" className="min-h-toque min-w-toque items-center justify-center rounded-full bg-fraco active:opacity-70">
                <Minus size={20} color={COR.texto} />
              </Pressable>
              <Text className="min-w-[130px] text-center font-titulo text-[26px] font-semibold text-texto">{D.reais(porMes)}</Text>
              <Pressable onPress={() => passo(1)} accessibilityRole="button" accessibilityLabel="Mais 50 reais" className="min-h-toque min-w-toque items-center justify-center rounded-full bg-fraco active:opacity-70">
                <Plus size={20} color={COR.texto} />
              </Pressable>
            </View>
            <Nota>{`As mínimas somam ${D.reais(minimas)}. O que passa disso vai para a primeira da lista.`}</Nota>
            {pausado ? (
              <>
                <Nota>{`O extra está pausado em ${D.nomeDoMes(mes)} por causa do imprevisto: a data andou 1 mês.`}</Nota>
                <Acao onPress={() => {
                  const antes = f04.mudarPlano(p => ({ ...p, pausa: null }));
                  avisar('O extra voltou', () => f04.mudarPlano(() => antes));
                }}>Voltar o extra</Acao>
              </>
            ) : null}

            <Secao>Ordem</Secao>
            <View accessibilityRole="radiogroup">
              <Escolha ativa={f04.plano.ordem === 'juros'} onPress={() => f04.mudarPlano(p => ({ ...p, ordem: 'juros' }))}>Juros mais altos primeiro</Escolha>
              <Escolha ativa={f04.plano.ordem === 'menor'} onPress={() => f04.mudarPlano(p => ({ ...p, ordem: 'menor' }))}>A menor primeiro</Escolha>
            </View>
            <Nota>{f04.plano.ordem === 'juros' ? 'Paga menos juros no total.' : 'Uma acaba logo, e isso dá fôlego para seguir.'}</Nota>

            <Secao>Na ordem: quanto falta e quando acaba</Secao>
            {vivas.map((x, i) => (
              <Linha
                key={x.id}
                texto={`${i + 1}. ${x.nome}`}
                valor={D.nuncaAcaba(x) && i > 0 && s.meses == null ? `${D.reais(D.saldoDa(x))} · não acaba` : `${D.reais(D.saldoDa(x))}${s.quando[x.id] ? ` · ${curtoMes(D.mesLivre(mes, s.quando[x.id]))}` : ''}`}
                href={`/dinheiro/divida/${x.id}`}
              />
            ))}
            {vivas.filter(D.nuncaAcaba).map(x => (
              <Nota key={x.id}>{`${x.nome}: os juros do mês (${D.reais(Math.round((D.saldoDa(x) * (x.juros ?? 0)) / 100))}) já comem a mínima. Pagando só ela, não acaba nunca.`}</Nota>
            ))}
          </>
        ) : (
          <Frase>{quitadas.length ? <>Nenhuma dívida. <Marca>Livre.</Marca></> : 'Nenhuma dívida anotada.'}</Frase>
        )}
        <Acao mais href="/dinheiro/divida/nova">
          Nova dívida
        </Acao>

        {quitadas.length ? (
          <>
            <Secao>Quitadas</Secao>
            {quitadas.map(x => (
              <Linha key={x.id} texto={x.nome} valor="quitada!" destaque href={`/dinheiro/divida/${x.id}`} />
            ))}
          </>
        ) : null}
      </Tela>
      {aviso}
    </View>
  );
}
