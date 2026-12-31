/* Frente 02 · a página do treino (Marcel, 27/12/2026): o treino de hoje com a última vez de cada exercício e as séries para anotar,
   e, no Editar do hábito, as fichas (nome, dias e exercícios). Caderno: texto, campos e ações em texto; nada de cartão.
   Usar fica na página; montar as fichas, no Editar (curadoria de 27/12/2026). As contas estão em ./treino.ts. */
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, Vibration, View } from 'react-native';
import { Acao, Campo, Desfazer, Ficha, LinhaBloco, Marca, Marcar, Redondo, Secao } from '../../components/ui';
import { curto, novoId, SEMANA_CURTA, diasPorExtenso } from '../../dados/datas';
import { useExtras } from './guardar';
import { lerNumero } from './tipos';
import {
  alternarDia, anotar, DESCANSO_PADRAO, diasDoTreino, doDia, fichaDoDia, idDoExercicio, lerSeries, lerTreino, mudarFicha, nomeDo, novoExercicio, pesoTexto, recorde,
  relogio, resumoDoPeriodo, seriesIniciais, seriesTexto, sugestao, ultimaVez, ultimosDias, valorTexto, type FeitoTreino, type Serie, type Treino,
} from './treino';

const Nota = ({ children }: { children: string }) => <Text className="mt-0.5 text-[15px] text-apagado">{children}</Text>;
const num = (n: number) => (n ? String(n).replace('.', ',') : '');

