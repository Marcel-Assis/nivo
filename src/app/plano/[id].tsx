/* A página de um plano (Caderno): "● Área" em cinza, o nome grande, o ritmo e o caminho: as etapas com as datas, a de agora marcada,
   com os hábitos e as tarefas dela e o "Cheguei nesta etapa" (Marcel, 27/12/2026: plano em etapas completo); depois os compromissos,
   os hábitos e as tarefas do plano todo, rotina, dicas e, no fim, de onde veio (De fora, com a fonte, e De você), tudo em texto. Na proposta, "Em qual área?" e o botão cheio "Começar este plano" no fim. Pausar, retomar, terminar, mudar de área
   e apagar ficam no fim, em texto; apagar tem Desfazer em vez de pedir confirmação. */
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { DIAS_FORA, chegadaDe, diasFora, pedidoMaisLeve } from '../../assistente/refazer';
import { pedidoRevisao, semanaDo, temRevisao } from '../../assistente/revisao';
import { diaEHora, dominio } from '../../components/CartaoPlano';
import { EscolherArea } from '../../components/EscolherArea';
import { etapaAtual, etapasDe, fimDoPlano, pedidoProximaEtapa, type EtapaComDatas } from '../../dados/etapas';
import { Acao, BlocoCab, Botao, Desfazer, Frase, Item, LinhaBloco, Secao, Tela, Titulo } from '../../components/ui';
import { curto, diasPorExtenso, entre, hoje, somarDias } from '../../dados/datas';
import { chaveTarefa, useLoja } from '../../dados/loja';
import { medidaDe, valor } from '../../dados/medidas';
import type { Habito, Plano, Tarefa } from '../../dados/tipos';

