/* Dinheiro (frente 04), no Caderno: o mês numa tela. A frase grande responde "quanto falta pagar?" (o número principal, como no
   Homya), com o que entrou, saiu e sobra embaixo. Depois: o próximo passo do caminho, as contas do mês (marcar = pagar, com Desfazer),
   os últimos gastos, os limites, o guardar, as dívidas e as outras páginas. Tudo funciona sem o Nivo. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, CampoIA, Ficha, Frase, Item, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { curto, hoje } from '../../dados/datas';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { Barra, Linha, Mes, Pronta, useDesfazer } from '../../blocos/dinheiro/pecas';
import * as D from '../../blocos/dinheiro/regras';

export default function DinheiroPronto() {
  return <Pronta voltar="/">{() => <Dinheiro />}</Pronta>;
}

function Dinheiro() {
  const f04 = useLoja04();
  const { area } = useLocalSearchParams<{ area?: string }>();
  const dia = hoje();
  const agora = D.mesDe(dia);
  const [mes, setMes] = useState(agora);
  const [verPagas, setVerPagas] = useState(false);
  const { avisar, aviso } = useDesfazer();

  useEffect(() => f04.reler(), []); // eslint-disable-line react-hooks/exhaustive-deps

  /* veio de uma área e o dinheiro ainda não tem área: o bloco Dinheiro passa a aparecer nela */
  useEffect(() => {
    if (area && !f04.plano.area) f04.mudarPlano(p => ({ ...p, area }));
  }, [area]); // eslint-disable-line react-hooks/exhaustive-deps

  const r = D.resumoDoMes(f04, mes, dia);
  const contas = D.contasDoMes(f04, mes);
  const antes = mes === agora ? D.atrasadas(f04, dia).filter(x => x.mes < mes) : [];
  const aPagar = [...antes, ...contas.filter(x => x.pago == null && !x.deixada)];
  const pagas = contas.filter(x => x.pago != null || x.deixada);
  const lista = verPagas || !aPagar.length ? pagas : aPagar;
  const gastos = D.gastosDoMes(f04.gastos, mes);
  const limites = D.limitesDoMes(f04, mes);
  const vivas = D.abertas(f04.dividas);
  const passo = mes === agora ? D.proximoPasso(f04, dia) : null;
  const quitei = D.paraQuitei(f04);
  const mesPassado = D.somarMeses(agora, -1);
  const rever = mes === agora && Number(dia.slice(8)) <= 7 && !f04.plano.revistos.includes(mesPassado) &&
    (D.gastosDoMes(f04.gastos, mesPassado).length > 0 || D.contasDoMes(f04, mesPassado).some(x => x.pago != null));
  const vazio = !f04.contas.length && !f04.gastos.length && !f04.fontes.length && !f04.entradas.length && !f04.dividas.length && !f04.objetivos.length;

  const pagar = (x: D.ContaDoMes) => {
    if (x.pago != null || !D.pagaNumToque(x)) return router.push({ pathname: '/dinheiro/conta/[id]', params: { id: x.conta.id, mes: x.mes } });
    const antes = f04.gravar('contas', D.pagar(x.conta, x.mes, x.valor!, dia));
    avisar(`${x.conta.nome} paga`, () => antes && f04.gravar('contas', antes));
  };

  return (
    <View className="flex-1">
      <Tela voltar="/" estreito>
        <CampoIA texto={vazio ? 'Me ajude a organizar meu dinheiro…' : 'Quanto posso gastar até o fim do mês?'} area={f04.plano.area ?? undefined} />
        <Mes mes={mes} hojeMes={agora} onMes={setMes} />
        <Titulo>Dinheiro</Titulo>

        {vazio ? (
          <>
            <Frase>Para onde vai o seu dinheiro?</Frase>
            <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">
              Anote o que entra e as contas de todo mês. O Nivo mostra quanto falta pagar e quanto sobra, e as contas do dia aparecem no Hoje.
            </Text>
            <Acao href="/dinheiro/renda" destaque>
              Anotar o que entra
            </Acao>
            <Acao mais href={{ pathname: '/dinheiro/conta/[id]', params: { id: 'nova' } }}>
              Nova conta
            </Acao>
            <Acao mais href={{ pathname: '/dinheiro/gasto/[id]', params: { id: 'nova' } }}>
              Novo gasto
            </Acao>
          </>
        ) : (
          <>
            <Frase>
              {r.falta.contas.length ? (
                <>
                  Falta pagar <Marca>{D.reais(r.falta.total)}</Marca>
                  {r.falta.semValor ? ` e ${r.falta.semValor === 1 ? '1 conta' : `${r.falta.semValor} contas`} sem valor` : ''} em {D.nomeDoMes(mes)}.
                </>
              ) : (
                <>
                  Tudo pago em {D.nomeDoMes(mes)}. <Marca>Em dia.</Marca>
                </>
              )}
            </Frase>
            <Text className="-mt-3 mb-2 text-[17px] leading-6 text-apagado">
              {r.renda ? `Entra ${D.reais(r.renda)} · ` : ''}saiu {D.reais(r.saiu)}
              {r.renda ? ` · ${r.sobra >= 0 ? `sobram ${D.reais(r.sobra)}` : `faltam ${D.reais(-r.sobra)}`}` : ''}
            </Text>
            {!r.renda ? <Acao href="/dinheiro/renda">Anotar o que entra</Acao> : null}

            {quitei.length ? <Acao href={{ pathname: '/dinheiro/quitei', params: { id: quitei[0].id } }} destaque>{`Você quitou ${quitei[0].nome}`}</Acao> : null}
            {rever ? <Acao href="/dinheiro/revisao" destaque>{`Rever ${D.nomeDoMes(mesPassado)}`}</Acao> : null}

            {passo ? (
              <>
                <Secao>{`Seu próximo passo · ${passo.etapa} de 4`}</Secao>
                <Acao href={passo.href as never}>{passo.texto}</Acao>
              </>
            ) : null}

            <Secao>Contas</Secao>
            {aPagar.length && pagas.length ? (
              <View className="flex-row gap-x-4" accessibilityRole="tablist">
                <Ficha ativa={!verPagas} onPress={() => setVerPagas(false)}>{`A pagar ${aPagar.length}`}</Ficha>
                <Ficha ativa={verPagas} onPress={() => setVerPagas(true)}>{`Pagas ${pagas.length}`}</Ficha>
              </View>
            ) : null}
            {lista.map(x => (
              <Item
                key={`${x.conta.id}:${x.mes}`}
                titulo={x.conta.nome}
                detalhe={detalheDaConta(x, dia, mes)}
                feito={x.pago != null || x.deixada}
                onAbrir={() => router.push({ pathname: '/dinheiro/conta/[id]', params: { id: x.conta.id, mes: x.mes } })}
                onMarcar={x.deixada ? undefined : () => pagar(x)}
              />
            ))}
            {!contas.length && !antes.length ? <Text className="py-1.5 text-[17px] text-apagado">Nenhuma conta neste mês.</Text> : null}
            <Acao mais href={{ pathname: '/dinheiro/conta/[id]', params: { id: 'nova', mes } }}>
              Nova conta
            </Acao>

            <Secao>Gastos</Secao>
            {gastos.slice(0, 5).map(g => (
              <Item
                key={g.id}
                titulo={g.nome}
                detalhe={`${curto(g.dia)} · ${D.nomeDoTipo(g.tipo)}${g.forma === 'cartao' ? ' · cartão' : ''}`}
                onAbrir={() => router.push({ pathname: '/dinheiro/gasto/[id]', params: { id: g.id } })}
                direita={<Text className="text-[17px] text-texto">{D.reais(g.valor)}</Text>}
              />
            ))}
            {!gastos.length ? <Text className="py-1.5 text-[17px] text-apagado">Nenhum gasto anotado neste mês.</Text> : null}
            {gastos.length > 5 ? <Acao href={{ pathname: '/dinheiro/gastos', params: { mes } }}>{`Ver os ${gastos.length} gastos`}</Acao> : null}
            <Acao mais href={{ pathname: '/dinheiro/gasto/[id]', params: { id: 'nova' } }}>
              Novo gasto
            </Acao>

            {limites.length ? (
              <>
                <Secao>Limites do mês</Secao>
                {limites.map(l => (
                  <View key={l.tipo}>
                    <Linha texto={D.nomeDoTipo(l.tipo)} valor={l.resta >= 0 ? `sobram ${D.reais(l.resta)}` : `passou ${D.reais(-l.resta)}`} perigo={l.resta < 0} href="/dinheiro/plano" />
                    <Barra parte={l.saiu} total={l.limite} />
                  </View>
                ))}
              </>
            ) : null}

            <Secao>Guardar</Secao>
            {f04.objetivos.map(o => (
              <Linha key={o.id} texto={o.nome} valor={D.guardadoEm(o) >= o.alvo ? 'batido!' : `${D.reais(D.guardadoEm(o))} de ${D.reais(o.alvo)}`} destaque={D.guardadoEm(o) >= o.alvo} href={`/dinheiro/objetivo/${o.id}`} />
            ))}
            <Acao mais href="/dinheiro/objetivo/nova">
              {f04.objetivos.length ? 'Novo objetivo' : 'Guardar para algo'}
            </Acao>

            {vivas.length ? (
              <>
                <Secao>Dívidas</Secao>
                <Linha
                  texto={vivas.length === 1 ? vivas[0].nome : `${vivas.length} dívidas`}
                  valor={`faltam ${D.reais(vivas.reduce((s, x) => s + D.saldoDa(x), 0))}`}
                  href="/dinheiro/dividas"
                />
              </>
            ) : null}

            <Secao>Mais</Secao>
            <Linha texto="O que entra" valor={r.renda ? D.reais(r.renda) : undefined} href="/dinheiro/renda" />
            <Linha texto="Plano do mês e limites" valor={`${f04.plano.divisao.necessidades}/${f04.plano.divisao.desejos}/${f04.plano.divisao.guardar}`} href="/dinheiro/plano" />
            <Linha texto="Para onde foi" href={{ pathname: '/dinheiro/analises', params: { mes } }} />
            <Linha texto="Dívidas" valor={vivas.length ? undefined : 'nenhuma'} href="/dinheiro/dividas" />
            <Linha texto="Compras parceladas" valor={String(D.comprasParceladas(f04.gastos, dia).length || '')} href="/dinheiro/parcelas" />
            <Linha texto="Deu um imprevisto" href="/dinheiro/imprevisto" />
            <Linha texto={`Rever ${D.nomeDoMes(mesPassado)}`} href="/dinheiro/revisao" />
          </>
        )}
      </Tela>
      {aviso}
    </View>
  );
}

/* "vence dia 10 · R$ 120", "atrasada desde 10 nov · R$ 80", "paga 8 dez · R$ 120", "3/10 · vence dia 5" */
function detalheDaConta(x: D.ContaDoMes, dia: string, mes: string) {
  const estado = x.mes < mes ? `atrasada desde ${curto(x.vence)}` : x.pago != null ? `paga${'dia' in (x.conta.pagos[x.mes] ?? {}) ? ` ${curto((x.conta.pagos[x.mes] as { dia: string }).dia)}` : ''}` : D.estadoDaConta(x, dia);
  const valor = x.valor != null ? D.reais(x.valor) : 'anote o valor';
  return [x.parcela, estado, valor].filter(Boolean).join(' · ');
}
