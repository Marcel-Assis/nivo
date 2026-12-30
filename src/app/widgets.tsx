/* Widgets do Hoje (Marcel, 28/12/2026): a página para escolher quais números ficam no alto do Hoje, mudar e tirar.
   Abre pelo "Editar os widgets" no fim do Hoje e por um toque no contador ou na semana. Três modos na mesma página: a lista,
   o novo (escolher o tipo e o que ele mostra) e um widget aberto (mudar, mover, tirar do Hoje com Desfazer). */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { CampoDia } from '../components/CampoDia';
import { Acao, Botao, Campo, Cartao, Desfazer, Escolha, LinhaBloco, Secao, Tela, Titulo } from '../components/ui';
import { hoje, somarDias } from '../dados/datas';
import { useLoja, visivel } from '../dados/loja';
import { useExtras } from '../blocos/habitos/guardar';
import { useWidgets } from '../blocos/widgets/guardar';
import { MAX_WIDGETS, mostrar, NOMES, SOBRE, type TipoWidget, type Widget } from '../blocos/widgets/regras';

const TIPOS: TipoWidget[] = ['contador', 'habito', 'semana', 'juntar'];

export default function Widgets() {
  const { id: aberto, novo } = useLocalSearchParams<{ id?: string; novo?: string }>();
  const w = useWidgets();
  const { planos, feitos, registros, areas } = useLoja();
  const extras = useExtras();
  const [tirado, setTirado] = useState<{ widget: Widget; pos: number } | null>(null);
  const dia = hoje();
  const dados = { planos, feitos, registros, extras: extras.de };
  const ativo = aberto ? w.lista.find(x => x.id === aberto) : undefined;

  if (novo === '1' || ativo) return <UmWidget key={ativo?.id ?? 'novo'} atual={ativo} onTirado={setTirado} />;

  return (
    <Tela voltar="/" estreito>
      <Titulo sobre="Hoje">Widgets</Titulo>
      <Text className="-mt-1 mb-4 text-[17px] leading-6 text-apagado">Números que ficam no alto do Hoje. Cabem {MAX_WIDGETS}.</Text>
      {w.lista.length ? (
        <Cartao>
          <Secao>No Hoje</Secao>
          {w.lista.map(x => {
            const m = mostrar(x, dados, dia, Date.now());
            const p = 'plano' in x ? planos.find(pl => pl.id === x.plano) : undefined;
            return (
              <LinhaBloco
                key={x.id}
                nome={m?.rotulo ?? NOMES[x.tipo]}
                estado={m ? `${m.numero}${m.unidade ? ` ${m.unidade}` : ''}` : 'não está mais nos seus objetivos'}
                ponto={areas.find(a => a.id === p?.area)?.cor}
                onPress={() => router.setParams({ id: x.id })}
              />
            );
          })}
        </Cartao>
      ) : null}
      <View className="mt-3">
        {w.cabe ? (
          <Acao mais onPress={() => router.setParams({ novo: '1' })}>
            Novo widget
          </Acao>
        ) : (
          <Text className="text-[15px] text-apagado">O Hoje já tem {MAX_WIDGETS} widgets. Tire um para pôr outro.</Text>
        )}
      </View>
      {tirado ? <Desfazer texto="Widget tirado do Hoje" onDesfazer={() => (w.voltar(tirado), setTirado(null))} onFim={() => setTirado(null)} /> : null}
    </Tela>
  );
}