/* ---------- a página: o treino de hoje ---------- */
export function TreinoHoje({ habito, dia, aoAnotar, editar }: { habito: string; dia: string; aoAnotar: () => void; editar: () => void }) {
  const [plano, hab] = habito.split(':');
  const { pronto, de, gravar } = useExtras();
  const t = lerTreino(de(habito).treino);
  const h = lerSeries(de(habito).series);
  const doDiaFicha = fichaDoDia(t, dia);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const [antes, setAntes] = useState<FeitoTreino[]>();
  if (!pronto) return null;

  if (!t.ex.length)
    return (
      <>
        <Secao>Treino</Secao>
        <Text className="text-[17px] text-texto">Monte as suas fichas com os exercícios para anotar as séries e a carga.</Text>
        <Acao ir onPress={editar}>Montar as fichas</Acao>
      </>
    );

  /* a ficha escolhida aqui, ou a do dia (sem fichas, todos os exercícios) */
  const ficha = escolhida ? (t.fichas.find(f => f.id === escolhida) ?? null) : doDiaFicha;
  const ids = ficha ? ficha.ex : [];
  const salvar = (novo: FeitoTreino[]) => gravar(habito, { series: JSON.stringify(novo) });
  const dias = ultimosDias(h.filter(x => x.dia < dia), 3);
  const semana = resumoDoPeriodo(h, dia, 'semana');
  const mes = resumoDoPeriodo(h, dia, 'mes');
  /* os recordes: cada exercício que já tem série anotada, na ordem das fichas */
  const recordes = t.ex.map(e => ({ e, r: recorde(h, e.id) })).filter(x => x.r);
  const abrirEx = (ex: string) => router.push({ pathname: '/exercicio', params: { plano, habito: hab, ex } });
  const descanso = t.descanso ?? DESCANSO_PADRAO;

  return (
    <>
      <Secao>Treino de hoje</Secao>
      {t.fichas.length > 1 || (t.fichas.length && !doDiaFicha) ? (
        <View className="-mt-1 mb-2 flex-row flex-wrap gap-x-3">
          {t.fichas.map(f => (
            <Ficha key={f.id} ativa={ficha?.id === f.id} onPress={() => (setEscolhida(f.id), setAberto(null))}>
              {f.nome || 'Treino'}
            </Ficha>
          ))}
        </View>
      ) : null}
      {ficha && ficha.id !== 'todos' && ficha.dias.length ? <Nota>{`Ficha de ${diasPorExtenso(ficha.dias)}`}</Nota> : null}
      {!ids.length ? <Text className="mt-2 text-[17px] text-texto">Hoje não tem ficha. Escolha uma acima se for treinar.</Text> : null}
      <View className="mt-2">
        {ids.map(id => (
          <Exercicio
            key={id}
            t={t}
            h={h}
            ex={id}
            dia={dia}
            aberto={aberto === id}
            abrir={() => setAberto(aberto === id ? null : id)}
            descanso={descanso}
            anotarSeries={(s, fechar) => {
              if (fechar) setAntes(h);
              salvar(anotar(h, dia, id, s));
              if (fechar) setAberto(null);
              if (s.length) aoAnotar();
            }}
          />
        ))}
      </View>
      <Nota>{`Ao marcar uma série, começa o descanso de ${relogio(descanso)}.`}</Nota>

      {/* os números (como o Homya): a semana e o mês, em texto grande, sem cartão */}
      {mes.treinos ? (
        <>
          <Secao>Seus números</Secao>
          <View className="flex-row">
            <Numero rotulo="Treinos na semana" valor={String(semana.treinos)} />
            <Numero rotulo="Volume na semana" valor={semana.volume ? pesoTexto(semana.volume) : '—'} />
            <Numero rotulo="Treinos no mês" valor={String(mes.treinos)} />
          </View>
        </>
      ) : null}

      {recordes.length ? (
        <>
          <Secao>Recordes</Secao>
          {recordes.map(({ e, r }) => (
            <LinhaBloco key={e.id} nome={e.nome} estado={valorTexto(r!.v, r!.un)} destaque={r!.dia === dia} onPress={() => abrirEx(e.id)} />
          ))}
          <Nota>Toque num exercício para ver a evolução.</Nota>
        </>
      ) : null}

      {dias.length ? (
        <>
          <Secao>Últimos treinos</Secao>
          {dias.map(d => (
            <View key={d.dia} className="mb-3">
              <Text className="text-[17px] font-semibold text-texto">{curto(d.dia)}</Text>
              {d.itens.map(x => (
                <Nota key={x.ex}>{`${nomeDo(t, x.ex)}: ${seriesTexto(x.s)}`}</Nota>
              ))}
            </View>
          ))}
        </>
      ) : null}
      {antes ? <Desfazer texto="Séries anotadas." onDesfazer={() => (salvar(antes), setAntes(undefined))} onFim={() => setAntes(undefined)} /> : null}
    </>
  );
}

function Exercicio({ t, h, ex, dia, aberto, abrir, anotarSeries, descanso }: {
  t: Treino; h: FeitoTreino[]; ex: string; dia: string; aberto: boolean; abrir: () => void; anotarSeries: (s: Serie[], fechar: boolean) => void; descanso: number;
}) {
  const e = t.ex.find(x => x.id === ex);
  const hoje = doDia(h, ex, dia);
  const u = ultimaVez(h, ex, dia);
  const sug = sugestao(e, u);
  /* bateu o recorde hoje: o recorde de antes de hoje ficou para trás */
  const rec = recorde(h, ex);
  const antes = recorde(h.filter(x => x.dia < dia), ex);
  const bateu = !!hoje && !!rec && rec.dia === dia && (!antes || rec.v > antes.v) && !!u;
  const detalhe = hoje
    ? `Hoje: ${seriesTexto(hoje.s)}`
    : u
      ? `Última vez: ${seriesTexto(u.s)}, ${curto(u.dia)}${sug ? ` · ${sug}` : ''}`
      : 'Primeira vez';
  return (
    <View className="mb-1">
      <Pressable onPress={abrir} accessibilityRole="button" accessibilityState={{ expanded: aberto }} className="min-h-toque justify-center py-1.5 active:opacity-70">
        <Text className={`text-[17px] ${hoje ? 'font-semibold' : ''} text-texto`}>
          {nomeDo(t, ex)}
          {bateu ? <Text className="font-semibold">{'  '}<Marca>Recorde</Marca></Text> : null}
        </Text>
        <Nota>{detalhe}</Nota>
      </Pressable>
      {aberto ? <Series inicio={hoje?.s ?? seriesIniciais(e, u)} feitasAntes={hoje?.s.length ?? 0} descanso={descanso} anotarSeries={anotarSeries} /> : null}
    </View>
  );
}

