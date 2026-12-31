/* A página de um plano (Caderno): "● Área" em cinza, o nome grande, o ritmo e o caminho: as etapas com as datas, a de agora marcada,
   com os hábitos e as tarefas dela e o "Cheguei nesta etapa" (Marcel, 27/12/2026: plano em etapas completo); depois os compromissos,
   os hábitos e as tarefas do plano todo, dicas, os horários sugeridos (recolhidos) e, no fim, de onde veio (De fora, com a fonte, e De você), tudo em texto. Na proposta, "Em qual área?" e o botão cheio "Começar este plano" no fim. Pausar, retomar, terminar, mudar de área
   e apagar ficam no fim, em texto. Editar (no alto) muda à mão; "Mudar com o Nivo" abre a conversa do plano, e a versão nova
   entra no lugar dele. Apagar pergunta antes, dizendo o que some e o que fica (Marcel, 27/12/2026), e ainda tem Desfazer. */
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { chegadaDe, diasFora, foraDe, pedidoMaisLeve } from '../../assistente/refazer';
import { pedidoRevisao, semanaDo, temRevisao } from '../../assistente/revisao';
import { diaEHora, dominio } from '../../components/CartaoPlano';
import { EscolherArea } from '../../components/EscolherArea';
import { etapaAtual, etapasDe, fimDoPlano, pedidoProximaEtapa, type EtapaComDatas } from '../../dados/etapas';
import { Abrir, Acao, BlocoCab, Botao, Chave, Confirmar, Desfazer, Frase, Item, LinhaBloco, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { textoApagarPlano } from '../../dados/planos';
import { curto, diasPorExtenso, entre, hoje, somarDias } from '../../dados/datas';
import { useExtras } from '../../blocos/habitos/guardar';
import { estadoSemMedida } from '../../blocos/habitos/agora';
import { chaveTarefa, doPlano, type PlanoApagado, useLoja } from '../../dados/loja';
import { medidaDe, valor } from '../../dados/medidas';
import type { Habito, Juntar, Plano, Tarefa } from '../../dados/tipos';
import { etapaJuntada, juntado, reais, ritmo } from '../../dados/juntar';
import { nomeDoMesComAno } from '../../blocos/dinheiro/regras';
import { Barra, CampoValor, Nota } from '../../blocos/dinheiro/pecas';

export default function PaginaPlano() {
  const { id, area: areaParam } = useLocalSearchParams<{ id: string; area?: string }>();
  const { planos, feitos, registros, areas, aceitar, mudarStatus, apagarPlano, restaurarPlano, restaurar, alternar, moverPlano, ajudaDoPlano, refazer, chegarEtapa, juntarNoPlano } = useLoja();
  const [chegou, setChegou] = useState<{ antes: Plano; nome: string } | null>(null);
  const [guardou, setGuardou] = useState<{ antes: Plano; texto: string } | null>(null);
  const [apagado, setApagado] = useState<PlanoApagado | null>(null);
  const [perguntando, setPerguntando] = useState(false);
  const [mudando, setMudando] = useState(false);
  const [ligando, setLigando] = useState(false);
  const p = planos.find(x => x.id === id);
  const [escolhida, setEscolhida] = useState<string | undefined>(p?.area ?? areaParam ?? (areas.length === 1 ? areas[0].id : undefined));

  if (!p)
    return (
      <Tela voltar="/areas" estreito>
        {apagado ? (
          <Desfazer texto="Objetivo apagado" onDesfazer={() => (restaurarPlano(apagado), setApagado(null))} onFim={() => router.replace('/planos')} />
        ) : (
          <Text className="text-[17px] text-apagado">Este objetivo não existe mais.</Text>
        )}
      </Tela>
    );

  const area = areas.find(a => a.id === p.area);
  const fim = fimDoPlano(p);
  const es = etapasDe(p);
  const daEtapa = (x: { etapa?: string }) => !!x.etapa && es.some(e => e.id === x.etapa);
  const semana = Math.min(p.semanas, Math.floor(entre(p.inicio, hoje()) / 7) + 1);
  const proposta = p.status === 'proposta';
  const ritmo = proposta
    ? `${p.semanas} semanas, começando hoje`
    : p.status === 'ativo'
      ? `Semana ${semana} de ${p.semanas} · chega em ${curto(fim)}`
      : p.status === 'pausado'
        ? 'Pausado'
        : 'Terminado';

  return (
    <Tela
      voltar={area ? `/area/${area.id}` : '/areas'}
      estreito
      direita={
        proposta ? undefined : (
          <Link href={{ pathname: '/plano/editar', params: { id: p.id } }} asChild>
            <Pressable accessibilityRole="button" className="-mr-1 min-h-toque justify-center px-1 active:opacity-70">
              <Text className="text-[17px] font-semibold text-texto">Editar</Text>
            </Pressable>
          </Link>
        )
      }
    >
      <Titulo sobre={proposta ? 'Objetivo proposto' : (area?.nome ?? 'Sem área')} ponto={area?.cor}>
        {p.nome}
      </Titulo>
      <Text className="-mt-1 mb-2 text-[17px] text-apagado">{ritmo}</Text>
      {p.objetivo ? <Frase>{p.objetivo}</Frase> : null}
      {p.juntar ? (
        <JuntarDinheiro
          plano={p as Plano & { juntar: Juntar }}
          proposta={proposta}
          onLancar={v => {
            const antes = juntarNoPlano(p.id, v);
            if (antes) setGuardou({ antes, texto: v > 0 ? `Guardou ${reais(v)}` : `Tirou ${reais(Math.min(-v, juntado(antes.juntar!)))}` });
          }}
        />
      ) : null}
      {diasFora(p, feitos) >= foraDe(p) ? (
        <Fora plano={p} dias={diasFora(p, feitos)} refazer={refazer} />
      ) : temRevisao(p) ? (
        <Revisao plano={p} feitos={feitos} registros={registros} />
      ) : null}

      {es.length ? (
        <Etapas
          plano={p}
          etapas={es}
          proposta={proposta}
          habito={h => <LinhaHabito key={h.id} plano={p} h={h} proposta={proposta} />}
          tarefa={t => <LinhaTarefa key={t.id} plano={p} t={t} proposta={proposta} feitos={feitos} alternar={alternar} />}
          onChegar={e => {
            const antes = chegarEtapa(p.id, e.id);
            if (antes) setChegou({ antes, nome: e.nome });
          }}
        />
      ) : null}

      {p.compromissos?.length ? (
        <View className="mt-5">
          <BlocoCab titulo={p.compromissos.length === 1 ? 'Compromisso' : 'Compromissos'} />
          {p.compromissos.map(c => (
            <LinhaBloco key={c.dia + c.nome} nome={c.nome} estado={diaEHora(c.dia, c.hora)} />
          ))}
        </View>
      ) : null}

      {p.habitos.some(h => !daEtapa(h)) ? (
        <View className="mt-5">
          <BlocoCab titulo={es.length ? 'Hábitos do objetivo todo' : 'Hábitos'} />
          {p.habitos.filter(h => !daEtapa(h)).map(h => (
            <LinhaHabito key={h.id} plano={p} h={h} proposta={proposta} />
          ))}
        </View>
      ) : null}

      {p.tarefas.some(t => !daEtapa(t)) ? (
        <View className="mt-5">
          <BlocoCab titulo={es.length ? 'Tarefas do objetivo todo' : 'Tarefas'} />
          {p.tarefas
            .filter(t => !daEtapa(t))
            .sort((a, b) => a.dia - b.dia)
            .map(t => (
              <LinhaTarefa key={t.id} plano={p} t={t} proposta={proposta} feitos={feitos} alternar={alternar} />
            ))}
        </View>
      ) : null}

      {p.dicas.length ? (
        <View className="mt-5">
          <BlocoCab titulo="Dicas" />
          {p.dicas.map(d => (
            <Text key={d} className="mb-2 text-[17px] leading-6 text-texto">
              {d}
            </Text>
          ))}
        </View>
      ) : null}

      {/* a rotina que o Nivo sugeriu (blocos de hora) fica recolhida (30/12/2026: menos à vista; os passos com hora já dizem quando) */}
      {p.rotina.length ? (
        <View className="mt-5">
          <Abrir nome="Horários sugeridos" resumo={p.rotina.length === 1 ? '1 horário' : `${p.rotina.length} horários`}>
            {p.rotina.map(b => (
              <View key={`${b.hora}${b.nome}`} className="min-h-toque flex-row items-center gap-4 py-1.5">
                <Text className="w-12 text-[15px] text-apagado">{b.hora}</Text>
                <Text className="flex-1 text-[17px] text-texto">{b.nome}</Text>
              </View>
            ))}
          </Abrir>
        </View>
      ) : null}

      {p.fontes?.length ? (
        <View className="mt-5">
          <BlocoCab titulo="De fora" />
          {p.fontes.map(f => (
            <Pressable key={f.url + f.texto} accessibilityRole="link" accessibilityHint="Abre a fonte" onPress={() => Linking.openURL(f.url)} className="min-h-toque justify-center py-1 active:opacity-70">
              <Text className="text-[17px] leading-6 text-texto">{f.texto}</Text>
              <Text className="text-[15px] text-apagado">{[f.fonte, dominio(f.url)].filter(Boolean).join(' · ')}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {p.usou?.length ? (
        <View className="mt-5">
          <BlocoCab titulo="De você" />
          {p.usou.map(u => (
            <Text key={u} className="mb-2 text-[17px] leading-6 text-texto">
              {u}
            </Text>
          ))}
        </View>
      ) : null}

      {proposta ? (
        <>
          <EscolherArea valor={escolhida} onEscolher={setEscolhida} />
          <View className="mt-6">
            <Botao desligado={!escolhida} onPress={() => escolhida && aceitar(p.id, escolhida)}>
              Começar este objetivo
            </Botao>
          </View>
        </>
      ) : mudando ? (
        <EscolherArea
          valor={p.area}
          onEscolher={a => {
            moverPlano(p.id, a);
            setMudando(false);
          }}
        />
      ) : null}

      {/* as áreas se ligam: as outras áreas que este objetivo também ajuda (aparece em "Também ajudam" de cada uma, sem somar na roda dela) */}
      {!proposta && p.area && ligando ? (
        <View className="mt-6">
          <Text className="mb-1 text-[15px] text-apagado">Este objetivo também ajuda</Text>
          {areas
            .filter(a => a.id !== p.area)
            .map(a => {
              const ligada = !!p.ajuda?.includes(a.id);
              return (
                <Chave key={a.id} ligada={ligada} onPress={() => ajudaDoPlano(p.id, ligada ? (p.ajuda ?? []).filter(x => x !== a.id) : [...(p.ajuda ?? []), a.id])}>
                  {a.nome}
                </Chave>
              );
            })}
          <Text className="mt-1 text-[13px] text-apagado">Os passos somam só em {area?.nome ?? 'a área dele'}. As outras mostram o objetivo em “Também ajudam”.</Text>
        </View>
      ) : !proposta && p.ajuda?.length ? (
        <Text className="mt-6 text-[15px] text-apagado">
          Também ajuda {areas.filter(a => p.ajuda?.includes(a.id)).map(a => a.nome).join(', ')}
        </Text>
      ) : null}

      {/* as ações lado a lado, quebrando linha (layout, 31/12/2026: uma por linha virava uma coluna de seis pílulas) */}
      <View className="mt-8 flex-row flex-wrap gap-x-3">
        {!proposta ? <Acao href={{ pathname: '/conversa', params: { plano: p.id } }}>Mudar com o Nivo</Acao> : null}
        {p.status === 'ativo' ? (
          <>
            <Acao onPress={() => mudarStatus(p.id, 'pausado')}>Pausar</Acao>
            <Acao onPress={() => mudarStatus(p.id, 'concluido')}>Terminar</Acao>
          </>
        ) : null}
        {p.status === 'pausado' || p.status === 'concluido' ? (
          <Acao onPress={() => mudarStatus(p.id, 'ativo')}>{p.status === 'pausado' ? 'Retomar' : 'Reabrir'}</Acao>
        ) : null}
        {!proposta && !mudando ? <Acao onPress={() => setMudando(true)}>{area ? 'Mudar de área' : 'Escolher a área'}</Acao> : null}
        {!proposta && p.area && areas.length > 1 ? <Acao onPress={() => setLigando(l => !l)}>{ligando ? 'Pronto' : 'Ligar a outras áreas'}</Acao> : null}
        {perguntando ? (
          <View className="w-full">
          <Confirmar
            titulo={`Apagar “${p.nome}”?`}
            texto={textoApagarPlano(p, Object.keys(feitos).filter(doPlano(p.id)).length + Object.keys(registros).filter(k => doPlano(p.id)(k) && !(k in feitos)).length)}
            sim="Apagar o objetivo"
            onSim={() => setApagado(apagarPlano(p.id) ?? null)}
            onNao={() => setPerguntando(false)}
          />
          </View>
        ) : (
          <Acao perigo onPress={() => setPerguntando(true)}>
            Apagar
          </Acao>
        )}
      </View>
      {guardou ? <Desfazer texto={guardou.texto} onDesfazer={() => (restaurar(guardou.antes), setGuardou(null))} onFim={() => setGuardou(null)} /> : null}
      {chegou ? <Desfazer texto={`Chegou: ${chegou.nome}`} onDesfazer={() => (restaurar(chegou.antes), setChegou(null))} onFim={() => setChegou(null)} /> : null}
    </Tela>
  );
}

/* "Você ficou N dias fora. Tudo bem." e os 3 caminhos, cada um com a data de chegada (calculada no código) */
function Fora({ plano: p, dias, refazer }: { plano: Plano; dias: number; refazer: (id: string, empurrar: number) => void }) {
  if (dias < foraDe(p)) return null;
  return (
    <View className="mb-2 mt-4">
      <Frase>Você ficou {dias} dias fora. Tudo bem.</Frase>
      <Text className="-mt-3 mb-1 text-[17px] text-apagado">Escolha como seguir:</Text>
      <Acao onPress={() => refazer(p.id, dias)}>{`Continuar de onde parei, chegando em ${curto(chegadaDe(p, dias))}`}</Acao>
      <Acao
        onPress={() => {
          refazer(p.id, 0);
          router.push({ pathname: '/conversa', params: { texto: pedidoMaisLeve(p, dias), plano: p.id } });
        }}
      >
        Uma versão mais leve, com o Nivo
      </Acao>
      <Acao onPress={() => refazer(p.id, 0)}>{`Seguir como está, chegando em ${curto(chegadaDe(p))}`}</Acao>
    </View>
  );
}

/* "Sua semana": a conta dos últimos 7 dias (no código) e a revisão com o Nivo, na conversa da área */
function Revisao({ plano: p, feitos, registros }: { plano: Plano; feitos: Record<string, number>; registros: Record<string, number> }) {
  const s = semanaDo(p, feitos, registros);
  if (!s.previstos) return null;
  return (
    <View className="mb-2 mt-4">
      <Secao>Sua semana</Secao>
      <Text className="mb-1 text-[17px] leading-6 text-texto">
        Nos últimos 7 dias, você fez {s.feitos} de {s.previstos} passos.
      </Text>
      <Acao href={{ pathname: '/conversa', params: { texto: pedidoRevisao(p, s), plano: p.id } }}>Revisar a semana com o Nivo</Acao>
    </View>
  );
}

/* um hábito do plano (abre a página dele) */
function LinhaHabito({ plano: p, h, proposta }: { plano: Plano; h: Habito; proposta: boolean }) {
  const m = medidaDe(h);
  const extras = useExtras();
  return (
    <LinhaBloco
      nome={h.nome}
      estado={m ? `${valor(m.alvo, m.unidade)} por dia` : (estadoSemMedida(h, extras.de(`${p.id}:${h.id}`), hoje(), p.inicio) ?? diasPorExtenso(h.dias))}
      href={proposta ? undefined : { pathname: '/habito/[plano]/[id]', params: { plano: p.id, id: h.id } }}
    />
  );
}

/* uma tarefa do plano, com o círculo de marcar; o nome abre a página dela (com o Apagar) */
function LinhaTarefa(o: { plano: Plano; t: Tarefa; proposta: boolean; feitos: Record<string, number>; alternar: (k: string) => void }) {
  const k = chaveTarefa(o.plano.id, o.t.id);
  return (
    <Item
      titulo={o.t.nome}
      detalhe={curto(somarDias(o.plano.inicio, o.t.dia))}
      feito={k in o.feitos}
      onMarcar={o.proposta ? undefined : () => o.alternar(k)}
      onAbrir={o.proposta ? undefined : () => router.push({ pathname: '/passo/[plano]/[id]', params: { plano: o.plano.id, id: o.t.id } })}
    />
  );
}

const periodo = (e: EtapaComDatas) => `${curto(e.inicio)} a ${curto(e.fim)}`;

/* as etapas em ordem, cada uma com as datas. A de agora fica marcada e aberta: o "cheguei", os hábitos e as tarefas dela e
   "Cheguei nesta etapa". As que já foram mostram o dia em que a pessoa chegou. Quando a etapa de agora ainda não tem nada,
   o caminho para montar: com o Nivo (na conversa da área) ou à mão (Editar). */
function Etapas(o: {
  plano: Plano;
  etapas: EtapaComDatas[];
  proposta: boolean;
  habito: (h: Habito) => React.ReactNode;
  tarefa: (t: Tarefa) => React.ReactNode;
  onChegar: (e: EtapaComDatas) => void;
}) {
  const { plano: p, etapas: es } = o;
  const atual = o.proposta ? es[0] : etapaAtual(p, hoje());
  return (
    <View className="mt-5">
      <BlocoCab titulo="Etapas" />
      {es.map((e, i) => {
        const hs = p.habitos.filter(h => h.etapa === e.id);
        const ts = p.tarefas.filter(t => t.etapa === e.id).sort((a, b) => a.dia - b.dia);
        const agora = e.id === atual?.id;
        const estado = e.chegou ? `chegou ${curto(e.chegou)}` : e.juntado ? `${reais(e.juntado)} até ${curto(e.fim)}` : periodo(e);
        return (
          <View key={e.id} className={agora ? 'mb-2' : undefined}>
            <LinhaBloco nome={`${i + 1}. ${e.nome}`} estado={estado} destaque={agora} />
            {agora ? (
              <View className="pb-1">
                {e.cheguei ? <Text className="-mt-1 pb-1 text-[15px] text-apagado">Cheguei: {e.cheguei}</Text> : null}
                {e.juntado && !o.proposta && etapaJuntada(p.juntar, e) ? <Text className="py-1 text-[17px] leading-6 text-texto">Você já juntou os {reais(e.juntado)} desta etapa.</Text> : null}
                {hs.map(o.habito)}
                {ts.map(o.tarefa)}
                {!o.proposta && !hs.length && !ts.length ? (
                  <>
                    <Text className="py-1 text-[17px] leading-6 text-texto">Esta etapa ainda não tem hábitos nem tarefas.</Text>
                    <Acao href={{ pathname: '/conversa', params: { texto: pedidoProximaEtapa(p, e, i + 1), etapaDe: p.id, etapa: e.id, plano: p.id } }}>
                      Montar esta etapa com o Nivo
                    </Acao>
                    <Acao href={{ pathname: '/plano/editar', params: { id: p.id, passo: 'habitos' } }}>Montar eu mesmo</Acao>
                  </>
                ) : null}
                {!o.proposta ? <Acao onPress={() => o.onChegar(e)}>Cheguei nesta etapa</Acao> : null}
              </View>
            ) : !e.chegou && (hs.length || ts.length) ? (
              <Text className="-mt-1 pb-1 text-[15px] text-apagado">{[hs.length && `${hs.length} ${hs.length === 1 ? 'hábito' : 'hábitos'}`, ts.length && `${ts.length} ${ts.length === 1 ? 'tarefa' : 'tarefas'}`].filter(Boolean).join(', ')}</Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const RITMO: Record<string, string> = { adiantado: 'adiantado', 'no ritmo': 'no ritmo', atrás: 'um pouco atrás, tudo bem', atrasado: 'o mês passou, tudo bem', começando: '', 'sem prazo': '', batido: '' };
const mesAno = (m: string) => nomeDoMesComAno(m, hoje().slice(0, 7));

/* o objetivo de dinheiro do plano: quanto já foi guardado, o ritmo até o mês e "Guardei"/"Tirei" (com Desfazer). Só o que a
   pessoa conta: o Nivo não lê banco nem conta, e o dinheiro em si não sai do lugar. */
function JuntarDinheiro({ plano: p, proposta, onLancar }: { plano: Plano & { juntar: Juntar }; proposta: boolean; onLancar: (centavos: number) => void }) {
  const [valor, setValor] = useState<number | null>(null);
  const [erro, setErro] = useState('');
  const j = p.juntar;
  const tem = juntado(j);
  const rt = ritmo(p, hoje());
  if (proposta)
    return (
      <View className="mb-1 mt-4">
        <Secao>Juntar</Secao>
        <Text className="text-[17px] leading-6 text-texto">
          {reais(j.alvo)}
          {j.ate ? ` até ${mesAno(j.ate)}` : ''}. Você anota aqui o que for guardando.
        </Text>
      </View>
    );
  const lancar = (sinal: 1 | -1) => {
    if (!valor) return setErro('Escreva o valor.');
    onLancar(sinal * valor);
    setValor(null);
    setErro('');
  };
  return (
    <View className="mb-1 mt-4">
      <Secao>Juntar</Secao>
      <Frase>
        {tem >= j.alvo ? (
          <>
            <Marca>Chegou!</Marca> {reais(tem)} guardados.
          </>
        ) : (
          <>
            <Marca>{reais(tem)}</Marca> de {reais(j.alvo)}
            {j.ate ? ` até ${mesAno(j.ate)}` : ''}.
          </>
        )}
      </Frase>
      <Barra parte={Math.min(tem, j.alvo)} total={j.alvo} />
      {rt.porMes ? <Nota>{`${reais(rt.porMes)} por mês até lá${RITMO[rt.estado] ? `: ${RITMO[rt.estado]}` : ''}.`}</Nota> : null}
      <CampoValor key={j.lancamentos.length} rotulo="Quanto" valor={valor} onValor={v => (setValor(v), setErro(''))} erro={erro} />
      <View className="flex-row gap-x-6">
        <Acao onPress={() => lancar(1)}>Guardei</Acao>
        {tem > 0 ? <Acao onPress={() => lancar(-1)}>Tirei</Acao> : null}
      </View>
      {j.lancamentos.length ? (
        <Text className="mt-1 text-[15px] text-apagado">
          {[...j.lancamentos].reverse().slice(0, 3).map(l => `${l.valor > 0 ? '+' : '−'}${reais(Math.abs(l.valor))} em ${curto(l.dia)}`).join(' · ')}
        </Text>
      ) : null}
    </View>
  );
}
