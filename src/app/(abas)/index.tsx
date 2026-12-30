/* Hoje: a tela inicial e a do meio (Caderno, Gus 24/12/2026). As áreas organizam, o Hoje executa: junta o que cada área manda para
   o dia, agrupado por área (o nome da área em cinza com o ponto da cor dela, depois as linhas). No alto, a linha do Nivo; a frase
   grande responde "quanto falta?" no lugar do cartão. O feito fica riscado no lugar. O que ficou para trás não amontoa no dia:
   fica recolhido, com "Hoje" em cada linha e "Reorganizar com o Nivo". Depois, a rotina do dia. */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { numero, roda } from '../../dados/roda';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Acao, Cartao, CampoIA, Frase, Item, LinhaBloco, Marca, Pequena, Recado, Secao, Tela, Titulo } from '../../components/ui';
import { useSeda } from '../../tema/useCores';
import { useChegadas, useMarcosDeHoje, useRecapNoHoje } from '../../compartilhar/usar';
import { curto, hoje } from '../../dados/datas';
import { useLoja, visivel, type ItemDoDia } from '../../dados/loja';
import { maisPasso, progresso } from '../../dados/medidas';
import type { Area } from '../../dados/tipos';
import { COR } from '../../tema/cores';
import type { ItemHoje } from '../../blocos/tarefas/comum';
import { hojeDa03, useLoja03 } from '../../blocos/tarefas/loja03';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { abrirConta, ehConta, hojeDa04, marcarConta } from '../../blocos/dinheiro/blocos04';
import { DINHEIRO_COMPLETO } from '../../blocos/dinheiro/ligado';
import { adiar, ficouParaTras } from '../../blocos/tarefas/regras';
import { DaCasa, useFaltaDaCasa } from '../../hojeJunto/DaCasa';
import { marcouPrimeiro, mudarComeco, useComeco } from '../../lib/comeco';
import { useExtras } from '../../blocos/habitos/guardar';
import { estadoSemMedida, jeitoNoHoje, type JeitoNoHoje } from '../../blocos/habitos/agora';
import { WidgetsDoHoje } from '../../blocos/widgets/Widgets';
import { useWidgets } from '../../blocos/widgets/guardar';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeDe = (i: ItemDoDia) => (i.tipo === 'habito' ? i.habito.nome : i.tarefa.nome);