export default function PaginaPlano() {
  const { id, area: areaParam } = useLocalSearchParams<{ id: string; area?: string }>();
  const { planos, feitos, registros, areas, aceitar, mudarStatus, apagar, restaurar, alternar, moverPlano, refazer, chegarEtapa } = useLoja();
  const [chegou, setChegou] = useState<{ antes: Plano; nome: string } | null>(null);
  const [apagado, setApagado] = useState<Plano | null>(null);
  const [mudando, setMudando] = useState(false);
  const p = planos.find(x => x.id === id);
  const [escolhida, setEscolhida] = useState<string | undefined>(p?.area ?? areaParam ?? (areas.length === 1 ? areas[0].id : undefined));

  if (!p)
    return (
      <Tela voltar="/areas" estreito>
        {apagado ? (
          <Desfazer texto="Plano apagado" onDesfazer={() => (restaurar(apagado), setApagado(null))} onFim={() => router.replace('/areas')} />
        ) : (
          <Text className="text-[17px] text-apagado">Este plano não existe mais.</Text>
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
      <Titulo sobre={proposta ? 'Plano proposto' : (area?.nome ?? 'Sem área')} ponto={area?.cor}>
        {p.nome}
      </Titulo>
      <Text className="-mt-1 mb-2 text-[17px] text-apagado">{ritmo}</Text>
      {p.objetivo ? <Frase>{p.objetivo}</Frase> : null}
      {diasFora(p, feitos) >= DIAS_FORA ? (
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
          <BlocoCab titulo={es.length ? 'Hábitos do plano todo' : 'Hábitos'} />
          {p.habitos.filter(h => !daEtapa(h)).map(h => (
            <LinhaHabito key={h.id} plano={p} h={h} proposta={proposta} />
          ))}
        </View>
      ) : null}

      {p.tarefas.some(t => !daEtapa(t)) ? (
        <View className="mt-5">
          <BlocoCab titulo={es.length ? 'Tarefas do plano todo' : 'Tarefas'} />
          {p.tarefas
            .filter(t => !daEtapa(t))
            .sort((a, b) => a.dia - b.dia)
            .map(t => (
              <LinhaTarefa key={t.id} plano={p} t={t} proposta={proposta} feitos={feitos} alternar={alternar} />
            ))}
        </View>
      ) : null}

      {p.rotina.length ? (
        <View className="mt-5">
          <BlocoCab titulo="Rotina do dia" />
          {p.rotina.map(b => (
            <View key={`${b.hora}${b.nome}`} className="min-h-toque flex-row items-center gap-4 py-1.5">
              <Text className="w-12 text-[15px] text-apagado">{b.hora}</Text>
              <Text className="flex-1 text-[17px] text-texto">{b.nome}</Text>
            </View>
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
              Começar este plano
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

      <View className="mt-8 gap-1">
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
        <Acao onPress={() => setApagado(apagar(p.id) ?? null)}>Apagar</Acao>
      </View>
      {chegou ? <Desfazer texto={`Chegou: ${chegou.nome}`} onDesfazer={() => (restaurar(chegou.antes), setChegou(null))} onFim={() => setChegou(null)} /> : null}
    </Tela>
  );
}

/* "Você ficou N dias fora. Tudo bem." e os 3 caminhos, cada um com a data de chegada (calculada no código) */
function Fora({ plano: p, dias, refazer }: { plano: Plano; dias: number; refazer: (id: string, empurrar: number) => void }) {
  if (dias < DIAS_FORA) return null;
  return (
    <View className="mb-2 mt-4">
      <Frase>Você ficou {dias} dias fora. Tudo bem.</Frase>
      <Text className="-mt-3 mb-1 text-[17px] text-apagado">Escolha como seguir:</Text>
      <Acao onPress={() => refazer(p.id, dias)}>{`Continuar de onde parei, chegando em ${curto(chegadaDe(p, dias))}`}</Acao>
      <Acao
        onPress={() => {
          refazer(p.id, 0);
          router.push({ pathname: '/conversa', params: { texto: pedidoMaisLeve(p, dias), substitui: p.id, ...(p.area ? { area: p.area } : null) } });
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
      <Acao href={{ pathname: '/conversa', params: { texto: pedidoRevisao(p, s), ...(p.area ? { area: p.area } : null) } }}>Revisar a semana com o Nivo</Acao>
    </View>
  );
}

/* um hábito do plano (abre a página dele) */
function LinhaHabito({ plano: p, h, proposta }: { plano: Plano; h: Habito; proposta: boolean }) {
  const m = medidaDe(h);
  return (
    <LinhaBloco
      nome={h.nome}
      estado={m ? `${valor(m.alvo, m.unidade)} por dia` : (h.alvo ?? diasPorExtenso(h.dias))}
      href={proposta ? undefined : { pathname: '/habito/[plano]/[id]', params: { plano: p.id, id: h.id } }}
    />
  );
}

/* uma tarefa do plano, com o círculo de marcar */
function LinhaTarefa(o: { plano: Plano; t: Tarefa; proposta: boolean; feitos: Record<string, number>; alternar: (k: string) => void }) {
  const k = chaveTarefa(o.plano.id, o.t.id);
  return <Item titulo={o.t.nome} detalhe={curto(somarDias(o.plano.inicio, o.t.dia))} feito={k in o.feitos} onMarcar={o.proposta ? undefined : () => o.alternar(k)} />;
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
        const estado = e.chegou ? `chegou ${curto(e.chegou)}` : periodo(e);
        return (
          <View key={e.id} className={agora ? 'mb-2' : undefined}>
            <LinhaBloco nome={`${i + 1}. ${e.nome}`} estado={estado} destaque={agora} />
            {agora ? (
              <View className="pb-1">
                {e.cheguei ? <Text className="-mt-1 pb-1 text-[15px] text-apagado">Cheguei: {e.cheguei}</Text> : null}
                {hs.map(o.habito)}
                {ts.map(o.tarefa)}
                {!o.proposta && !hs.length && !ts.length ? (
                  <>
                    <Text className="py-1 text-[17px] leading-6 text-texto">Esta etapa ainda não tem hábitos nem tarefas.</Text>
                    <Acao href={{ pathname: '/conversa', params: { texto: pedidoProximaEtapa(p, e, i + 1), etapaDe: p.id, etapa: e.id, ...(p.area ? { area: p.area } : null) } }}>
                      Montar esta etapa com o Nivo
                    </Acao>
                    <Acao href={{ pathname: '/plano/editar', params: { id: p.id } }}>Montar eu mesmo</Acao>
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