/* as séries de um exercício: o peso e as repetições de cada uma, começando com as da última vez. O círculo à direita marca a série
   feita (grava na hora, como no Homya) e começa o descanso; "Anotar" grava todas de uma vez para quem anota no fim */
function Series({ inicio, feitasAntes, descanso, anotarSeries }: { inicio: Serie[]; feitasAntes: number; descanso: number; anotarSeries: (s: Serie[], fechar: boolean) => void }) {
  const [linhas, setLinhas] = useState(inicio.map((s, i) => ({ kg: num(s.kg), r: String(s.r || ''), feita: i < feitasAntes })));
  const [erro, setErro] = useState('');
  const [fim, setFim] = useState<number | null>(null); // quando o descanso acaba (Date.now() em ms)
  const mudar = (i: number, campo: 'kg' | 'r', v: string) => setLinhas(l => l.map((x, j) => (j === i ? { ...x, [campo]: v } : x)));
  const ler = (x: { kg: string; r: string }) => ({ kg: lerNumero(x.kg) || 0, r: lerNumero(x.r) || 0 });
  const conferir = (s: Serie[]) => (s.some(x => x.kg < 0 || x.kg > 1000 || x.r > 500) ? 'Confira os números: peso até 1000 kg e até 500 repetições.' : '');
  const pronto = () => {
    const s = linhas.map(ler).filter(x => x.r > 0);
    if (!s.length) return setErro('Escreva as repetições de pelo menos uma série.');
    const e = conferir(s);
    if (e) return setErro(e);
    setErro('');
    anotarSeries(s, true);
  };
  const marcar = (i: number) => {
    const x = ler(linhas[i]);
    if (!linhas[i].feita && !(x.r > 0)) return setErro(`Escreva as repetições da série ${i + 1} antes de marcar.`);
    const e = conferir([x]);
    if (e) return setErro(e);
    setErro('');
    const novas = linhas.map((y, j) => (j === i ? { ...y, feita: !y.feita } : y));
    setLinhas(novas);
    const feitas = novas.filter(y => y.feita).map(ler).filter(y => y.r > 0);
    const todas = novas.every(y => y.feita);
    anotarSeries(feitas, todas);
    /* marcou (e ainda tem série): começa o descanso; desmarcou: para */
    setFim(!linhas[i].feita && !todas ? Date.now() + descanso * 1000 : null);
  };
  return (
    <View className="mb-3 mt-1">
      {linhas.map((x, i) => (
        <View key={i} className="flex-row items-end gap-3">
          <Text className={`mb-7 w-14 text-[15px] ${x.feita ? 'font-semibold text-texto' : 'text-apagado'}`}>{`Série ${i + 1}`}</Text>
          {/* os nomes dos campos só na primeira série (as outras têm o nome para o leitor de tela) */}
          <View className="flex-1">
            <Campo rotulo={i ? '' : 'Peso (kg)'} accessibilityLabel={`Peso da série ${i + 1}, em kg`} inputMode="decimal" value={x.kg} onChangeText={v => mudar(i, 'kg', v)} placeholder="0" />
          </View>
          <View className="flex-1">
            <Campo rotulo={i ? '' : 'Repetições'} accessibilityLabel={`Repetições da série ${i + 1}`} inputMode="numeric" value={x.r} onChangeText={v => mudar(i, 'r', v)} placeholder="10" />
          </View>
          <View className="mb-5">
            <Marcar feito={x.feita} onPress={() => marcar(i)} rotulo={`Marcar a série ${i + 1} como feita`} />
          </View>
        </View>
      ))}
      {fim ? <Descanso fim={fim} total={descanso} somar={s => setFim(f => (f ? f + s * 1000 : f))} parar={() => setFim(null)} /> : null}
      <View className="flex-row items-center gap-3">
        <Redondo sinal="menos" rotulo="Tirar a última série" onPress={() => setLinhas(l => (l.length > 1 && !l[l.length - 1].feita ? l.slice(0, -1) : l))} />
        <Redondo sinal="mais" rotulo="Mais uma série" onPress={() => setLinhas(l => (l.length < 12 ? [...l, { ...(l[l.length - 1] ?? { kg: '', r: '' }), feita: false }] : l))} />
        <Text className="text-[15px] text-apagado">{`${linhas.filter(x => x.feita).length} de ${linhas.length} ${linhas.length === 1 ? 'série' : 'séries'}`}</Text>
      </View>
      {erro ? <Text className="mt-2 text-sm text-perigo">{erro}</Text> : null}
      <Acao destaque onPress={pronto}>Anotar todas</Acao>
    </View>
  );
}

