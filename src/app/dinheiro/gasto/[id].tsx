/* Gasto (frente 04), no Caderno: o quê → quanto → quando → como pagou (Pix, Débito, Cartão, Dinheiro) → tipo. No cartão, a
   pessoa escolhe o cartão e em quantas vezes: a compra em n vezes vira n gastos, um por mês (o total dividido, ou o valor da parcela
   escrito, quando tem juros). O tipo vem do nome quando a pessoa não escolhe. O que já existe grava a cada mudança e apaga com Desfazer;
   a parcela pode apagar as que faltam da compra. */
import { router, useLocalSearchParams } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Acao, Botao, Campo, Ficha, Secao, Tela, Titulo } from '../../../components/ui';
import { lerDia, mostrarDia } from '../../../blocos/tarefas/campos';
import { hoje, somarDias } from '../../../dados/datas';
import { useLoja04 } from '../../../blocos/dinheiro/loja04';
import { CampoValor, Nota, Pronta, useDesfazer } from '../../../blocos/dinheiro/pecas';
import * as D from '../../../blocos/dinheiro/regras';
import { COR } from '../../../tema/cores';

const FORMAS: [D.Forma, string][] = [['pix', 'Pix'], ['debito', 'Débito'], ['cartao', 'Cartão'], ['dinheiro', 'Dinheiro']];

export default function GastoPronto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Pronta>{() => <GastoTela key={id} />}</Pronta>;
}