/* um widget: novo (atual vazio) ou aberto para mudar */
function UmWidget({ atual, onTirado }: { atual?: Widget; onTirado: (t: { widget: Widget; pos: number } | null) => void }) {
  const w = useWidgets();
  const { planos, areas } = useLoja();
  const dia = hoje();
  const [tipo, setTipo] = useState<TipoWidget | null>(atual?.tipo ?? null);
  const [nome, setNome] = useState(atual?.tipo === 'contador' ? atual.nome : '');
  const [diaC, setDiaC] = useState<string | null>(atual?.tipo === 'contador' ? atual.dia : null);
  const [plano, setPlano] = useState<string | null>(atual && 'plano' in atual ? atual.plano : null);
  const [habito, setHabito] = useState<string | null>(atual?.tipo === 'habito' ? atual.habito : null);
  const [erro, setErro] = useState('');
  const ativos = planos.filter(p => visivel(p) && p.status === 'ativo');
  const jaTem = (t: TipoWidget, p?: string, h?: string) =>
    w.lista.some(x => x.id !== atual?.id && x.tipo === t && (!('plano' in x) || x.plano === p) && (x.tipo !== 'habito' || x.habito === h));
  const habitos = ativos.flatMap(p => p.habitos.map(h => ({ p, h }))).filter(({ p, h }) => !jaTem('habito', p.id, h.id));
  const juntares = ativos.filter(p => p.juntar && !jaTem('juntar', p.id));
  const voltar = () => router.setParams({ id: undefined, novo: undefined });
  const salvar = () => {
    if (!tipo) return setErro('Escolha um widget.');
    if (tipo === 'contador' && !nome.trim()) return setErro('Dê um nome ao contador.');
    if (tipo === 'contador' && !diaC) return setErro('Escolha a data.');
    if ((tipo === 'habito' && !habito) || (tipo === 'juntar' && !plano)) return setErro(tipo === 'habito' ? 'Escolha o hábito.' : 'Escolha o objetivo.');
    const base = atual ? { id: atual.id } : {};
    if (tipo === 'contador') w.por({ ...base, tipo, nome: nome.trim(), dia: diaC! });
    else if (tipo === 'habito') w.por({ ...base, tipo, plano: plano!, habito: habito! });
    else if (tipo === 'juntar') w.por({ ...base, tipo, plano: plano! });
    else w.por({ ...base, tipo });
    router.replace('/');
  };
  const pos = atual ? w.lista.findIndex(x => x.id === atual.id) : -1;
  return (
    <Tela voltar="/widgets" estreito>
      <Titulo>{atual ? NOMES[atual.tipo] : 'Novo widget'}</Titulo>
      {!atual ? (
        <>
          <View accessibilityRole="radiogroup" accessibilityLabel="Qual widget">
            {TIPOS.filter(t => (t !== 'semana' || !jaTem('semana')) && (t !== 'juntar' || juntares.length)).map(t => (
              <View key={t}>
                <Escolha ativa={tipo === t} onPress={() => (setTipo(t), setErro(''))}>
                  {NOMES[t]}
                </Escolha>
                <Text className="-mt-2 mb-2 text-[15px] text-apagado">{SOBRE[t]}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {tipo === 'contador' ? (
        <View className="mt-4">
          <Campo rotulo="Nome" value={nome} onChangeText={t => (setNome(t), setErro(''))} placeholder="Ex.: Sem fumar, Até a viagem" maxLength={40} />
          <CampoDia rotulo="Data" dia={diaC} onDia={d => (setDiaC(d), setErro(''))} maximo={somarDias(dia, 3650)} aberto={!diaC} />
          <Text className="mt-1 text-[15px] text-apagado">Uma data que já passou conta os dias desde ela. Uma que ainda vem conta os dias que faltam.</Text>
        </View>
      ) : null}

      {tipo === 'habito' ? (
        <View className="mt-4" accessibilityRole="radiogroup" accessibilityLabel="Qual hábito">
          <Secao>Qual hábito</Secao>
          {(atual?.tipo === 'habito' ? ativos.flatMap(p => p.habitos.map(h => ({ p, h }))).filter(x => x.p.id === atual.plano && x.h.id === atual.habito) : habitos).map(({ p, h }) => (
            <Escolha key={`${p.id}:${h.id}`} ativa={plano === p.id && habito === h.id} ponto={areas.find(a => a.id === p.area)?.cor} onPress={() => (setPlano(p.id), setHabito(h.id), setErro(''))}>
              {h.nome}
            </Escolha>
          ))}
          {!habitos.length && !atual ? <Text className="text-[15px] text-apagado">Nenhum hábito nos seus objetivos ativos ainda.</Text> : null}
        </View>
      ) : null}

      {tipo === 'juntar' ? (
        <View className="mt-4" accessibilityRole="radiogroup" accessibilityLabel="Qual objetivo">
          <Secao>Qual objetivo</Secao>
          {(atual ? ativos.filter(p => p.id === plano) : juntares).map(p => (
            <Escolha key={p.id} ativa={plano === p.id} ponto={areas.find(a => a.id === p.area)?.cor} onPress={() => (setPlano(p.id), setErro(''))}>
              {p.nome}
            </Escolha>
          ))}
        </View>
      ) : null}

      {erro ? <Text className="mt-3 text-[15px] text-perigo">{erro}</Text> : null}
      {!atual || atual.tipo === 'contador' ? (
        <View className="mt-6">
          <Botao onPress={salvar}>{atual ? 'Salvar' : 'Pôr no Hoje'}</Botao>
        </View>
      ) : null}

      {atual ? (
        <View className="mt-6">
          {pos > 0 ? <Acao onPress={() => w.mover(atual.id, -1)}>Mover para antes</Acao> : null}
          {pos >= 0 && pos < w.lista.length - 1 ? <Acao onPress={() => w.mover(atual.id, 1)}>Mover para depois</Acao> : null}
          <Acao
            perigo
            onPress={() => {
              onTirado(w.tirar(atual.id));
              voltar();
            }}
          >
            Tirar do Hoje
          </Acao>
        </View>
      ) : null}
    </Tela>
  );
}