/* o descanso: o tempo que falta em número grande, a barra fina de tinta, +30 s e Pular. No fim, vibra e diz que é a hora da próxima */
function Descanso({ fim, total, somar, parar }: { fim: number; total: number; somar: (s: number) => void; parar: () => void }) {
  const falta = () => Math.max(0, Math.ceil((fim - Date.now()) / 1000));
  const [s, setS] = useState(falta);
  const [maior, setMaior] = useState(total); // com o +30 s, a barra conta do maior
  useEffect(() => {
    setS(falta());
    const t = setInterval(() => {
      const n = falta();
      setS(n);
      setMaior(m => Math.max(m, n));
      if (n <= 0) {
        clearInterval(t);
        Vibration.vibrate([0, 200, 100, 200]);
      }
    }, 250);
    return () => clearInterval(t);
  }, [fim]); // eslint-disable-line react-hooks/exhaustive-deps
  const acabou = s <= 0;
  return (
    <View className="mb-3 mt-1" accessibilityLiveRegion="polite">
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text className="text-[15px] text-apagado">{acabou ? 'Descanso acabou' : 'Descanso'}</Text>
          <Text className="font-titulo text-[34px] font-bold leading-[40px] text-texto" style={{ fontVariant: ['tabular-nums'] }}>
            {acabou ? <Marca>Próxima série</Marca> : relogio(s)}
          </Text>
        </View>
        {!acabou ? <Acao onPress={() => somar(30)}>+30 s</Acao> : null}
        <Acao onPress={parar}>{acabou ? 'Fechar' : 'Pular'}</Acao>
      </View>
      <View className="mt-2 h-[3px] bg-fraco">
        <View className="h-[3px] bg-texto" style={{ width: `${Math.min(100, (1 - s / maior) * 100)}%` }} />
      </View>
    </View>
  );
}

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View className="flex-1 pr-3">
      <Text className="text-2xl font-titulo font-bold text-texto">{valor}</Text>
      <Text className="mt-0.5 text-sm text-apagado">{rotulo}</Text>
    </View>
  );
}

