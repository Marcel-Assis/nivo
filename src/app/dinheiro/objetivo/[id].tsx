/* Guardar para algo (frente 04): a reserva para imprevistos ou um objetivo (viagem, curso). Mostra quanto já tem, o ritmo (com prazo:
   quanto por mês até lá e se está adiantado, no ritmo ou atrás) e "Guardei"/"Tirei". O guardar não é gasto: não entra no que saiu.
   id "reserva" abre a reserva nova já com 3 meses das contas como alvo. */
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Acao, Botao, Campo, Frase, Item, Marca, Secao, Tela, Titulo } from '../../../components/ui';
import { curto, hoje, novoId } from '../../../dados/datas';
import { useLoja04 } from '../../../blocos/dinheiro/loja04';
import { Barra, CampoValor, Nota, Pronta, useDesfazer } from '../../../blocos/dinheiro/pecas';
import * as D from '../../../blocos/dinheiro/regras';

/* "12/2027" ou "12/27" viram '2027-12' */
const lerMes = (t: string) => {
  const m = t.trim().match(/^(\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return null;
  return `${m[2].length === 2 ? '20' + m[2] : m[2]}-${m[1].padStart(2, '0')}`;
};
const RITMO: Record<string, string> = { adiantado: 'adiantado', 'no ritmo': 'no ritmo', atrás: 'um pouco atrás, tudo bem', atrasado: 'o prazo passou', começando: 'começando', 'sem prazo': '', batido: '' };

export default function ObjetivoPronto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Pronta>{() => <ObjetivoTela key={id} id={id} />}</Pronta>;
}

function ObjetivoTela({ id }: { id: string }) {
  const f04 = useLoja04();
  const dia = hoje();
  const mes = D.mesDe(dia);
  const salvo = f04.objetivos.find(o => o.id === id);
  const ehReserva = id === 'reserva';
  const novo = useRef<D.Objetivo>({
    id: novoId(), nome: ehReserva ? 'Reserva para imprevistos' : '', alvo: ehReserva ? D.reservaIdeal(f04, mes) : 0, prazo: null, reserva: ehReserva, lancamentos: [], criado: dia, atualizado: Date.now(),
  });
  const [r, setR] = useState<D.Objetivo>(salvo ?? novo.current);
  const o = salvo ?? r;
  const [prazoTexto, setPrazoTexto] = useState(o.prazo ? `${o.prazo.slice(5)}/${o.prazo.slice(0, 4)}` : '');
  const [valor, setValor] = useState<number | null>(null);
  const [erro, setErro] = useState('');
  const [apagado, setApagado] = useState(false);
  const { avisar, aviso } = useDesfazer();
  const mudar = (n: D.Objetivo) => {
    const y = { ...n, atualizado: Date.now() };
    setR(y);
    if (salvo) f04.gravar('objetivos', y);
  };
  if (apagado) return <View className="flex-1"><Tela voltar="/dinheiro" estreito><Titulo>Objetivo apagado</Titulo></Tela>{aviso}</View>;
  if (id !== 'nova' && !ehReserva && !salvo) return <Tela voltar="/dinheiro" estreito><Titulo>Este objetivo não existe mais</Titulo></Tela>;
  const tem = D.guardadoEm(o);
  const rt = D.ritmo(o, dia);
  const lancar = (sinal: 1 | -1) => {
    if (!valor) return setErro('Escreva o valor.');
    const v = sinal < 0 ? -Math.min(valor, tem) : valor;
    const antes = f04.gravar('objetivos', { ...o, lancamentos: [...o.lancamentos, { dia, valor: v }], atualizado: Date.now() });
    avisar(sinal > 0 ? `Guardou ${D.reais(valor)}` : `Tirou ${D.reais(-v)}`, () => antes && f04.gravar('objetivos', antes));
    setValor(null);
  };

  return (
    <View className="flex-1">
      <Tela voltar="/dinheiro" estreito>
        <Titulo sobre="Guardar">{salvo ? o.nome || 'Objetivo' : ehReserva ? 'Reserva' : 'Novo objetivo'}</Titulo>
        {salvo ? (
          <>
            <Frase>
              {tem >= o.alvo ? (
                <>
                  <Marca>Batido!</Marca> {D.reais(tem)} guardados.
                </>
              ) : (
                <>
                  <Marca>{D.reais(tem)}</Marca> de {D.reais(o.alvo)}.
                </>
              )}
            </Frase>
            <Barra parte={tem} total={o.alvo} />
            {rt.porMes ? <Nota>{`${D.reais(rt.porMes)} por mês até ${D.nomeDoMes(o.prazo!)}${RITMO[rt.estado] ? `: ${RITMO[rt.estado]}` : ''}.`}</Nota> : null}
            <CampoValor key={o.lancamentos.length} rotulo="Quanto" valor={valor} onValor={v => (setValor(v), setErro(''))} erro={erro} />
            <View className="flex-row gap-x-6">
              <Acao destaque onPress={() => lancar(1)}>Guardei</Acao>
              {tem > 0 ? <Acao onPress={() => lancar(-1)}>Tirei</Acao> : null}
            </View>
            {o.lancamentos.length ? (
              <>
                <Secao>Histórico</Secao>
                {[...o.lancamentos].reverse().slice(0, 12).map((l, i) => (
                  <Item key={i} titulo={l.valor > 0 ? `Guardou ${D.reais(l.valor)}` : `Tirou ${D.reais(-l.valor)}`} detalhe={curto(l.dia)} />
                ))}
              </>
            ) : null}
            <Secao>O objetivo</Secao>
          </>
        ) : ehReserva ? (
          <Nota>A reserva cobre um mês ruim sem virar dívida. O alvo começa em 3 meses das suas contas; mude se quiser.</Nota>
        ) : null}

        <Campo rotulo="Para quê" value={o.nome} onChangeText={t => (mudar({ ...o, nome: t }), setErro(''))} placeholder="Viagem de julho" maxLength={60} autoFocus={!salvo && !ehReserva} erro={!salvo ? erro : undefined} />
        <CampoValor rotulo="Quanto quer juntar" valor={o.alvo || null} onValor={v => (v == null && salvo ? undefined : mudar({ ...o, alvo: v ?? 0 }))} />
        <Campo rotulo="Até quando (mês/ano, se tiver prazo)" value={prazoTexto} keyboardType="numbers-and-punctuation" placeholder="07/2027" onChangeText={t => {
          setPrazoTexto(t);
          mudar({ ...o, prazo: lerMes(t) });
        }} erro={prazoTexto && !lerMes(prazoTexto) ? 'Escreva o mês e o ano, como 07/2027.' : undefined} />

        {salvo ? (
          <View className="mt-4">
            <Acao onPress={() => {
              const antes = f04.apagar('objetivos', o.id);
              setApagado(true);
              avisar(`"${o.nome}" apagado`, () => (antes && f04.gravar('objetivos', antes), setApagado(false)));
            }}>Apagar o objetivo</Acao>
          </View>
        ) : (
          <View className="mt-6">
            <Botao onPress={() => {
              if (!o.nome.trim()) return setErro('Escreva para que é, como "Viagem de julho".');
              if (!o.alvo) return setErro('Escreva quanto quer juntar.');
              f04.gravar('objetivos', { ...o, nome: o.nome.trim() });
              router.replace(`/dinheiro/objetivo/${o.id}`);
            }}>Começar a guardar</Botao>
          </View>
        )}
      </Tela>
      {aviso}
    </View>
  );
}