/* minutos que ainda faltam num passo: o hábito em minutos (o que falta do alvo) ou o tempo escrito no alvo ("15 min", "1 h") */
function minutosDe(i: ItemDoDia) {
  if (i.feito || i.tipo !== 'habito') return 0;
  if (i.medida?.unidade === 'min') return Math.max(0, i.medida.alvo - i.valor);
  if (i.medida?.unidade === 'h') return Math.max(0, i.medida.alvo - i.valor) * 60;
  const m = i.habito.alvo?.match(/(\d+)\s*(min|h)\b/);
  return m ? Number(m[1]) * (m[2] === 'h' ? 60 : 1) : 0;
}
/* com espaço que não quebra, para "2 h 50 min" ficar numa linha só */
const tempo = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}\u00a0h${min % 60 ? `\u00a0${min % 60}\u00a0min` : ''}` : `${min}\u00a0min`);

/* os itens do dia agrupados pela área do plano, na ordem das áreas; o que não tem área (passos soltos) fica no fim, sem rótulo */
export function porArea(itens: ItemDoDia[], areas: Area[], itens03: ItemHoje[] = []) {
  const grupos = areas.map(a => ({ area: a as Area | undefined, itens: itens.filter(i => i.plano.area === a.id), itens03: itens03.filter(i => i.area === a.id) }));
  const soltos = itens.filter(i => !areas.some(a => a.id === i.plano.area));
  const soltos03 = itens03.filter(i => !areas.some(a => a.id === i.area));
  return [...grupos, { area: undefined, itens: soltos, itens03: soltos03 }].filter(g => g.itens.length || g.itens03.length);
}

export default function Hoje() {
  const { doDia, atrasadas, alternar, marcar: marcarNaLoja, somar, paraODia, avulsa, planos, areas, pronto, lida, feitos: feitosLoja } = useLoja();
  const seda = useSeda();
  const extras = useExtras();
  /* o começo (onboarding): na primeira vez, sem nenhum plano nem área, abre /comecar; logo depois de começar o plano, a dica
     do primeiro passo fica no alto até a pessoa marcar um */
  const comeco = useComeco();
  const { primeiro } = useLocalSearchParams<{ primeiro?: string }>();
  /* quem já usava o Nivo antes do começo existir não vê o começo */
  useEffect(() => {
    if (pronto && comeco.pronto && comeco.estado === 'novo' && (planos.length || areas.length)) mudarComeco({ estado: 'feito' });
  }, [pronto, comeco.pronto, comeco.estado, planos.length, areas.length]);
  /* Roda da Vida: quando um passo marcado aqui faz a área subir de número, o recado de baixo avisa ("Saúde subiu para 8") */
  const antes = useRef<Map<string, number> | null>(null);
  const [subiu, setSubiu] = useState('');
  const fimSubiu = useCallback(() => setSubiu(''), []);
  useEffect(() => {
    if (!antes.current) return;
    const agora = roda(areas, planos, feitosLoja, hoje());
    const x = agora.find(a => numero(a) > (antes.current!.get(a.area.id) ?? 99));
    antes.current = null;
    if (x) setSubiu(`${x.area.nome} subiu para ${numero(x)} na roda.`);
  }, [feitosLoja]); // eslint-disable-line react-hooks/exhaustive-deps
  const marcar = (i: ItemDoDia) => {
    marcouPrimeiro();
    if (!i.feito) antes.current = new Map(roda(areas, planos, feitosLoja, hoje()).map(a => [a.area.id, numero(a)]));
    marcarNaLoja(i);
  };
  const dia = hoje();
  /* Parar de… e Peso não têm círculo nem entram na conta; o sono se anota na página e conta quando a noite foi anotada (agora.ts) */
  const jeito = (i: ItemDoDia): JeitoNoHoje => (i.tipo === 'habito' ? jeitoNoHoje(i.habito, extras.de(`${i.plano.id}:${i.habito.id}`)) : 'marcar');
  const doHoje = doDia(dia).map(i => (i.tipo === 'habito' && jeito(i) === 'sono' ? { ...i, feito: i.feito || i.valor > 0 } : i));
  const itens = doHoje.filter(i => jeito(i) !== 'sem');
  const atras = atrasadas(dia);
  /* frente 03: tarefas, anotações e listas do dia (as que se marcam entram na conta da frase) */
  const f03 = useLoja03();
  const itens03 = hojeDa03(f03, dia);
  const marc03 = itens03.filter(i => i.marcavel);
  const atras03 = ficouParaTras(f03.tarefas, dia);
  /* frente 04: as contas que vencem hoje e uma linha só para as atrasadas */
  const f04 = useLoja04();
  const itens04 = DINHEIRO_COMPLETO ? hojeDa04(f04, dia) : []; // as contas do dia saíram com o Dinheiro (dinheiro/ligado.ts)
  marc03.push(...itens04.filter(i => i.marcavel));
  const feitos = itens.filter(i => i.feito).length;
  const ativos = planos.filter(p => p.status === 'ativo' && visivel(p));
  const rotina = ativos.flatMap(p => p.rotina.map(b => ({ ...b, plano: p.nome }))).sort((a, b) => a.hora.localeCompare(b.hora));
  const [abrirAtras, setAbrirAtras] = useState(false);
  const [nova, setNova] = useState('');
  /* frente 07: o que é seu da casa hoje, vindo do Homya (Hoje junto); entra na frase do alto */
  const casa = useFaltaDaCasa();
  /* compartilhar (28/12/2026): o recap da semana (domingo à noite e segunda), o marco de um hábito e a etapa a que a pessoa chegou */
  const recap = useRecapNoHoje(dia);
  const marcos = useMarcosDeHoje(dia);
  const chegadas = useChegadas(dia);
  /* widgets (Marcel, 28/12/2026): os números que a pessoa escolheu, logo abaixo da frase; editar no fim da tela */
  const widgets = useWidgets();
  const vazio = casa === 0 && ativos.length === 0 && doHoje.length === 0 && atras.length === 0 && itens03.length === 0 && atras03.length === 0 && itens04.length === 0;
  const d = new Date();
  const data = `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
  /* o tempo só quando todo passo que falta tem tempo: com uma parte só, "Faltam 10 min" enganava (curadoria, 27/12/2026) */
  const pendentes = itens.filter(i => !i.feito);
  const comTempo = pendentes.length > 0 && pendentes.every(i => minutosDe(i) > 0) && !marc03.some(i => !i.feito);
  const faltaMin = comTempo ? pendentes.reduce((s, i) => s + minutosDe(i), 0) : 0;
  const total = itens.length + marc03.length;
  const feitosTodos = feitos + marc03.filter(i => i.feito).length;
  const falta = total - feitosTodos;

  /* no aparelho novo, espera chegar o que já está na conta antes de achar que a pessoa é nova */
  if (pronto && lida && comeco.pronto && (comeco.estado === 'novo' || comeco.estado === 'respondendo') && !planos.length && !areas.length) return <Redirect href="/comecar" />;
  const dicaPrimeiro = (comeco.estado === 'comecou' || primeiro === '1') && comeco.estado !== 'feito' && pendentes.length > 0;

  return (
    <Tela estreito>
      <CampoIA texto={vazio ? 'Quero começar um objetivo…' : 'Hoje estou sem tempo…'} />
      <Titulo sobre={data}>Hoje</Titulo>

      {vazio ? (
        <>
          <Frase>Aonde você quer chegar?</Frase>
          <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">
            Monte um objetivo com o que você quer repetir e o que quer fazer uma vez. Os passos de cada dia aparecem aqui.
          </Text>
          <Acao href="/plano/editar" destaque>
            Montar um objetivo
          </Acao>
          <Acao href="/conversa">Ou peça ao Nivo para montar</Acao>
        </>
      ) : (
        <>
          {/* frente 06: no Seda, a frase vai no cartão principal, com a barra do que já foi feito; no Caderno, Cartao não tem caixa */}
          <Cartao>
          <Frase barra={total ? feitosTodos / total : undefined}>
            {casa && falta && !faltaMin ? (
              <>
                Faltam <Marca>{`${falta + casa}\u00a0coisas`}</Marca>, {falta} {falta === 1 ? 'sua' : 'suas'} e {casa} da casa.
              </>
            ) : casa && !falta ? (
              <>
                {total ? 'Seu dia está feito. ' : ''}{casa === 1 ? 'Falta' : 'Faltam'} <Marca>{`${casa}\u00a0da casa`}</Marca>.
              </>
            ) : !total ? (
              'Dia livre nos seus planos.'
            ) : falta === 0 ? (
              <>
                Tudo feito. <Marca>O dia está em dia.</Marca>
              </>
            ) : (
              <>
                {feitosTodos ? `${feitosTodos} de ${total} feitos. ` : ''}{(faltaMin ? faltaMin === 1 : falta === 1) ? 'Falta' : 'Faltam'} <Marca>{faltaMin ? tempo(faltaMin) : falta === 1 ? '1\u00a0passo' : `${falta}\u00a0passos`}</Marca>{feitosTodos ? '' : ' hoje'}.{casa ? ` E ${casa} da casa.` : ''}
              </>
            )}
          </Frase>
          {dicaPrimeiro ? <Text className={`${seda ? 'mt-3 mb-1' : '-mt-3 mb-5'} text-[17px] leading-6 text-apagado`}>Seu objetivo começou. Quando fizer o primeiro passo, toque no círculo dele.</Text> : null}
          </Cartao>

          <WidgetsDoHoje />

          {recap || chegadas.length ? (
            <Cartao>
              {recap ? (
                <LinhaBloco nome="Sua semana está pronta" estado={`${recap.feitos} ${recap.feitos === 1 ? 'passo' : 'passos'}`} href="/semana" />
              ) : null}
              {chegadas.map(c => (
                <LinhaBloco
                  key={c.plano}
                  nome={c.n === c.total ? 'Compartilhar a chegada' : `Compartilhar a etapa ${c.n} de ${c.total}`}
                  href={{ pathname: '/compartilhar', params: { tipo: 'etapa', plano: c.plano } }}
                />
              ))}
            </Cartao>
          ) : null}

          {porArea(doHoje, areas, [...itens03, ...itens04]).map(g => (
            <Cartao key={g.area?.id ?? 'soltos'} cor={g.area?.cor}>
              <Secao ponto={g.area?.cor}>{g.area?.nome ?? 'Passos soltos'}</Secao>
              {g.itens.map(i => {
                const j = jeito(i);
                const medida = i.tipo === 'habito' && j === 'marcar' ? i.medida : null;
                return (
                  <Item
                    key={i.chave}
                    titulo={nomeDe(i)}
                    detalhe={marcos[i.chave] ? `${marcos[i.chave].n}ª vez` : j === 'sono' && i.tipo === 'habito' && !i.valor ? 'Anotar a noite' : detalheDe(i, extras.de, hoje())}
                    feito={i.feito}
                    onMarcar={j === 'marcar' ? () => marcar(i) : undefined}
                    onAbrir={i.tipo === 'habito' ? () => router.push({ pathname: '/habito/[plano]/[id]', params: { plano: i.plano.id, id: i.habito.id } }) : () => router.push({ pathname: '/passo/[plano]/[id]', params: { plano: i.plano.id, id: i.tarefa.id } })}
                    direita={
                      marcos[i.chave] && i.tipo === 'habito' ? (
                        <Pequena
                          onPress={() => router.push({ pathname: '/compartilhar', params: { tipo: 'marco', plano: i.plano.id, habito: i.habito.id } })}
                          rotulo={`Compartilhar a ${marcos[i.chave].n}ª vez de ${nomeDe(i)}`}
                        >
                          Compartilhar
                        </Pequena>
                      ) : medida && !i.feito ? (
                        <Pequena onPress={() => somar(i.chave, medida.passo, medida)} rotulo={`Somar ${maisPasso(medida)} em ${nomeDe(i)}`}>
                          {maisPasso(medida)}
                        </Pequena>
                      ) : null
                    }
                  />
                );
              })}
              {g.itens03.map(i => (
                <Item
                  key={i.id}
                  titulo={i.titulo}
                  detalhe={i.detalhe ?? undefined}
                  feito={i.feito}
                  onMarcar={i.marcavel ? () => (ehConta(i) ? marcarConta(f04, c => f04.gravar('contas', c), i, dia) : f03.marcarHoje(i, dia)) : undefined}
                  onAbrir={() => router.push(ehConta(i) ? abrirConta(i) : abrir03(i))}
                />
              ))}
            </Cartao>
          ))}
          {/* frente 07: "Da casa", do Homya, depois do que é seu */}
          <DaCasa />
          <View className="mt-1 min-h-[56px] flex-row items-center gap-3">
            <Plus size={20} color={COR.apagado} strokeWidth={2} />
            <TextInput
              value={nova}
              onChangeText={setNova}
              onSubmitEditing={() => {
                avulsa(nova);
                setNova('');
              }}
              placeholder="Adicionar um passo para hoje"
              placeholderTextColor={COR.apagado}
              returnKeyType="done"
              accessibilityLabel="Adicionar um passo para hoje"
              className="flex-1 py-3 text-texto"
              style={{ fontSize: 17 }}
            />
          </View>

          {atras.length + atras03.length ? (
            <>
              <Pressable
                onPress={() => setAbrirAtras(a => !a)}
                accessibilityRole="button"
                accessibilityState={{ expanded: abrirAtras }}
                className="mt-6 min-h-toque flex-row items-center gap-2"
              >
                {abrirAtras ? <ChevronDown size={18} color={COR.apagado} /> : <ChevronRight size={18} color={COR.apagado} />}
                <Text className="flex-1 text-sm text-apagado">Ficou para trás ({atras.length + atras03.length})</Text>
              </Pressable>
              {abrirAtras ? (
                <>
                  {atras.map(i => (
                    <Item
                      key={i.chave}
                      titulo={i.tarefa.nome}
                      detalhe={`Era para ${curto(i.data)}${visivel(i.plano) ? ` · ${i.plano.nome}` : ''}`}
                      ponto={areas.find(a => a.id === i.plano.area)?.cor}
                      onMarcar={() => alternar(i.chave)}
                      direita={
                        <Pequena onPress={() => paraODia(i.plano.id, i.tarefa.id, dia)} rotulo={`Trazer ${i.tarefa.nome} para hoje`}>
                          Hoje
                        </Pequena>
                      }
                    />
                  ))}
                  {atras03.map(t => (
                    <Item
                      key={t.id}
                      titulo={t.nome}
                      detalhe={`Era para ${curto(t.dia!)}`}
                      ponto={areas.find(a => a.id === t.area)?.cor}
                      onAbrir={() => router.push({ pathname: '/tarefa/[id]', params: { id: t.id } })}
                      direita={
                        <Pequena onPress={() => f03.gravar('tarefas', adiar(t, dia))} rotulo={`Trazer ${t.nome} para hoje`}>
                          Hoje
                        </Pequena>
                      }
                    />
                  ))}
                  <Text className="mb-2 mt-1 text-[15px] text-apagado">Nada disso entra sozinho no seu dia. Traga o que couber, ou peça ao Nivo para redistribuir.</Text>
                  <Acao ir onPress={() => router.push({ pathname: '/conversa', params: { texto: `Ficaram ${atras.length + atras03.length} passos para trás. Reorganize sem me sobrecarregar.` } })}>
                    Reorganizar com o Nivo
                  </Acao>
                </>
              ) : null}
            </>
          ) : null}

          {rotina.length ? (
            <>
              <Secao>Rotina do dia</Secao>
              {rotina.map(b => (
                <View key={`${b.hora}${b.nome}`} className="min-h-toque flex-row items-center gap-4 py-1.5">
                  <Text className="w-12 text-[15px] text-apagado">{b.hora}</Text>
                  <Text className="flex-1 text-[17px] text-texto">{b.nome}</Text>
                </View>
              ))}
            </>
          ) : null}

          {/* como o Editar Resumo do Saúde: discreto, no fim da tela */}
          <View className="mt-8">
            {widgets.lista.length ? (
              <Acao href="/widgets">Editar os widgets</Acao>
            ) : (
              <Acao mais href={{ pathname: '/widgets', params: { novo: '1' } }}>
                Pôr um widget no Hoje
              </Acao>
            )}
          </View>
        </>
      )}
      {subiu ? <Recado texto={subiu} onFim={fimSubiu} /> : null}
    </Tela>
  );
}

