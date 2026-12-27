/* Tarefa (frente 03), no Caderno: o quê → quando → repetir → passos → tempo. Nova (id "nova", com ?area=) tem o botão cheio no
   fim; a que já existe grava a cada mudança e tem "Marcar como feita" e "Apagar" (com Desfazer) em texto. */
import { router, useLocalSearchParams } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { lerDia, lerHora, mostrarDia } from '../../blocos/tarefas/campos';
import { useLoja03 } from '../../blocos/tarefas/loja03';
import * as T from '../../blocos/tarefas/regras';
import { textoRepetir, type Repetir } from '../../blocos/tarefas/repetir';
import { Acao, Botao, Campo, Desfazer, Escolha, Ficha, Frase, Item, Marca, Pequena, Secao, Tela, Titulo } from '../../components/ui';
import { diaDaSemana, hoje, somarDias } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { COR } from '../../tema/cores';

const SEMANA: [number, string][] = [[1, 'seg'], [2, 'ter'], [3, 'qua'], [4, 'qui'], [5, 'sex'], [6, 'sáb'], [0, 'dom']];
type Jeito = 'nao' | 'dia' | 'semana' | 'mes' | 'ano' | 'cada' | 'depois';
const jeitoDe = (r: Repetir | null): Jeito =>
  !r ? 'nao' : r.tipo === 'dias' ? (r.cada === 1 ? 'dia' : 'cada') : r.tipo === 'semana' ? 'semana' : r.tipo === 'mes' ? 'mes' : r.tipo === 'ano' ? 'ano' : 'depois';

/* espera os dados do aparelho antes de montar o formulário (os campos começam com o que está guardado) */
export default function TarefaTelaPronta() {
  const { id, area } = useLocalSearchParams<{ id: string; area?: string }>();
  const f03 = useLoja03();
  if (!f03.pronto) return <Tela voltar="/" estreito>{null}</Tela>;
  return <TarefaTela key={id} id={id} area={area} />;
}

