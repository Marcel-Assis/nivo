/* Uma dívida (frente 04): o que é, quanto falta e, se souber, os juros, a parcela mínima e o dia. A que existe mostra quanto falta,
   "Paguei" (abate) e os pagamentos; quando chega a zero, abre o momento "quitei". Juros, mínima e dia são opcionais: sem mínima,
   o Nivo conta 3% do que falta (pelo menos R$ 20). */
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Botao, Campo, Frase, Item, Marca, Secao, Tela, Titulo } from '../../../components/ui';
import { curto, hoje, novoId } from '../../../dados/datas';
import { useLoja04 } from '../../../blocos/dinheiro/loja04';
import { CampoValor, Nota, Pronta, useDesfazer } from '../../../blocos/dinheiro/pecas';
import * as D from '../../../blocos/dinheiro/regras';

const lerJuros = (t: string) => {
  const n = Number(t.replace(',', '.').replace('%', '').trim());
  return t.trim() && Number.isFinite(n) && n >= 0 && n <= 30 ? n : null;
};

export default function DividaPronta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Pronta voltar="/dinheiro/dividas">{() => <DividaTela key={id} id={id} />}</Pronta>;
}

function DividaTela({ id }: { id: string }) {
  const f04 = useLoja04();
  const dia = hoje();
  const salva = f04.dividas.find(x => x.id === id);
  const nova = useRef<D.Divida>({ id: novoId(), nome: '', saldo: 0, desde: dia, juros: null, minima: null, dia: null, pagamentos: [], atualizado: Date.now() });
  const [r, setR] = useState<D.Divida>(salva ?? nova.current);
  const x = salva ?? r;
  const [jurosTexto, setJurosTexto] = useState(x.juros != null ? String(x.juros).replace('.', ',') : '');
  const [pago, setPago] = useState<number | null>(x.minima ?? null);
  const [erro, setErro] = useState('');
  const [apagada, setApagada] = useState(false);
  const { avisar, aviso } = useDesfazer();
  const mudar = (n: D.Divida) => {
    const y = { ...n, atualizado: Date.now() };
    setR(y);
    if (salva) f04.gravar('dividas', y);
  };
  if (apagada) return <View className="flex-1"><Tela voltar="/dinheiro/dividas" estreito><Titulo>Dívida apagada</Titulo></Tela>{aviso}</View>;
  if (id !== 'nova' && !salva) return <Tela voltar="/dinheiro/dividas" estreito><Titulo>Esta dívida não existe mais</Titulo></Tela>;
  const saldo = D.saldoDa(x);
  const jaPago = x.pagamentos.reduce((s, p) => s + p.valor, 0);

  const paguei = () => {
    if (!pago) return setErro('Escreva quanto pagou.');
    const antes = f04.gravar('dividas', { ...x, pagamentos: [...x.pagamentos, { dia, valor: Math.min(pago, saldo) }], atualizado: Date.now() });
    if (pago >= saldo) {
      if (!f04.plano.abertas.includes(x.id)) f04.mudarPlano(p => ({ ...p, abertas: [...p.abertas, x.id] }));
      router.replace({ pathname: '/dinheiro/quitei', params: { id: x.id } });
    } else avisar(`Pagamento de ${D.reais(pago)} anotado`, () => antes && f04.gravar('dividas', antes));
  };

  return (
    <View className="flex-1">
      <Tela voltar="/dinheiro/dividas" estreito>
        <Titulo sobre="Dívidas">{salva ? x.nome || 'Dívida' : 'Nova dívida'}</Titulo>
        {salva ? (
          <>
            <Frase>
              {saldo ? (
                <>
                  Faltam <Marca>{D.reais(saldo)}</Marca>.
                </>
              ) : (
                <>
                  <Marca>Quitada!</Marca>
                </>
              )}
            </Frase>
            {saldo ? (
              <>
                <CampoValor rotulo="Quanto pagou agora" valor={pago} onValor={v => (setPago(v), setErro(''))} erro={erro} />
                <Acao destaque onPress={paguei}>{`Paguei${pago ? ` ${D.reais(Math.min(pago, saldo))}` : ''}`}</Acao>
              </>
            ) : null}
            {x.pagamentos.length ? (
              <>
                <Secao>{`Pagamentos · ${D.reais(jaPago)}`}</Secao>
                {[...x.pagamentos].reverse().map((p, i) => (
                  <Item key={i} titulo={D.reais(p.valor)} detalhe={curto(p.dia)} />
                ))}
              </>
            ) : null}
            <Secao>A dívida</Secao>
          </>
        ) : null}

        <Campo rotulo="O que é" value={x.nome} onChangeText={t => (mudar({ ...x, nome: t }), setErro(''))} placeholder="Cartão do banco" maxLength={60} autoFocus={!salva} erro={!salva ? erro : undefined} />
        <CampoValor rotulo={salva ? 'Quanto falta hoje' : 'Quanto falta pagar'} valor={salva ? saldo : null} onValor={v => (v == null && salva ? undefined : mudar({ ...x, saldo: (v ?? 0) + jaPago }))} />
        <Campo rotulo="Juros ao mês, em % (se souber)" value={jurosTexto} keyboardType="decimal-pad" placeholder="Ex.: 12" onChangeText={t => {
          setJurosTexto(t);
          mudar({ ...x, juros: lerJuros(t) });
        }} erro={jurosTexto && lerJuros(jurosTexto) == null ? 'Escreva só o número, como 12 ou 2,5.' : undefined} />
        <CampoValor rotulo="Parcela mínima por mês (se tiver)" valor={x.minima} vazioPode placeholder={saldo ? `Sem ela: ${D.noCampo(D.minimaDa(x))}` : ''} onValor={v => mudar({ ...x, minima: v })} />
        <Campo rotulo="Vence no dia (se tiver)" value={x.dia ? String(x.dia) : ''} keyboardType="number-pad" maxLength={2} placeholder="10"
          onChangeText={t => mudar({ ...x, dia: Number(t) >= 1 && Number(t) <= 31 ? Number(t) : null })} />
        <Nota>Os juros estão na fatura ou no contrato. Rotativo do cartão e cheque especial costumam passar de 8% ao mês: vale perguntar ao banco quanto fica parcelar e comparar o total.</Nota>

        {salva ? (
          <View className="mt-4">
            <Acao onPress={() => {
              const antes = f04.apagar('dividas', x.id);
              setApagada(true);
              avisar(`"${x.nome}" apagada`, () => (antes && f04.gravar('dividas', antes), setApagada(false)));
            }}>Apagar a dívida</Acao>
          </View>
        ) : (
          <View className="mt-6">
            <Botao onPress={() => {
              if (!x.nome.trim()) return setErro('Escreva o que é, como "Cartão do banco".');
              if (!x.saldo) return setErro('Escreva quanto falta pagar.');
              f04.gravar('dividas', { ...x, nome: x.nome.trim() });
              f04.mudarPlano(p => ({ ...p, abertas: [...p.abertas, x.id] }));
              router.back();
            }}>Guardar dívida</Botao>
          </View>
        )}
        <Text className="h-4" />
      </Tela>
      {aviso}
    </View>
  );
}
