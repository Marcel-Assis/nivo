/* Conta (frente 04), no Caderno: o quê → quanto (vazio = varia) → vence dia → repete → tipo. Nova (id "nova") tem o botão cheio
   no fim; a que existe grava a cada mudança e mostra o mês dela: pagar (com o valor), desfazer, deixar sem pagar neste mês,
   encerrar e apagar (com Desfazer). Mudar o valor fixo vale deste mês em diante: os meses antes, ainda sem pagar, ficam como estavam. */
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Botao, Campo, Escolha, Ficha, Frase, Marca, Secao, Tela, Titulo } from '../../../components/ui';
import { curto, hoje } from '../../../dados/datas';
import { useLoja04 } from '../../../blocos/dinheiro/loja04';
import { CampoValor, Nota, Pronta, useDesfazer } from '../../../blocos/dinheiro/pecas';
import * as D from '../../../blocos/dinheiro/regras';

export default function ContaPronta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Pronta>{() => <ContaTela key={id} />}</Pronta>;
}

function ContaTela() {
  const { id, mes: mesParam } = useLocalSearchParams<{ id: string; mes?: string }>();
  const f04 = useLoja04();
  const dia = hoje();
  const agora = D.mesDe(dia);
  const mes = mesParam ?? agora;
  const salva = f04.contas.find(c => c.id === id);
  const nova = useRef(D.novaConta(mes, f04.plano.area));
  const [rascunho, setRascunho] = useState<D.Conta>(salva ?? nova.current);
  const c = salva ?? rascunho;
  const [erro, setErro] = useState('');
  const [diaTexto, setDiaTexto] = useState(String(c.dia));
  const [vezes, setVezes] = useState(typeof c.repete === 'object' ? String(c.repete.parcelas) : '10');
  const [valorPago, setValorPago] = useState<number | null>(null);
  const [apagada, setApagada] = useState<D.Conta | null>(null);
  const { avisar, aviso } = useDesfazer();

  const mudar = (n: D.Conta) => {
    const x = { ...n, atualizado: Date.now() };
    setRascunho(x);
    if (salva) f04.gravar('contas', x);
  };

  if (apagada)
    return (
      <View className="flex-1">
        <Tela voltar="/dinheiro" estreito>
          <Titulo>Conta apagada</Titulo>
          <Acao href="/dinheiro">Voltar ao dinheiro</Acao>
        </Tela>
        {aviso}
      </View>
    );
  if (id !== 'nova' && !salva)
    return (
      <Tela voltar="/dinheiro" estreito>
        <Titulo>Esta conta não existe mais</Titulo>
      </Tela>
    );

  const x = salva && D.valeNoMes(c, mes) ? D.contaNoMes(c, mes, f04.gastos) : null;
  const criar = () => {
    if (!c.nome.trim()) return setErro('Escreva o nome da conta, como "Aluguel" ou "Luz".');
    f04.gravar('contas', { ...c, nome: c.nome.trim(), atualizado: Date.now() });
    router.back();
  };
  const pagarAgora = () => {
    const v = valorPago ?? x?.valor;
    if (!x || v == null) return setErro('Escreva quanto veio para marcar como paga.');
    const antes = f04.gravar('contas', D.pagar(c, mes, v, dia));
    avisar(`${c.nome} paga`, () => antes && f04.gravar('contas', antes));
  };
  const lerDiaVence = (t: string) => {
    setDiaTexto(t);
    const n = Number(t);
    if (Number.isInteger(n) && n >= 1 && n <= 31) mudar({ ...c, dia: n });
  };
  const jeito = c.repete === 'mes' ? 'mes' : c.repete === 'uma' ? 'uma' : 'parcelas';

  return (
    <View className="flex-1">
      <Tela voltar="/dinheiro" estreito>
        <Titulo sobre="Dinheiro">{salva ? c.nome || 'Conta' : 'Nova conta'}</Titulo>

        {x ? (
          <>
            <Frase>
              {x.pago != null ? (
                <>
                  Paga: <Marca>{D.reais(x.pago)}</Marca> em {curto((c.pagos[mes] as { dia: string }).dia)}.
                </>
              ) : x.deixada ? (
                `Deixada sem pagar em ${D.nomeDoMes(mes)}.`
              ) : (
                <>
                  {D.estadoDaConta(x, dia).replace(/^./, s => s.toUpperCase())}
                  {x.valor != null ? <>: <Marca>{D.reais(x.valor)}</Marca></> : ', sem valor ainda'}.
                </>
              )}
            </Frase>
            {x.fatura ? <Nota>{`A fatura soma ${D.reais(x.fatura)} dos gastos no cartão que fecham nela.`}</Nota> : null}
            {x.pago == null && !x.deixada ? (
              <>
                {x.valor == null || c.tipo === 'cartao' ? <CampoValor rotulo={`Quanto veio em ${D.nomeDoMes(mes)}`} valor={x.valor} onValor={v => (setValorPago(v), setErro(''))} erro={erro} /> : null}
                <Acao destaque onPress={pagarAgora}>{`Paguei${valorPago ?? x.valor ? ` ${D.reais((valorPago ?? x.valor)!)}` : ''}`}</Acao>
                <Acao onPress={() => {
                  const antes = f04.gravar('contas', D.deixarNoMes(c, mes));
                  avisar(`Deixada sem pagar em ${D.nomeDoMes(mes)}`, () => antes && f04.gravar('contas', antes));
                }}>Deixar sem pagar neste mês</Acao>
                <Nota>A atrasada segue lembrando até ser paga. Deixar sem pagar para de lembrar só deste mês.</Nota>
              </>
            ) : (
              <Acao onPress={() => {
                const antes = f04.gravar('contas', D.desfazerPagamento(c, mes));
                avisar('Voltou a ficar a pagar', () => antes && f04.gravar('contas', antes));
              }}>{x.pago != null ? 'Não paguei ainda' : 'Voltar a lembrar'}</Acao>
            )}
            <Secao>A conta</Secao>
          </>
        ) : null}

        <Campo rotulo="O quê" value={c.nome} onChangeText={t => (mudar({ ...c, nome: t, tipo: salva ? c.tipo : D.tipoPeloNome(t) }), setErro(''))} placeholder="Aluguel" maxLength={80} autoFocus={!salva} erro={!x ? erro : undefined} />
        <CampoValor
          rotulo={salva ? `Quanto é (de ${D.nomeDoMes(agora)} em diante)` : 'Quanto é'}
          valor={c.valor}
          vazioPode
          placeholder="Deixe vazio se muda todo mês"
          onValor={v => mudar(salva ? D.mudarValor(c, v, agora) : { ...c, valor: v })}
        />
        <Campo rotulo="Vence no dia" value={diaTexto} onChangeText={lerDiaVence} keyboardType="number-pad" maxLength={2} placeholder="10" erro={diaTexto && !(Number(diaTexto) >= 1 && Number(diaTexto) <= 31) ? 'Escreva um dia de 1 a 31.' : undefined} />

        <Secao>Repete</Secao>
        <View accessibilityRole="radiogroup">
          <Escolha ativa={jeito === 'mes'} onPress={() => mudar({ ...c, repete: 'mes' })}>Todo mês</Escolha>
          <Escolha ativa={jeito === 'uma'} onPress={() => mudar({ ...c, repete: 'uma' })}>Só uma vez</Escolha>
          <Escolha ativa={jeito === 'parcelas'} onPress={() => mudar({ ...c, repete: { parcelas: Number(vezes) || 10 } })}>
            {jeito === 'parcelas' ? `Em ${typeof c.repete === 'object' ? c.repete.parcelas : vezes} parcelas` : 'Em parcelas'}
          </Escolha>
        </View>
        {jeito === 'parcelas' ? (
          <Campo rotulo="Quantas parcelas" value={vezes} keyboardType="number-pad" maxLength={3} onChangeText={t => {
            setVezes(t);
            const n = Number(t);
            if (Number.isInteger(n) && n >= 2 && n <= 120) mudar({ ...c, repete: { parcelas: n } });
          }} erro={vezes && !(Number(vezes) >= 2 && Number(vezes) <= 120) ? 'De 2 a 120 parcelas.' : undefined} />
        ) : null}

        <Secao>Tipo</Secao>
        <View className="flex-row flex-wrap gap-x-4" accessibilityRole="radiogroup">
          {D.TIPOS.map(t => (
            <Ficha key={t.k} ativa={c.tipo === t.k} onPress={() => mudar({ ...c, tipo: t.k })}>
              {t.nome}
            </Ficha>
          ))}
        </View>
        {c.tipo === 'cartao' ? (
          <>
            <Campo rotulo="A fatura fecha no dia (se souber)" value={c.fecha ? String(c.fecha) : ''} keyboardType="number-pad" maxLength={2} placeholder={`${Math.max(1, c.dia - 7)}`}
              onChangeText={t => mudar({ ...c, fecha: Number(t) >= 1 && Number(t) <= 31 ? Number(t) : null })} />
            <Nota>Os gastos que você anota no cartão somam na fatura do mês em que ela fecha. Sem o dia, o Nivo conta 7 dias antes do vencimento.</Nota>
          </>
        ) : null}

        {salva ? (
          <View className="mt-6">
            {!c.fim ? (
              <Acao onPress={() => {
                const antes = f04.gravar('contas', { ...c, fim: agora, atualizado: Date.now() });
                avisar(`${c.nome} não vem mais depois de ${D.nomeDoMes(agora)}`, () => antes && f04.gravar('contas', antes));
              }}>Não vem mais (encerrar)</Acao>
            ) : (
              <Acao onPress={() => mudar({ ...c, fim: null })}>Voltar a vir todo mês</Acao>
            )}
            <Acao onPress={() => {
              const antes = f04.apagar('contas', c.id);
              if (antes) setApagada(antes);
              avisar(`"${c.nome}" apagada`, () => (antes && f04.gravar('contas', antes), setApagada(null)));
            }}>Apagar a conta</Acao>
            <Text className="mt-1 text-[15px] text-apagado">Apagar tira também os meses já pagos. Para parar de vir, use Encerrar.</Text>
          </View>
        ) : (
          <View className="mt-6">
            <Botao onPress={criar}>Criar conta</Botao>
          </View>
        )}
      </Tela>
      {aviso}
    </View>
  );
}
