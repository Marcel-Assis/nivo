/* Escolher a escala (frente 02): qual é (segunda a sexta, 12x36, 24x48, 6x1, 5x1, 4x4), o primeiro dia de trabalho e o horário.
   Uma pergunta por vez, em linhas de escolha; o botão cheio só no fim ("Usar esta escala"). A escala nova vale a partir de hoje. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { PRONTAS, minutos, type Turno } from '../../blocos/rotina/escala';
import { useRotina } from '../../blocos/rotina/guardar';
import { Botao, Campo, Escolha, Secao, Tela, Titulo } from '../../components/ui';
import { curto, hoje, SEMANA_CURTA, somarDias, diaDaSemana } from '../../dados/datas';

const HORA = /^([01]?\d|2[0-3]):[0-5]\d$/;

export default function EscolherEscala() {
  const { mudarEscala, temEscala } = useRotina();
  const [qual, setQual] = useState('12x36');
  const [inicio, setInicio] = useState(hoje());
  const [de, setDe] = useState('07:00');
  const [ate, setAte] = useState('19:00');
  const [erro, setErro] = useState<string>();
  const pronta = PRONTAS.find(p => p.id === qual)!;
  const ciclo = qual !== '5x2';
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(hoje(), i - 3));

  const salvar = () => {
    if (!HORA.test(de) || !HORA.test(ate)) return setErro('Escreva a hora assim: 07:00.');
    const turno: Turno = { id: 't', nome: qual === '12x36' || qual === '24x48' ? 'Plantão' : 'Trabalho', inicio: de.padStart(5, '0'), fim: ate.padStart(5, '0') };
    mudarEscala(hoje(), pronta.montar(inicio, turno));
    router.replace('/rotina');
  };

  return (
    <Tela voltar="/rotina" estreito>
      <Titulo sobre="Rotina">{temEscala ? 'Mudar a escala' : 'Sua escala'}</Titulo>

      <Secao>Como você trabalha?</Secao>
      {PRONTAS.map(p => (
        <Escolha key={p.id} ativa={qual === p.id} onPress={() => setQual(p.id)}>
          {p.nome}
        </Escolha>
      ))}
      <Text className="mb-2 text-[15px] text-apagado">{pronta.explica}</Text>

      {ciclo ? (
        <>
          <Secao>Qual destes dias você trabalha (ou trabalhou)?</Secao>
          {dias.map(d => (
            <Escolha key={d} ativa={inicio === d} onPress={() => setInicio(d)}>
              {`${d === hoje() ? 'Hoje' : SEMANA_CURTA[diaDaSemana(d)]}, ${curto(d)}`}
            </Escolha>
          ))}
        </>
      ) : null}

      <Secao>Horário</Secao>
      <Campo rotulo="Começa" value={de} onChangeText={t => (setDe(t), setErro(undefined))} inputMode="numeric" placeholder="07:00" />
      <Campo rotulo="Termina" value={ate} onChangeText={t => (setAte(t), setErro(undefined))} inputMode="numeric" placeholder="19:00" erro={erro} />
      {HORA.test(de) && HORA.test(ate) && minutos(ate) <= minutos(de) ? (
        <Text className="-mt-2 mb-4 text-[15px] text-apagado">Termina no dia seguinte. O dia depois conta como saída do plantão.</Text>
      ) : null}

      <Botao onPress={salvar}>Usar esta escala</Botao>
      {temEscala ? <Text className="mt-3 text-[15px] text-apagado">Vale a partir de hoje. Os dias que passaram ficam como foram.</Text> : null}
    </Tela>
  );
}