/* "Plano · quanto": de qual plano vem e quanto leva (ou quanto já foi, no hábito que se mede). A área já está no rótulo do grupo. */
function detalheDe(i: ItemDoDia, extras: (k: string) => Record<string, string | number>, dia: string) {
  /* o que importa hoje (20 questões, 0 ml de 2 L, 12 dias sem) vem primeiro; o nome do plano só quando não há outra coisa a dizer */
  const quanto = i.tipo === 'habito' ? (i.medida ? progresso(i.valor, i.medida) : estadoSemMedida(i.habito, extras(`${i.plano.id}:${i.habito.id}`), dia, i.plano.inicio)) : null;
  if (quanto) return quanto;
  return visivel(i.plano) ? i.plano.nome : i.tipo === 'habito' ? 'Hábito' : 'Passo solto';
}

/* frente 03: onde abre cada linha do Hoje (a tarefa, a anotação ou a lista) */
function abrir03(i: ItemHoje) {
  const [origem, id] = i.id.split(':');
  const pathname = ({ nota: '/nota/[id]', lista: '/lista/[id]', compromisso: '/compromisso/[id]', projeto: '/projeto/[id]', remedio: '/remedio/[id]' } as const)[origem as 'nota'] ?? '/tarefa/[id]';
  return { pathname, params: { id } } as const;
}
