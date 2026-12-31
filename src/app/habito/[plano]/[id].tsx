/* A página de um hábito, trazida do Pessoal do Homya (a janela do hábito, Constância e Desempenho), no tema Caderno:
   o dia de hoje com o "+" e o "−" (hábito que se mede) ou o marcar; as últimas 4 semanas em bolinhas, sem sequência que zera;
   a Evolução (gráfico, recordes, o que ajuda ou atrapalha, em blocos/habitos/Evolucao.tsx); e, em Editar (no alto), "Como medir", para trocar a unidade e o alvo. Tudo com o que a pessoa anotou, nada inventado.
   No fim, "Apagar este hábito", com Desfazer (Marcel, 28/12/2026: direto no hábito, não escondido no Editar do plano). */
import { router, useLocalSearchParams } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Acao, Botao, Campo, Desfazer, Ficha, Marcar, Secao, Tela, Titulo } from '../../../components/ui';
import { medidaDoMes } from '../../../compartilhar/contas';
import { diaDaSemana, diasPorExtenso, entre, hoje, SEMANA_CURTA, somarDias } from '../../../dados/datas';
import { chaveHabito, useLoja, type ItemTirado } from '../../../dados/loja';
import { maisPasso, medidaDe, PRONTAS, progresso, valor as fmt } from '../../../dados/medidas';
import { COR } from '../../../tema/cores';
import { PorTipo, SemMedida, type TipoSemMedida } from '../../../blocos/habitos/PorTipo';
import { useExtras } from '../../../blocos/habitos/guardar';
import { FichasEditar, TreinoHoje } from '../../../blocos/habitos/Treino';
import { textoDoAlvo } from '../../../blocos/habitos/agora';
import { pararDo } from '../../../blocos/habitos/tipos';
import { CampoDia } from '../../../components/CampoDia';
import { Evolucao } from '../../../blocos/habitos/Evolucao';
import { comecoDe, type Fonte, type Outro } from '../../../blocos/habitos/evolucao';

const SEMANAS = 4;