/* ---------- o Editar: as fichas ---------- */
export function FichasEditar({ habito, aoMudarDias }: { habito: string; aoMudarDias: (dias: number[]) => void }) {
  const { pronto, de, gravar } = useExtras();
  const [novo, setNovo] = useState<Record<string, string>>({});
  const [antes, setAntes] = useState<{ t: Treino; texto: string }>();
  if (!pronto) return null;
  const t = lerTreino(de(habito).treino);
  const salvar = (n: Treino, desfazer?: string) => {
    if (desfazer) setAntes({ t, texto: desfazer });
    gravar(habito, { treino: JSON.stringify(n) });
    /* os dias do hábito seguem os dias das fichas */
    const dias = (x: Treino) => diasDoTreino(x).join();
    if (dias(n) !== dias(t)) aoMudarDias(diasDoTreino(n));
  };
  const porExercicio = (fid: string) => {
    const nome = (novo[fid] ?? '').trim();
    if (!nome) return;
    const com = novoExercicio(t, nome, novoId());
    const id = idDoExercicio(com, nome)!;
    salvar({ ...com, fichas: com.fichas.map(f => (f.id === fid && !f.ex.includes(id) ? { ...f, ex: [...f.ex, id] } : f)) });
    setNovo(v => ({ ...v, [fid]: '' }));
  };
  return (
    <>
      <Secao>Fichas</Secao>
      <Text className="-mt-1 mb-3 text-[15px] text-apagado">Cada ficha tem os dias e os exercícios. No dia, a página mostra a ficha dele.</Text>
      {t.fichas.map((f, i) => (
        <View key={f.id} className="mb-6">
          <Campo rotulo={`Ficha ${i + 1}`} value={f.nome} onChangeText={v => salvar(mudarFicha(t, f.id, { nome: v }))} placeholder="Ex.: Pernas" />
          <View className="-mt-2 mb-2 flex-row flex-wrap gap-x-2">
            {SEMANA_CURTA.map((s, wd) => (
              <Ficha key={s} ativa={f.dias.includes(wd)} onPress={() => salvar(alternarDia(t, f.id, wd))}>
                {s}
              </Ficha>
            ))}
          </View>
          {f.ex.map(id => (
            <View key={id} className="min-h-toque flex-row items-center justify-between">
              <Text className="flex-1 text-[17px] text-texto">{nomeDo(t, id)}</Text>
              <Pressable
                onPress={() => salvar(mudarFicha(t, f.id, { ex: f.ex.filter(x => x !== id) }), `${nomeDo(t, id)} saiu da ficha.`)}
                accessibilityRole="button"
                accessibilityLabel={`Tirar ${nomeDo(t, id)} da ficha`}
                className="min-h-toque justify-center px-1 active:opacity-70"
              >
                <Text className="text-[15px] font-semibold text-perigo">Tirar</Text>
              </Pressable>
            </View>
          ))}
          <Campo
            rotulo="Novo exercício"
            value={novo[f.id] ?? ''}
            onChangeText={v => setNovo(x => ({ ...x, [f.id]: v }))}
            onSubmitEditing={() => porExercicio(f.id)}
            returnKeyType="done"
            placeholder="Ex.: Agachamento"
          />
          {(novo[f.id] ?? '').trim() ? <Acao mais onPress={() => porExercicio(f.id)}>Pôr na ficha</Acao> : null}
          <Acao perigo onPress={() => salvar({ ...t, fichas: t.fichas.filter(x => x.id !== f.id) }, `Ficha ${f.nome || i + 1} apagada.`)}>Apagar a ficha</Acao>
        </View>
      ))}
      <Acao mais onPress={() => salvar({ ...t, fichas: [...t.fichas, { id: novoId(), nome: '', dias: [], ex: [] }] })}>Nova ficha</Acao>
      <View className="mt-4">
        <Campo
          rotulo="Descanso entre séries (segundos)"
          inputMode="numeric"
          value={t.descanso ? String(t.descanso) : ''}
          onChangeText={v => { const n = Math.round(lerNumero(v)); salvar({ ...t, ...(n > 0 && n <= 600 ? { descanso: n } : { descanso: undefined }) }); }}
          placeholder="Ex.: 90"
        />
      </View>
      {antes ? <Desfazer texto={antes.texto} onDesfazer={() => (salvar(antes.t), setAntes(undefined))} onFim={() => setAntes(undefined)} /> : null}
    </>
  );
}
