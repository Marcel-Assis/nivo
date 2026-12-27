/* A página de um plano (Caderno): "● Área" em cinza, o nome grande, o ritmo e o caminho (etapas com a de agora marcada e o "cheguei",
   compromissos, hábitos, tarefas com data, rotina, dicas) e, no fim, de onde veio (De fora, com a fonte, e De você), tudo em texto. Na proposta, "Em qual área?" e o botão cheio "Começar este plano" no fim. Pausar, retomar, terminar, mudar de área
   e apagar ficam no fim, em texto; apagar tem Desfazer em vez de pedir confirmação. */
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { DIAS_FORA, chegadaDe, diasFora, pedidoMaisLeve } from '../../assistente/refazer';
import { pedidoRevisao, semanaDo, temRevisao } from '../../assistente/revisao';
import { diaEHora, dominio } from '../../components/CartaoPlano';
import { EscolherArea } from '../../components/EscolherArea';
import { Acao, BlocoCab, Botao, Desfazer, Frase, Item, LinhaBloco, Secao, Tela, Titulo } from '../../components/ui';
import { curto, diasPorExtenso, entre, hoje, somarDias } from '../../dados/datas';
import { chaveTarefa, useLoja } from '../../dados/loja';
import { medidaDe, valor } from '../../dados/medidas';
import type { Plano } from '../../dados/tipos';

export default function PaginaPlano() {
  const { id, area: areaParam } = useLocalSearchParams<{ id: string; area?: string }>();
  const { planos, feitos, registros, areas, aceitar, mudarStatus, apagar, restaurar, alternar, moverPlano, refazer } = useLoja();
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
  const fim = somarDias(p.inicio, p.semanas * 7 - 1);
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

      {p.etapas?.length ? <Etapas plano={p} semana={proposta ? 1 : semana} /> : null}

      {p.compromissos?.length ? (
        <View className="mt-5">
          <BlocoCab titulo={p.compromissos.length === 1 ? 'Compromisso' : 'Compromissos'} />
          {p.compromissos.map(c => (
            <LinhaBloco key={c.dia + c.nome} nome={c.nome} estado={diaEHora(c.dia, c.hora)} />
          ))}
        </View>
      ) : null}

      <View className="mt-5">
        <BlocoCab titulo="Hábitos" />
        {p.habitos.map(h => {
          const m = medidaDe(h);
          return (
            <LinhaBloco
              key={h.id}
              nome={h.nome}
              estado={m ? `${valor(m.alvo, m.unidade)} por dia` : (h.alvo ?? diasPorExtenso(h.dias))}
              href={proposta ? undefined : { pathname: '/habito/[plano]/[id]', params: { plano: p.id, id: h.id } }}
            />
          );
        })}
      </View>

      {p.tarefas.length ? (
        <View className="mt-5">
          <BlocoCab titulo="Tarefas" />
          {[...p.tarefas]
            .sort((a, b) => a.dia - b.dia)
            .map(t => {
              const k = chaveTarefa(p.id, t.id);
              return (
                <Item
                  key={t.id}
                  titulo={t.nome}
                  detalhe={curto(somarDias(p.inicio, t.dia))}
                  feito={k in feitos}
                  onMarcar={proposta ? undefined : () => alternar(k)}
                />
              );
            })}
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

/* as etapas em ordem; a de agora (pelas semanas passadas) fica marcada, com o "cheguei" embaixo */
function Etapas({ plano: p, semana }: { plano: Plano; semana: number }) {
  let fim = 0;
  const agora = p.etapas!.findIndex(e => (fim += e.semanas) >= semana);
  const atual = agora < 0 ? p.etapas!.length - 1 : agora;
  return (
    <View className="mt-5">
      <BlocoCab titulo="Etapas" />
      {p.etapas!.map((e, i) => (
        <View key={`${i}-${e.nome}`}>
          <LinhaBloco nome={`${i + 1}. ${e.nome}`} estado={`${e.semanas} sem`} destaque={i === atual} />
          {i === atual && e.cheguei ? <Text className="-mt-1 pb-1 text-[15px] text-apagado">Cheguei: {e.cheguei}</Text> : null}
        </View>
      ))}
    </View>
  );
}
