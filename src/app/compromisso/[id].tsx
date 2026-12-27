/* Compromisso (frente 03): o quê → quando (dia, hora e fim) → onde → aviso → todo ano. Não se marca: aparece no Hoje no dia.
   Novo (id "nova", com ?area=) tem o botão cheio no fim; o que já existe grava a cada mudança e tem "Apagar" com Desfazer. */
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import * as A from '../../blocos/agenda/regras';
import { lerDia, lerHora, mostrarDia } from '../../blocos/tarefas/campos';
import { NaoExiste, Pronta, useItem } from '../../blocos/tarefas/telaItem';
import { Acao, Botao, Campo, Desfazer, Ficha, Secao, Tela, Titulo } from '../../components/ui';
import { hoje, somarDias } from '../../dados/datas';

export default function CompromissoPronto() {
  return <Pronta>{(id, area) => <CompromissoTela key={id} id={id} area={area} />}</Pronta>;
}

function CompromissoTela({ id, area }: { id: string; area: string | null }) {
  const dia = hoje();
  const it = useItem('compromissos', id, () => A.novo('', dia, { area }));
  const c = it.x;
  const [escolher, setEscolher] = useState(c.dia !== dia && c.dia !== somarDias(dia, 1));
  const [diaTexto, setDiaTexto] = useState(mostrarDia(c.dia));
  const [hora, setHora] = useState(c.hora ?? '');
  const [fim, setFim] = useState(c.fim ?? '');
  const [comHora, setComHora] = useState(!!c.hora);
  const [erro, setErro] = useState('');
  const [apagado, setApagado] = useState<A.Compromisso | null>(null);

  if (apagado)
    return (
      <Tela voltar={it.voltar} estreito>
        <Titulo>Compromisso apagado</Titulo>
        <Desfazer texto={`"${apagado.nome}" apagado`} onDesfazer={() => (it.restaurar(apagado), setApagado(null))} onFim={() => router.back()} />
      </Tela>
    );
  if (it.some) return <NaoExiste texto="Este compromisso não existe mais" />;

  const criar = () => {
    if (!c.nome.trim()) return setErro('Escreva o que é, como "Consulta no dentista".');
    if (comHora && !c.hora) return setErro('A hora ficou estranha. Escreva como 14h ou 14:30.');
    it.criar({ ...c, nome: c.nome.trim() });
    router.back();
  };

  return (
    <Tela voltar={it.voltar} estreito>
      <Titulo sobre={it.area?.nome ?? 'Compromisso'} ponto={it.area?.cor}>
        {it.salvo ? 'Compromisso' : 'Novo compromisso'}
      </Titulo>
      <Campo rotulo="O quê" value={c.nome} onChangeText={x => (it.mudar({ ...c, nome: x }), setErro(''))} placeholder="Ex.: Consulta no dentista" maxLength={200} autoFocus={!it.salvo} erro={erro} />

      <Secao>Dia</Secao>
      <View className="flex-row flex-wrap gap-x-4">
        <Ficha ativa={!escolher && c.dia === dia} onPress={() => (setEscolher(false), it.mudar({ ...c, dia }))}>Hoje</Ficha>
        <Ficha ativa={!escolher && c.dia === somarDias(dia, 1)} onPress={() => (setEscolher(false), it.mudar({ ...c, dia: somarDias(dia, 1) }))}>Amanhã</Ficha>
        <Ficha ativa={escolher} onPress={() => setEscolher(true)}>Escolher dia</Ficha>
      </View>
      {escolher ? (
        <View className="mt-2">
          <Campo
            rotulo="Data"
            value={diaTexto}
            onChangeText={x => {
              setDiaTexto(x);
              const d = lerDia(x, dia);
              if (d) it.mudar({ ...c, dia: d });
            }}
            placeholder="12/03"
            keyboardType="numbers-and-punctuation"
            erro={diaTexto && !lerDia(diaTexto, dia) ? 'Escreva o dia e o mês, como 12/03.' : undefined}
          />
        </View>
      ) : null}

      <Secao>Hora</Secao>
      <View className="flex-row gap-x-4">
        <Ficha ativa={!comHora} onPress={() => (setComHora(false), it.mudar({ ...c, hora: null, fim: null, aviso: c.aviso === null ? null : 0 }))}>O dia todo</Ficha>
        <Ficha ativa={comHora} onPress={() => setComHora(true)}>Escolher hora</Ficha>
      </View>
      {comHora ? (
        <View className="mt-2 flex-row gap-3">
          <View className="flex-1">
            <Campo
              rotulo="Começa"
              value={hora}
              onChangeText={x => {
                setHora(x);
                it.mudar({ ...c, hora: lerHora(x) });
              }}
              placeholder="Ex.: 14h"
              keyboardType="numbers-and-punctuation"
              erro={hora && !lerHora(hora) ? 'Como 14h ou 14:30.' : undefined}
            />
          </View>
          <View className="flex-1">
            <Campo
              rotulo="Termina (opcional)"
              value={fim}
              onChangeText={x => {
                setFim(x);
                it.mudar({ ...c, fim: lerHora(x) });
              }}
              placeholder="Ex.: 15h"
              keyboardType="numbers-and-punctuation"
            />
          </View>
        </View>
      ) : null}

      <Campo rotulo="Onde (opcional)" value={c.lugar ?? ''} onChangeText={x => it.mudar({ ...c, lugar: x.trim() ? x : null })} placeholder="Clínica da rua 7" maxLength={120} />

      <Secao>Avisar</Secao>
      <View className="flex-row flex-wrap gap-x-4">
        {A.AVISOS.filter(([v]) => comHora || v === null || v === 0 || v === 1440).map(([v, nome]) => (
          <Ficha key={String(v)} ativa={c.aviso === v} onPress={() => it.mudar({ ...c, aviso: v })}>
            {!comHora && v === 0 ? 'No dia, às 9h' : nome}
          </Ficha>
        ))}
      </View>
      <View className="mt-2">
        <Ficha ativa={c.todoAno} onPress={() => it.mudar({ ...c, todoAno: !c.todoAno })}>
          {c.todoAno ? 'Repete todo ano' : 'Repetir todo ano (aniversário)'}
        </Ficha>
      </View>

      <View className="mt-6 gap-2">
        {it.salvo ? <Acao perigo onPress={() => setApagado(it.apagar() ?? null)}>Apagar</Acao> : <Botao onPress={criar}>Criar compromisso</Botao>}
      </View>
    </Tela>
  );
}