export default function PaginaHabito() {
  const { plano: planoId, id } = useLocalSearchParams<{ plano: string; id: string }>();
  const { planos, feitos, registros, areas, somar, definirValor, marcar, mudarHabito, tirarDoPlano, devolverAoPlano } = useLoja();
  const [apagado, setApagado] = useState<ItemTirado | null>(null);
  const p = planos.find(x => x.id === planoId);
  const h = p?.habitos.find(x => x.id === id);
  const [alvoTexto, setAlvoTexto] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [editando, setEditando] = useState(false);
  const extras = useExtras();

  if (apagado)
    return (
      <Tela voltar={p ? `/plano/${p.id}` : '/'} estreito>
        <Titulo>Hábito apagado</Titulo>
        <Desfazer texto={`"${apagado.habito?.nome}" apagado`} onDesfazer={() => (devolverAoPlano(apagado), setApagado(null))} onFim={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </Tela>
    );
  if (!p || !h)
    return (
      <Tela voltar="/" estreito>
        <Text className="text-base text-apagado">Este hábito não existe mais.</Text>
      </Tela>
    );

  const m = medidaDe(h);
  /* parar de e peso não têm medida: o tipo fica guardado junto com os dados deles (frente 02) */
  const tipoExtra = String(extras.de(`${p.id}:${h.id}`).tipo ?? h.tipo ?? '');
  const semMedida: TipoSemMedida | null = !m && (tipoExtra === 'quit' || tipoExtra === 'numero') ? tipoExtra : null;
  /* treino: marca o dia e tem as fichas, as séries e a carga (Marcel, 27/12/2026) */
  const treino = !m && tipoExtra === 'gym';
  const dia = hoje();
  const chave = chaveHabito(dia, p.id, h.id);
  const valor = registros[chave] ?? 0;
  const vale = (d: string) => {
    const n = entre(p.inicio, d);
    return n >= 0 && n < p.semanas * 7 && h.dias.includes(diaDaSemana(d)) && p.status === 'ativo';
  };
  const hojeVale = vale(dia);
  const feitoHoje = chave in feitos || (!!m && valor >= m.alvo);

  /* as últimas 4 semanas, de domingo a sábado, terminando na semana de hoje */
  const inicio = somarDias(dia, -diaDaSemana(dia) - (SEMANAS - 1) * 7);
  const dias = Array.from({ length: SEMANAS * 7 }, (_, i) => somarDias(inicio, i));
  const passados = dias.filter(d => d <= dia);
  const previstos = passados.filter(d => vale(d) || chaveHabito(d, p.id, h.id) in feitos);
  const noAlvo = previstos.filter(d => chaveHabito(d, p.id, h.id) in feitos).length;

  /* a evolução (31/12/2026): o mesmo dia a dia das bolinhas, desde o começo do plano */
  const fonte: Fonte = {
    comeco: comecoDe(p.inicio, dia),
    previsto: vale,
    valor: d => (m ? (registros[chaveHabito(d, p.id, h.id)] ?? 0) : chaveHabito(d, p.id, h.id) in feitos ? 1 : 0),
    feito: d => chaveHabito(d, p.id, h.id) in feitos || (!!m && (registros[chaveHabito(d, p.id, h.id)] ?? 0) >= m.alvo),
    alvo: m ? m.alvo : null,
    fmt: v => (m ? fmt(v, m.unidade) : String(v)),
  };
  /* os outros hábitos ativos da pessoa, para o "anda junto" */
  const outros: Outro[] = planos
    .filter(x => x.status === 'ativo')
    .flatMap(x => x.habitos.filter(y => !(x.id === p.id && y.id === h.id)).map(y => ({ nome: y.nome, fez: (d: string) => chaveHabito(d, x.id, y.id) in feitos || (registros[chaveHabito(d, x.id, y.id)] ?? 0) > 0 })));

  const trocarMedida = (unidade: string | null, tipo = '') => {
    extras.gravar(`${p.id}:${h.id}`, { tipo });
    setErro('');
    setAlvoTexto(null);
    const comTipo = tipo === 'quit' || tipo === 'numero' || tipo === 'gym' ? { tipo: tipo as 'quit' | 'numero' | 'gym' } : { tipo: undefined };
    if (!unidade) return mudarHabito(p.id, h.id, { medida: null, ...comTipo });
    const pr = PRONTAS.find(x => x.unidade === unidade)!;
    mudarHabito(p.id, h.id, { medida: { unidade: pr.unidade, alvo: pr.alvo, passo: pr.passo }, tipo: undefined });
  };
  /* devolve false quando o alvo escrito não vale (o Editar fica aberto, com o erro embaixo do campo) */
  const salvarAlvo = () => {
    if (!m || alvoTexto === null) return true;
    const n = Number(alvoTexto.replace(',', '.'));
    if (!(n > 0 && n < 1e6)) return (setErro('Use um número maior que zero, como 2000 ou 1,5.'), false);
    setErro('');
    mudarHabito(p.id, h.id, { medida: { ...m, alvo: n, passo: Math.min(m.passo, n) } });
    setAlvoTexto(null);
    return true;
  };

  /* curadoria (27/12/2026): usar fica na página; configurar (como medir e o alvo) vai para o Editar, no alto, como no plano */
  const botaoAlto = (rotulo: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" className="-mr-1 min-h-toque justify-center px-1 active:opacity-70">
      <Text className="text-[17px] font-semibold text-texto">{rotulo}</Text>
    </Pressable>
  );
  if (editando)
    return (
      <Tela voltar={`/plano/${p.id}`} estreito direita={botaoAlto('Pronto', () => salvarAlvo() && setEditando(false))}>
        <Titulo sobre="Editar" ponto={areas.find(a => a.id === p.area)?.cor}>
          {h.nome}
        </Titulo>
        <Secao>Como medir</Secao>
        <View className="flex-row flex-wrap gap-2">
          <Ficha ativa={!m && !semMedida && !treino} onPress={() => trocarMedida(null)}>
            Só marcar
          </Ficha>
          <Ficha ativa={treino} onPress={() => trocarMedida(null, 'gym')}>
            Treino
          </Ficha>
          <Ficha ativa={semMedida === 'quit'} onPress={() => trocarMedida(null, 'quit')}>
            Dias sem fazer
          </Ficha>
          <Ficha ativa={semMedida === 'numero'} onPress={() => trocarMedida(null, 'numero')}>
            Peso
          </Ficha>
          {/* unidade que a IA do Nivo criou (flexões, clientes…): aparece marcada ao lado das prontas */}
          {m && !PRONTAS.some(pr => pr.unidade === m.unidade) ? <Ficha ativa onPress={() => {}}>{m.unidade[0].toUpperCase() + m.unidade.slice(1)}</Ficha> : null}
          {PRONTAS.map(pr => (
            <Ficha key={pr.unidade} ativa={m?.unidade === pr.unidade} onPress={() => trocarMedida(pr.unidade)}>
              {pr.rotulo}
            </Ficha>
          ))}
        </View>
        {m ? (
          <View className="mt-5">
            <Campo
              rotulo={`Alvo por dia (${m.unidade})`}
              keyboardType="decimal-pad"
              value={alvoTexto ?? String(m.alvo).replace('.', ',')}
              onChangeText={setAlvoTexto}
              onBlur={salvarAlvo}
              onSubmitEditing={salvarAlvo}
              returnKeyType="done"
            />
            {erro ? <Text className="-mt-2 mb-3 text-sm text-perigo">{erro}</Text> : null}
            <Text className="text-sm text-apagado">
              Cada toque no + soma {fmt(m.passo, m.unidade)}. Hoje: {progresso(valor, m)}.
            </Text>
          </View>
        ) : null}
        {treino ? <FichasEditar habito={`${p.id}:${h.id}`} aoMudarDias={d => mudarHabito(p.id, h.id, { dias: d })} /> : null}
        {/* o começo da contagem pode ser qualquer dia até hoje: "parei em 10 de março" (Marcel, 28/12/2026) */}
        {semMedida === 'quit' ? (
          <View className="mt-5">
            <CampoDia
              rotulo="Contando desde"
              dia={pararDo(extras.de(`${p.id}:${h.id}`).parar, h.desde, p.inicio <= dia ? p.inicio : dia).desde}
              maximo={dia}
              onDia={d => d && mudarHabito(p.id, h.id, { desde: d })}
            />
          </View>
        ) : null}
      </Tela>
    );

  return (
    <Tela voltar={`/plano/${p.id}`} estreito direita={botaoAlto('Editar', () => setEditando(true))}>
      <Titulo sobre={p.nome} ponto={areas.find(a => a.id === p.area)?.cor}>
        {h.nome}
      </Titulo>
      <Text className="-mt-1 mb-8 text-[17px] text-apagado">{[m ? `${fmt(m.alvo, m.unidade)} por dia` : textoDoAlvo(h, extras.de(`${p.id}:${h.id}`)), diasPorExtenso(h.dias), h.hora].filter(Boolean).join(' · ')}</Text>

      <Text className="text-sm font-semibold text-texto">{hojeVale ? 'Hoje' : 'Hoje é folga deste hábito. Se fizer, anote assim mesmo.'}</Text>
      {m ? (
        <>
          <Text className="mt-2 text-5xl font-titulo font-bold text-texto" accessibilityLiveRegion="polite">
            {fmt(valor, m.unidade)}
          </Text>
          <Text className="mt-1 text-sm text-apagado">{feitoHoje ? 'Alvo do dia feito' : !hojeVale && valor === 0 ? 'Nada anotado hoje' : `Faltam ${fmt(Math.max(0, m.alvo - valor), m.unidade)}`}</Text>
          <View className="mt-3 h-[3px] bg-fraco">
            <View className="h-[3px] bg-texto" style={{ width: `${Math.min(100, (valor / m.alvo) * 100)}%` }} />
          </View>
          <View className="mt-5 flex-row flex-wrap items-center gap-3">
            <Pressable
              onPress={() => somar(chave, -m.passo, m)}
              disabled={valor <= 0}
              accessibilityRole="button"
              accessibilityLabel={`Tirar ${fmt(m.passo, m.unidade)}`}
              className={`h-12 w-12 items-center justify-center rounded-full border-[1.5px] border-anel ${valor <= 0 ? 'opacity-40' : 'hover:border-apagado'}`}
            >
              <Minus size={20} color={COR.texto} strokeWidth={1.8} />
            </Pressable>
            <Botao onPress={() => somar(chave, m.passo, m)}>{maisPasso(m)}</Botao>
            {!feitoHoje ? (
              <Botao tipo="secundario" onPress={() => somar(chave, m.alvo - valor, m)}>
                Completar
              </Botao>
            ) : null}
          </View>
          <PorTipo
            habito={`${p.id}:${h.id}`}
            dia={dia}
            m={m}
            valor={valor}
            definir={v => definirValor(chave, v, m)}
            somar={d => somar(chave, d, m)}
            mudarAlvo={alvo => mudarHabito(p.id, h.id, { medida: { ...m, alvo, passo: Math.min(m.passo, alvo) } })}
          />
        </>
      ) : semMedida ? (
        <View className="mt-2">
          <SemMedida tipo={semMedida} habito={`${p.id}:${h.id}`} dia={dia} desde={h.desde} inicio={p.inicio} />
        </View>
      ) : (
        <View className="mt-3 flex-row items-center gap-2">
          <Marcar
            feito={feitoHoje}
            onPress={() => marcar({ tipo: 'habito', plano: p, habito: h, chave, feito: feitoHoje, atrasado: false, medida: null, valor: 0 })}
            rotulo={`Marcar ${h.nome} como feito hoje`}
          />
          <Text className="text-base text-texto">{feitoHoje ? 'Feito hoje' : 'Marcar como feito'}</Text>
        </View>
      )}
      {treino ? (
        <TreinoHoje
          habito={`${p.id}:${h.id}`}
          dia={dia}
          editar={() => setEditando(true)}
          aoAnotar={() => { if (!feitoHoje) marcar({ tipo: 'habito', plano: p, habito: h, chave, feito: false, atrasado: false, medida: null, valor: 0 }); }}
        />
      ) : null}

      {!semMedida ? (
        <>
      <Secao>Últimas 4 semanas</Secao>
      <View accessibilityLabel={`${noAlvo} de ${previstos.length} dias previstos feitos nas últimas 4 semanas`}>
        <View className="mb-2 flex-row">
          {SEMANA_CURTA.map(s => (
            <Text key={s} className="flex-1 text-center text-xs text-apagado">
              {s}
            </Text>
          ))}
        </View>
        {Array.from({ length: SEMANAS }, (_, w) => (
          <View key={w} className="mb-2 flex-row">
            {dias.slice(w * 7, w * 7 + 7).map(d => {
              const k = chaveHabito(d, p.id, h.id);
              const feito = k in feitos;
              const parcial = !feito && (registros[k] ?? 0) > 0;
              const cls = d > dia ? '' : feito ? 'bg-texto' : parcial ? 'border-2 border-texto' : ''; // dois desenhos: no alvo e uma parte (curadoria, 27/12/2026)
              return (
                <View key={d} className="flex-1 items-center">
                  <View className={`h-7 w-7 items-center justify-center rounded-full ${cls}`}>
                    {!cls && d !== dia ? <View className="h-1 w-1 rounded-full bg-fraco" /> : null}
                    {d === dia ? <View className={`h-1.5 w-1.5 rounded-full ${feito ? 'bg-lima' : 'bg-texto'}`} /> : null}
                  </View>
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <Text className="mt-1 text-sm text-apagado">Cheia: chegou no alvo. Com contorno: fez uma parte.</Text>

      <View className="mt-8">
        <Evolucao f={fonte} hoje={dia} outros={outros} />
      </View>
      {/* compartilhar (28/12/2026): o que se mede no mês vira um cartão para os stories (peso e quilos ficam de fora) */}
      {medidaDoMes(p, h, registros, dia) ? (
        <View className="mt-6">
          <Acao ir onPress={() => router.push({ pathname: '/compartilhar', params: { tipo: 'medida', plano: p.id, habito: h.id } })}>
            Compartilhar o mês
          </Acao>
        </View>
      ) : null}

        </>
      ) : null}

      <View className="mt-8">
        <Acao perigo onPress={() => setApagado(tirarDoPlano(p.id, { habito: h.id }) ?? null)}>
          Apagar este hábito
        </Acao>
      </View>
    </Tela>
  );
}