function TarefaTela({ id, area }: { id: string; area?: string }) {
  const f03 = useLoja03();
  const { areas } = useLoja();
  const dia = hoje();
  const salva = f03.tarefas.find(t => t.id === id);
  const novaRef = useRef(T.nova('', { area: area ?? null }));
  const [rascunho, setRascunho] = useState<T.Tarefa>(salva ?? novaRef.current);
  const t = salva ? (rascunho.id === salva.id ? rascunho : salva) : rascunho;
  const [erro, setErro] = useState('');
  const [diaTexto, setDiaTexto] = useState(mostrarDia(t.dia));
  const [escolherDia, setEscolherDia] = useState(!!t.dia && t.dia !== dia && t.dia !== somarDias(dia, 1));
  const [horaTexto, setHoraTexto] = useState(t.hora ? t.hora : '');
  const [ateTexto, setAteTexto] = useState(mostrarDia(t.ate));
  const [passo, setPasso] = useState('');
  const [levou, setLevou] = useState('');
  const [apagada, setApagada] = useState<T.Tarefa | null>(null);
  const [, tique] = useState(0);
  useEffect(() => {
    if (!t.rodando) return;
    const x = setInterval(() => tique(n => n + 1), 30000);
    return () => clearInterval(x);
  }, [t.rodando]);
  useEffect(() => {
    if (salva && rascunho.id !== salva.id) setRascunho(salva);
  }, [salva, rascunho.id]);

  /* a que existe grava na hora; a nova só no "Criar tarefa" */
  const mudar = (n: T.Tarefa) => {
    setRascunho(n);
    if (salva) f03.gravar('tarefas', n);
  };
  const quando = (d: string | null) => mudar(T.marcar(t, d, d ? t.hora : null, d ? t.repetir : null, t.ate));
  const repetir = (r: Repetir | null) => mudar(T.marcar(t, t.dia ?? dia, t.hora, r, t.ate));
  const jeito = jeitoDe(t.repetir);
  const areaDa = areas.find(a => a.id === t.area);

  if (apagada)
    return (
      <Tela voltar="/areas" estreito>
        <Titulo>Tarefa apagada</Titulo>
        <Desfazer texto={`"${apagada.nome}" apagada`} onDesfazer={() => (f03.gravar('tarefas', apagada), setApagada(null))} onFim={() => router.back()} />
      </Tela>
    );
  if (id !== 'nova' && !salva)
    return (
      <Tela voltar="/areas" estreito>
        <Titulo>{f03.pronto ? 'Esta tarefa não existe mais' : ''}</Titulo>
      </Tela>
    );

  const criar = () => {
    if (!t.nome.trim()) return setErro('Escreva o que é para fazer, como "Ligar para o dentista".');
    f03.gravar('tarefas', { ...t, nome: t.nome.trim() });
    router.back();
  };

  return (
    <Tela voltar={areaDa ? `/area/${areaDa.id}` : '/'} estreito>
      <Titulo sobre={areaDa ? areaDa.nome : 'Tarefa'} ponto={areaDa?.cor}>
        {salva ? 'Tarefa' : 'Nova tarefa'}
      </Titulo>
      {salva && t.feita ? (
        <Frase>
          Feita em <Marca>{mostrarDia(t.feita).slice(0, 5)}</Marca>.
        </Frase>
      ) : null}

      <Campo
        rotulo="O quê"
        value={t.nome}
        onChangeText={x => {
          mudar({ ...t, nome: x });
          setErro('');
        }}
        placeholder="Ex.: Ligar para o dentista"
        maxLength={200}
        autoFocus={!salva}
        erro={erro}
      />

      <Secao>Quando</Secao>
      <View className="flex-row flex-wrap gap-x-4" accessibilityRole="radiogroup">
        <Ficha ativa={!t.dia} onPress={() => (setEscolherDia(false), quando(null))}>Sem data</Ficha>
        <Ficha ativa={t.dia === dia && !escolherDia} onPress={() => (setEscolherDia(false), quando(dia))}>Hoje</Ficha>
        <Ficha ativa={t.dia === somarDias(dia, 1) && !escolherDia} onPress={() => (setEscolherDia(false), quando(somarDias(dia, 1)))}>Amanhã</Ficha>
        <Ficha ativa={escolherDia} onPress={() => (setEscolherDia(true), setDiaTexto(mostrarDia(t.dia)))}>Escolher dia</Ficha>
      </View>
      {escolherDia ? (
        <View className="mt-2">
          <Campo
            rotulo="Dia"
            value={diaTexto}
            onChangeText={setDiaTexto}
            onBlur={() => {
              const d = lerDia(diaTexto, dia);
              if (d) quando(d);
            }}
            onSubmitEditing={() => {
              const d = lerDia(diaTexto, dia);
              if (d) quando(d);
            }}
            placeholder="12/03"
            keyboardType="numbers-and-punctuation"
            erro={diaTexto && !lerDia(diaTexto, dia) ? 'Escreva o dia e o mês, como 12/03.' : undefined}
          />
        </View>
      ) : null}

      {t.dia ? (
        <>
          <Secao>Hora</Secao>
          <View className="flex-row gap-x-4">
            <Ficha ativa={!t.hora && horaTexto === ''} onPress={() => (setHoraTexto(''), mudar({ ...t, hora: null }))}>Sem hora</Ficha>
            <Ficha ativa={!!t.hora || horaTexto !== ''} onPress={() => setHoraTexto(t.hora ?? '09:00')}>Escolher hora</Ficha>
          </View>
          {t.hora || horaTexto !== '' ? (
            <View className="mt-2">
              <Campo
                rotulo="Horário"
                value={horaTexto}
                onChangeText={x => {
                  setHoraTexto(x);
                  const h = lerHora(x);
                  if (h) mudar({ ...t, hora: h });
                }}
                placeholder="9h30"
                keyboardType="numbers-and-punctuation"
                erro={horaTexto && !lerHora(horaTexto) ? 'Escreva a hora, como 9h30 ou 14:00.' : undefined}
              />
            </View>
          ) : null}

          <Secao>Repetir</Secao>
          <View accessibilityRole="radiogroup">
            <Escolha ativa={jeito === 'nao'} onPress={() => repetir(null)}>Não repete</Escolha>
            <Escolha ativa={jeito === 'dia'} onPress={() => repetir({ tipo: 'dias', cada: 1 })}>Todo dia</Escolha>
            <Escolha ativa={jeito === 'semana'} onPress={() => repetir({ tipo: 'semana', dias: [diaDaSemana(t.dia!)], cada: 1 })}>
              {jeito === 'semana' ? textoRepetir(t.repetir) : 'Dias da semana'}
            </Escolha>
            {jeito === 'semana' && t.repetir?.tipo === 'semana' ? (
              <View className="mb-2 flex-row flex-wrap gap-x-3">
                {SEMANA.map(([n, nome]) => {
                  const r = t.repetir as Extract<Repetir, { tipo: 'semana' }>;
                  const tem = r.dias.includes(n);
                  return (
                    <Ficha key={n} ativa={tem} onPress={() => (tem && r.dias.length === 1 ? null : repetir({ ...r, dias: tem ? r.dias.filter(x => x !== n) : [...r.dias, n] }))}>
                      {nome}
                    </Ficha>
                  );
                })}
              </View>
            ) : null}
            <Escolha ativa={jeito === 'mes'} onPress={() => repetir({ tipo: 'mes', dia: Number(t.dia!.slice(8, 10)) })}>
              {jeito === 'mes' ? textoRepetir(t.repetir) : 'Todo mês'}
            </Escolha>
            <Escolha ativa={jeito === 'ano'} onPress={() => repetir({ tipo: 'ano' })}>
              {jeito === 'ano' ? textoRepetir(t.repetir, t.inicio ?? undefined) : 'Todo ano'}
            </Escolha>
            <Escolha ativa={jeito === 'cada' || jeito === 'depois'} onPress={() => repetir({ tipo: 'dias', cada: 3 })}>
              {jeito === 'cada' || jeito === 'depois' ? textoRepetir(t.repetir) : 'A cada alguns dias'}
            </Escolha>
            {(jeito === 'cada' || jeito === 'depois') && t.repetir && 'cada' in t.repetir ? (
              <View className="mb-2 flex-row flex-wrap items-center gap-x-3">
                {[2, 3, 7, 15, 30].map(n => (
                  <Ficha key={n} ativa={t.repetir!.tipo !== 'semana' && 'cada' in t.repetir! && t.repetir!.cada === n} onPress={() => repetir({ tipo: jeito === 'depois' ? 'depois' : 'dias', cada: n })}>
                    {`${n} dias`}
                  </Ficha>
                ))}
                <Ficha ativa={jeito === 'depois'} onPress={() => repetir({ tipo: jeito === 'depois' ? 'dias' : 'depois', cada: (t.repetir as { cada: number }).cada })}>
                  contar de quando fizer
                </Ficha>
              </View>
            ) : null}
          </View>
          {t.repetir ? (
            <View className="mt-2">
              <Campo
                rotulo="Até quando (opcional)"
                value={ateTexto}
                onChangeText={x => {
                  setAteTexto(x);
                  const d = lerDia(x, dia);
                  if (!x.trim()) mudar({ ...t, ate: null });
                  else if (d && d >= (t.dia ?? dia)) mudar({ ...t, ate: d });
                }}
                placeholder="Sem fim"
                keyboardType="numbers-and-punctuation"
                erro={ateTexto && !lerDia(ateTexto, dia) ? 'Escreva o dia e o mês, como 30/06.' : undefined}
              />
            </View>
          ) : null}
        </>
      ) : null}

      <Secao>Passos</Secao>
      {t.passos.map(p => (
        <Item
          key={p.id}
          titulo={p.nome}
          feito={p.feito}
          onMarcar={() => mudar(T.marcarPasso(t, p.id))}
          direita={<Pequena onPress={() => mudar(T.semPasso(t, p.id))} rotulo={`Tirar o passo ${p.nome}`}>Tirar</Pequena>}
        />
      ))}
      <View className="min-h-[56px] flex-row items-center gap-3">
        <Plus size={20} color={COR.apagado} strokeWidth={2} />
        <TextInput
          value={passo}
          onChangeText={setPasso}
          onSubmitEditing={() => {
            mudar(T.comPasso(t, passo));
            setPasso('');
          }}
          blurOnSubmit={false}
          placeholder="Adicionar um passo"
          placeholderTextColor={COR.apagado}
          returnKeyType="done"
          accessibilityLabel="Adicionar um passo"
          className="flex-1 py-3 text-texto"
          style={{ fontSize: 17 }}
        />
      </View>

      {salva ? (
        <>
          <Secao>Tempo gasto</Secao>
          <Text className="mb-1 text-[17px] text-texto">
            {t.minutos || t.rodando ? T.textoTempo(t.minutos + (t.rodando ? Math.max(0, Math.round((Date.now() - t.rodando) / 60000)) : 0)) : 'Nada ainda'}
            {t.rodando ? <Text className="text-apagado"> · contando</Text> : null}
          </Text>
          <Acao onPress={() => mudar(t.rodando ? T.desligar(t, Date.now()) : T.ligar(t, Date.now()))}>{t.rodando ? 'Parar o cronômetro' : 'Ligar o cronômetro'}</Acao>
          <View className="mt-2">
            <Campo
              rotulo="Quanto tempo levou (minutos)"
              value={levou}
              onChangeText={setLevou}
              onSubmitEditing={() => {
                const n = Number(levou.replace(',', '.'));
                if (n > 0) mudar(T.somarTempo(t, n));
                setLevou('');
              }}
              placeholder="25"
              keyboardType="number-pad"
              returnKeyType="done"
            />
          </View>
        </>
      ) : null}

      <View className="mt-6 gap-2">
        {salva ? (
          <>
            {!t.feita ? <Acao onPress={() => (mudar(T.concluir(T.emDia(t, dia), dia)), router.back())}>Marcar como feita</Acao> : <Acao onPress={() => mudar(T.reabrir(t, t.feita!))}>Abrir de novo</Acao>}
            <Acao perigo onPress={() => setApagada(f03.apagar('tarefas', t.id) ?? null)}>Apagar</Acao>
          </>
        ) : (
          <Botao onPress={criar}>Criar tarefa</Botao>
        )}
      </View>
    </Tela>
  );
}
