/* Remédio (frente 03): nome e dose → horários → dias → até quando. No Hoje, uma linha por dose, na hora dela.
   Parar o tratamento tira do Hoje sem apagar o que já foi tomado. É dado de saúde: fica só com a pessoa (não vai para o Nivo). */
import { Redirect, router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import * as R from '../../blocos/remedios/regras';
import { lerHora } from '../../blocos/tarefas/campos';
import { horaCurta, minutos } from '../../blocos/tarefas/comum';
import { NaoExiste, Pronta, useItem } from '../../blocos/tarefas/telaItem';
import { Acao, Botao, Campo, Desfazer, Ficha, Item, Pequena, Secao, Tela, Titulo } from '../../components/ui';
import { entre, hoje } from '../../dados/datas';
import { COR } from '../../tema/cores';
import { usePortaoSaude } from '../../conta/aceiteSaude';
import { REMEDIOS } from '../../blocos/remedios/ligado';

const SEMANA: [number, string][] = [[1, 'seg'], [2, 'ter'], [3, 'qua'], [4, 'qui'], [5, 'sex'], [6, 'sáb'], [0, 'dom']];

export default function RemedioPronto() {
  if (!REMEDIOS) return <Redirect href="/" />; // fora do app (src/blocos/remedios/ligado.ts)
  return <Pronta>{(id, area) => <RemedioTela key={id} id={id} area={area} />}</Pronta>;
}

function RemedioTela({ id, area }: { id: string; area: string | null }) {
  const dia = hoje();
  const it = useItem('remedios', id, () => R.novo('', [], dia, { area }));
  const r = it.x;
  const [hora, setHora] = useState('');
  const [dias, setDias] = useState(r.ate ? String(entre(r.inicio, r.ate) + 1) : '');
  const [erro, setErro] = useState('');
  const [apagado, setApagado] = useState<R.Remedio | null>(null);
  const portao = usePortaoSaude('os remédios', it.voltar); // aceite de dados de saúde (frente 09)
  if (portao) return portao;

  if (apagado)
    return (
      <Tela voltar={it.voltar} estreito>
        <Titulo>Remédio apagado</Titulo>
        <Desfazer texto={`"${apagado.nome}" apagado`} onDesfazer={() => (it.restaurar(apagado), setApagado(null))} onFim={() => router.back()} />
      </Tela>
    );
  if (it.some) return <NaoExiste texto="Este remédio não existe mais" />;

  const comHora = () => {
    const h = lerHora(hora);
    if (!h) return setErro('Escreva a hora, como 8h ou 20:30.');
    it.mudar({ ...r, horarios: [...new Set([...r.horarios, h])].sort((a, b) => minutos(a) - minutos(b)) });
    setHora('');
    setErro('');
  };
  const criar = () => {
    if (!r.nome.trim()) return setErro('Escreva o nome do remédio.');
    if (!r.horarios.length) return setErro('Ponha pelo menos um horário, como 8h.');
    it.criar({ ...r, nome: r.nome.trim() });
    router.back();
  };

  return (
    <Tela voltar={it.voltar} estreito>
      <Titulo sobre={it.area?.nome ?? 'Remédio'} ponto={it.area?.cor}>
        {it.salvo ? r.nome || 'Remédio' : 'Novo remédio'}
      </Titulo>
      {it.salvo ? <Text className="mb-4 text-[15px] text-apagado">{R.textoPrazo(r, dia)}</Text> : null}
      <Campo rotulo="Nome" value={r.nome} onChangeText={x => (it.mudar({ ...r, nome: x }), setErro(''))} placeholder="Ex.: Vitamina D" maxLength={80} autoFocus={!it.salvo} />
      <Campo rotulo="Dose (opcional)" value={r.dose ?? ''} onChangeText={x => it.mudar({ ...r, dose: x.trim() ? x : null })} placeholder="1 comprimido" maxLength={60} />

      <Secao>Horários</Secao>
      {r.horarios.map(h => (
        <Item key={h} titulo={horaCurta(h)} direita={<Pequena onPress={() => it.mudar({ ...r, horarios: r.horarios.filter(x => x !== h) })} rotulo={`Tirar ${horaCurta(h)}`}>Tirar</Pequena>} />
      ))}
      <View className="min-h-[56px] flex-row items-center gap-3">
        <Plus size={20} color={COR.apagado} strokeWidth={2} />
        <TextInput
          value={hora}
          onChangeText={x => (setHora(x), setErro(''))}
          onSubmitEditing={comHora}
          blurOnSubmit={false}
          placeholder="Adicionar um horário, como 8h"
          placeholderTextColor={COR.apagado}
          keyboardType="numbers-and-punctuation"
          returnKeyType="done"
          accessibilityLabel="Adicionar um horário"
          className="flex-1 py-3 text-texto"
          style={{ fontSize: 17 }}
        />
      </View>

      <Secao>Dias</Secao>
      <View className="flex-row flex-wrap gap-x-4">
        <Ficha ativa={!r.dias} onPress={() => it.mudar({ ...r, dias: null })}>Todo dia</Ficha>
        <Ficha ativa={!!r.dias} onPress={() => it.mudar({ ...r, dias: r.dias ?? [1, 2, 3, 4, 5] })}>Alguns dias</Ficha>
      </View>
      {r.dias ? (
        <View className="flex-row flex-wrap gap-x-3">
          {SEMANA.map(([n, nome]) => {
            const tem = r.dias!.includes(n);
            return (
              <Ficha key={n} ativa={tem} onPress={() => (tem && r.dias!.length === 1 ? null : it.mudar({ ...r, dias: tem ? r.dias!.filter(x => x !== n) : [...r.dias!, n] }))}>
                {nome}
              </Ficha>
            );
          })}
        </View>
      ) : null}

      <Secao>Até quando</Secao>
      <View className="flex-row flex-wrap gap-x-4">
        <Ficha ativa={!r.ate} onPress={() => (setDias(''), it.mudar({ ...r, ate: null }))}>Uso contínuo</Ficha>
        <Ficha ativa={!!r.ate || dias !== ''} onPress={() => (setDias(dias || '7'), it.mudar({ ...r, ate: R.ateDepoisDe(r.inicio, Number(dias || 7)) }))}>Por alguns dias</Ficha>
      </View>
      {r.ate || dias !== '' ? (
        <View className="mt-2">
          <Campo
            rotulo="Quantos dias, contando do começo"
            value={dias}
            onChangeText={x => {
              setDias(x);
              const n = Number(x);
              if (Number.isInteger(n) && n > 0 && n <= 365) it.mudar({ ...r, ate: R.ateDepoisDe(r.inicio, n) });
            }}
            placeholder="7"
            keyboardType="number-pad"
          />
        </View>
      ) : null}
      {erro ? <Text className="mt-2 text-[15px] text-perigo">{erro}</Text> : null}
      <Text className="mt-4 text-[15px] text-apagado">Remédio é dado de saúde: fica só com você e não vai para a IA do Nivo.</Text>

      <View className="mt-6 gap-2">
        {it.salvo ? (
          <>
            {r.parado ? <Acao onPress={() => it.mudar(R.retomar(r))}>Voltar a tomar</Acao> : <Acao onPress={() => (it.mudar(R.parar(r, dia)), router.back())}>Parar o tratamento</Acao>}
            <Acao perigo onPress={() => setApagado(it.apagar() ?? null)}>Apagar</Acao>
          </>
        ) : (
          <Botao onPress={criar}>Criar remédio</Botao>
        )}
      </View>
    </Tela>
  );
}