function GastoTela() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const f04 = useLoja04();
  const dia = hoje();
  const salvo = f04.gastos.find(g => g.id === id);
  const cartoes = f04.contas.filter(c => c.tipo === 'cartao' && !c.fim);
  const novo = useRef<D.Gasto>({ ...D.novoGasto(dia, f04.plano.area), cartao: cartoes[0]?.id ?? null });
  const [rascunho, setRascunho] = useState<D.Gasto>(salvo ?? novo.current);
  const g = salvo ?? rascunho;
  const [tipoEscolhido, setTipoEscolhido] = useState(!!salvo);
  const [vezes, setVezes] = useState(1);
  const [valorParcela, setValorParcela] = useState<number | null>(null);
  const [escolherDia, setEscolherDia] = useState(!!salvo && g.dia !== dia && g.dia !== somarDias(dia, -1));
  const [diaTexto, setDiaTexto] = useState(mostrarDia(g.dia));
  const [erro, setErro] = useState('');
  const [erroValor, setErroValor] = useState('');
  const [apagado, setApagado] = useState(false);
  const { avisar, aviso } = useDesfazer();

  const mudar = (n: D.Gasto) => {
    const x = { ...n, atualizado: Date.now() };
    setRascunho(x);
    if (salvo) f04.gravar('gastos', x);
  };

  if (apagado)
    return (
      <View className="flex-1">
        <Tela voltar="/dinheiro" estreito>
          <Titulo>Gasto apagado</Titulo>
          <Acao href="/dinheiro">Voltar ao dinheiro</Acao>
        </Tela>
        {aviso}
      </View>
    );
  if (id !== 'nova' && !salvo)
    return (
      <Tela voltar="/dinheiro" estreito>
        <Titulo>Este gasto não existe mais</Titulo>
      </Tela>
    );

  const criar = () => {
    if (!g.nome.trim()) return setErro('Escreva o que foi, como "Almoço" ou "Uber".');
    if (!g.valor) return setErroValor('Escreva quanto foi.');
    const base = { ...g, nome: g.nome.trim(), cartao: g.forma === 'cartao' ? g.cartao : null, atualizado: Date.now() };
    const n = g.forma === 'cartao' ? vezes : 1;
    f04.gravarVarios('gastos', D.parcelar(base, n, n > 1 ? valorParcela : null));
    router.back();
  };
  const irmas = g.parcela ? f04.gastos.filter(x => x.parcela?.g === g.parcela!.g) : [];
  const faltam = irmas.filter(x => x.dia > dia);
  const total = vezes > 1 && valorParcela ? valorParcela * vezes : null;

  return (
    <View className="flex-1">
      <Tela voltar="/dinheiro" estreito>
        <Titulo sobre="Dinheiro">{salvo ? 'Gasto' : 'Novo gasto'}</Titulo>
        {g.parcela ? <Nota>{`Parcela ${g.parcela.i} de ${g.parcela.n} de ${D.nomeSemParcela(g.nome)}.`}</Nota> : null}

        <Campo rotulo="O quê" value={g.nome} onChangeText={t => (mudar({ ...g, nome: t, tipo: tipoEscolhido ? g.tipo : D.tipoPeloNome(t) }), setErro(''))} placeholder="Almoço" maxLength={80} autoFocus={!salvo} erro={erro} />
        <CampoValor rotulo={vezes > 1 ? 'Quanto foi (o total à vista)' : 'Quanto foi'} valor={salvo ? g.valor : null} onValor={v => (v == null && salvo ? undefined : mudar({ ...g, valor: v ?? 0 }), setErroValor(''))} erro={erroValor} />

        <Secao>Quando</Secao>
        <View className="flex-row flex-wrap gap-x-4" accessibilityRole="radiogroup">
          <Ficha ativa={g.dia === dia && !escolherDia} onPress={() => (setEscolherDia(false), mudar({ ...g, dia }))}>Hoje</Ficha>
          <Ficha ativa={g.dia === somarDias(dia, -1) && !escolherDia} onPress={() => (setEscolherDia(false), mudar({ ...g, dia: somarDias(dia, -1) }))}>Ontem</Ficha>
          <Ficha ativa={escolherDia} onPress={() => setEscolherDia(true)}>Outro dia</Ficha>
        </View>
        {escolherDia ? (
          <Campo rotulo="Dia" value={diaTexto} onChangeText={t => {
            setDiaTexto(t);
            const m = t.trim().match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/);
            const ano = m && !m[3] ? Number(dia.slice(0, 4)) - (`${dia.slice(0, 4)}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` > dia ? 1 : 0) : null;
            const d = m ? lerDia(m[3] ? t : `${m[1]}/${m[2]}/${ano}`, '0000-01-01') : null;
            if (d) mudar({ ...g, dia: d });
          }} placeholder="12/12" keyboardType="numbers-and-punctuation" />
        ) : null}

        <Secao>Como pagou</Secao>
        <View className="flex-row flex-wrap gap-x-4" accessibilityRole="radiogroup">
          {FORMAS.map(([k, nome]) => (
            <Ficha key={k} ativa={g.forma === k} onPress={() => mudar({ ...g, forma: k, cartao: k === 'cartao' ? g.cartao ?? cartoes[0]?.id ?? null : g.cartao })}>
              {nome}
            </Ficha>
          ))}
        </View>
        {g.forma === 'cartao' ? (
          <>
            {cartoes.length > 1 ? (
              <View className="flex-row flex-wrap gap-x-4">
                {cartoes.map(c => (
                  <Ficha key={c.id} ativa={g.cartao === c.id} onPress={() => mudar({ ...g, cartao: c.id })}>{c.nome}</Ficha>
                ))}
              </View>
            ) : null}
            {!cartoes.length ? (
              <Nota>Crie a conta do cartão (tipo Cartão) para o gasto somar na fatura certa.</Nota>
            ) : cartoes.length === 1 ? (
              <Nota>{`Soma na fatura de ${cartoes[0].nome}.`}</Nota>
            ) : null}
            {!salvo ? (
              <>
                <Text className="mb-1 mt-3 text-[15px] text-apagado">Em quantas vezes</Text>
                <View className="flex-row items-center gap-2">
                  <Pressable onPress={() => setVezes(v => Math.max(1, v - 1))} accessibilityRole="button" accessibilityLabel="Menos uma vez" className="min-h-toque min-w-toque items-center justify-center rounded-full bg-fraco active:opacity-70">
                    <Minus size={20} color={COR.texto} />
                  </Pressable>
                  <Text className="min-w-[110px] text-center text-xl font-bold text-texto">{vezes === 1 ? 'À vista' : `${vezes} vezes`}</Text>
                  <Pressable onPress={() => setVezes(v => Math.min(48, v + 1))} accessibilityRole="button" accessibilityLabel="Mais uma vez" className="min-h-toque min-w-toque items-center justify-center rounded-full bg-fraco active:opacity-70">
                    <Plus size={20} color={COR.texto} />
                  </Pressable>
                </View>
                {vezes > 1 ? (
                  <>
                    <View className="mt-3">
                      <CampoValor rotulo="Valor de cada parcela (se tem juros)" valor={null} vazioPode placeholder={g.valor ? D.noCampo(Math.floor(g.valor / vezes)) : ''} onValor={setValorParcela} />
                    </View>
                    <Nota>
                      {total && g.valor && total > g.valor
                        ? `${vezes} de ${D.reais(valorParcela!)}: ${D.reais(total)} no total, ${D.reais(total - g.valor)} a mais que à vista.`
                        : g.valor
                          ? `${vezes} de ${D.reais(Math.floor(g.valor / vezes))}, uma em cada fatura.`
                          : 'Uma parcela em cada fatura.'}
                    </Nota>
                  </>
                ) : null}
              </>
            ) : null}
          </>
        ) : null}

        <Secao>Tipo</Secao>
        <View className="flex-row flex-wrap gap-x-4" accessibilityRole="radiogroup">
          {D.TIPOS_DE_GASTO.map(t => (
            <Ficha key={t.k} ativa={g.tipo === t.k} onPress={() => (setTipoEscolhido(true), mudar({ ...g, tipo: t.k }))}>
              {t.nome}
            </Ficha>
          ))}
        </View>

        {salvo ? (
          <View className="mt-6">
            <Acao onPress={() => {
              const antes = f04.apagar('gastos', g.id);
              setApagado(true);
              avisar(`"${g.nome}" apagado`, () => (antes && f04.gravar('gastos', antes), setApagado(false)));
            }}>Apagar o gasto</Acao>
            {faltam.length ? (
              <Acao onPress={() => {
                const antes = f04.apagarVarios('gastos', faltam.map(x => x.id));
                avisar(`${antes.length} parcelas que faltam apagadas`, () => f04.gravarVarios('gastos', antes));
              }}>{`Apagar as ${faltam.length} parcelas que faltam`}</Acao>
            ) : null}
          </View>
        ) : (
          <View className="mt-6">
            <Botao onPress={criar}>{vezes > 1 && g.forma === 'cartao' ? `Anotar em ${vezes} vezes` : 'Anotar gasto'}</Botao>
          </View>
        )}
      </Tela>
      {aviso}
    </View>
  );
}
