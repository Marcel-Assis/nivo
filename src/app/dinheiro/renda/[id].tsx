/* Uma fonte de renda ou uma entrada (frente 04). Fonte: nome, quanto (vazio = varia) e o dia em que cai. Entrada: o que caiu,
   de qual fonte, quanto e quando. A nova tem o botão cheio; a que existe grava a cada mudança e apaga com Desfazer. */
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Acao, Botao, Campo, Ficha, Secao, Tela, Titulo } from '../../../components/ui';
import { hoje, novoId, somarDias } from '../../../dados/datas';
import { useLoja04 } from '../../../blocos/dinheiro/loja04';
import { CampoValor, Nota, Pronta, useDesfazer } from '../../../blocos/dinheiro/pecas';
import * as D from '../../../blocos/dinheiro/regras';

export default function RendaItemPronto() {
  const { id, tipo } = useLocalSearchParams<{ id: string; tipo?: string }>();
  return <Pronta voltar="/dinheiro/renda">{() => (tipo === 'entrada' ? <EntradaTela key={id} id={id} /> : <FonteTela key={id} id={id} />)}</Pronta>;
}

function FonteTela({ id }: { id: string }) {
  const f04 = useLoja04();
  const agora = D.mesDe(hoje());
  const salva = f04.fontes.find(f => f.id === id);
  const nova = useRef<D.Fonte>({ id: novoId(), nome: '', valor: null, dia: null, inicio: agora, fim: null, atualizado: Date.now() });
  const [r, setR] = useState<D.Fonte>(salva ?? nova.current);
  const f = salva ?? r;
  const [erro, setErro] = useState('');
  const { avisar, aviso } = useDesfazer();
  const mudar = (n: D.Fonte) => {
    const x = { ...n, atualizado: Date.now() };
    setR(x);
    if (salva) f04.gravar('fontes', x);
  };
  if (id !== 'nova' && !salva) return <Tela voltar="/dinheiro/renda" estreito><Titulo>Esta fonte não existe mais</Titulo></Tela>;
  return (
    <View className="flex-1">
      <Tela voltar="/dinheiro/renda" estreito>
        <Titulo sobre="O que entra">{salva ? f.nome || 'Fonte' : 'Nova fonte'}</Titulo>
        <Campo rotulo="De onde vem" value={f.nome} onChangeText={t => (mudar({ ...f, nome: t }), setErro(''))} placeholder="Salário" maxLength={60} autoFocus={!salva} erro={erro} />
        <CampoValor rotulo="Quanto por mês" valor={f.valor} vazioPode placeholder="Deixe vazio se varia" onValor={v => mudar({ ...f, valor: v })} />
        <Campo rotulo="Cai no dia (se tem dia certo)" value={f.dia ? String(f.dia) : ''} keyboardType="number-pad" maxLength={2} placeholder="5"
          onChangeText={t => mudar({ ...f, dia: Number(t) >= 1 && Number(t) <= 31 ? Number(t) : null })} />
        <Nota>{f.valor == null ? 'Sem valor, a fonte entra pelo que você anota que caiu. Para planejar, o Nivo usa a média dos últimos 3 meses.' : 'Este valor entra na renda de todo mês.'}</Nota>
        {salva ? (
          <View className="mt-4">
            <Acao onPress={() => {
              const antes = f04.gravar('fontes', { ...f, fim: D.somarMeses(agora, -1), atualizado: Date.now() });
              avisar(`${f.nome} não entra mais`, () => antes && f04.gravar('fontes', antes));
              router.back();
            }}>Não entra mais</Acao>
          </View>
        ) : (
          <View className="mt-6">
            <Botao onPress={() => {
              if (!f.nome.trim()) return setErro('Escreva de onde vem, como "Salário".');
              f04.gravar('fontes', { ...f, nome: f.nome.trim() });
              router.back();
            }}>Guardar fonte</Botao>
          </View>
        )}
      </Tela>
      {aviso}
    </View>
  );
}

function EntradaTela({ id }: { id: string }) {
  const f04 = useLoja04();
  const dia = hoje();
  const salva = f04.entradas.find(e => e.id === id);
  const variaveis = f04.fontes.filter(f => f.valor == null && !f.fim);
  const nova = useRef<D.Entrada>({ id: novoId(), nome: variaveis[0]?.nome ?? '', valor: 0, dia, fonte: variaveis[0]?.id ?? null, atualizado: Date.now() });
  const [r, setR] = useState<D.Entrada>(salva ?? nova.current);
  const e = salva ?? r;
  const [erro, setErro] = useState('');
  const [apagada, setApagada] = useState(false);
  const { avisar, aviso } = useDesfazer();
  const mudar = (n: D.Entrada) => {
    const x = { ...n, atualizado: Date.now() };
    setR(x);
    if (salva) f04.gravar('entradas', x);
  };
  if (apagada) return <View className="flex-1"><Tela voltar="/dinheiro/renda" estreito><Titulo>Entrada apagada</Titulo></Tela>{aviso}</View>;
  if (id !== 'nova' && !salva) return <Tela voltar="/dinheiro/renda" estreito><Titulo>Esta entrada não existe mais</Titulo></Tela>;
  return (
    <View className="flex-1">
      <Tela voltar="/dinheiro/renda" estreito>
        <Titulo sobre="O que entra">{salva ? 'Entrada' : 'O que caiu'}</Titulo>
        {variaveis.length ? (
          <View className="mb-2 flex-row flex-wrap gap-x-4">
            {variaveis.map(f => (
              <Ficha key={f.id} ativa={e.fonte === f.id} onPress={() => mudar({ ...e, fonte: f.id, nome: f.nome })}>{f.nome}</Ficha>
            ))}
            <Ficha ativa={!e.fonte} onPress={() => mudar({ ...e, fonte: null, nome: '' })}>Outra coisa</Ficha>
          </View>
        ) : null}
        {!e.fonte ? <Campo rotulo="O que foi" value={e.nome} onChangeText={t => mudar({ ...e, nome: t })} placeholder="Venda do sofá" maxLength={60} /> : null}
        <CampoValor rotulo="Quanto" valor={salva ? e.valor : null} onValor={v => (v == null && salva ? undefined : mudar({ ...e, valor: v ?? 0 }), setErro(''))} erro={erro} autoFocus={!salva} />
        <Secao>Quando</Secao>
        <View className="flex-row gap-x-4">
          <Ficha ativa={e.dia === dia} onPress={() => mudar({ ...e, dia })}>Hoje</Ficha>
          <Ficha ativa={e.dia === somarDias(dia, -1)} onPress={() => mudar({ ...e, dia: somarDias(dia, -1) })}>Ontem</Ficha>
        </View>
        {salva ? (
          <View className="mt-6">
            <Acao onPress={() => {
              const antes = f04.apagar('entradas', e.id);
              setApagada(true);
              avisar('Entrada apagada', () => (antes && f04.gravar('entradas', antes), setApagada(false)));
            }}>Apagar a entrada</Acao>
          </View>
        ) : (
          <View className="mt-6">
            <Botao onPress={() => {
              if (!e.valor) return setErro('Escreva quanto caiu.');
              f04.gravar('entradas', { ...e, nome: e.nome.trim() || 'Entrada' });
              router.back();
            }}>Anotar entrada</Botao>
          </View>
        )}
      </Tela>
      {aviso}
    </View>
  );
}
