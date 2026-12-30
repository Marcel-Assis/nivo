/* "Como está a área" (o nome dela grande) (Roda da Vida, parte 5, 30/12/2026): as perguntas mais fundas da área, que aparecem quando a pessoa entra nela.
   As mesmas 5 respostas do começo, todas opcionais. Embaixo, a nota que sai das respostas (a média, com a conta fixa de comoEsta.ts),
   que a pessoa ainda ajusta no − e no +, e "Salvar a nota": a nota nova vira a base da área na roda (como dar a nota de novo).
   Saúde: as perguntas de doença, exame e remédio ficam num grupo opcional e só aparecem depois do aceite de saúde. */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Respostas } from '../../components/Respostas';
import { Acao, Botao, Redondo, Secao, Tela, Titulo } from '../../components/ui';
import { useAceiteSaude } from '../../conta/aceiteSaude';
import { notaDasRespostas, perguntasDa } from '../../dados/comoEsta';
import { hoje } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { notaDe } from '../../dados/roda';

export default function PerguntasDaArea() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { areas, mudarArea } = useLoja();
  const area = areas.find(a => a.id === id);
  const aceite = useAceiteSaude();
  const antes = area ? notaDe(area) : null;
  /* começa com as respostas da última vez: a pessoa só mexe no que mudou */
  const [resp, setResp] = useState<Record<string, number>>(() => ({ ...(antes?.respostas ?? {}) }));
  const [ajuste, setAjuste] = useState<number | null>(null);
  if (!area)
    return (
      <Tela voltar="/areas" estreito>
        <Titulo>Esta área não existe mais</Titulo>
      </Tela>
    );
  const ps = perguntasDa(area.nome);
  const gerais = ps.filter(p => !p.saude);
  const deSaude = ps.filter(p => p.saude);
  const validas = Object.fromEntries(Object.entries(resp).filter(([k]) => ps.some(p => p.id === k) && (aceite || !ps.find(p => p.id === k)?.saude)));
  const pelasRespostas = notaDasRespostas(Object.values(validas));
  const nota = ajuste ?? pelasRespostas;
  const escolher = (k: string) => (i: number | undefined) => {
    setAjuste(null); // mudou a resposta: a nota volta a ser a conta
    setResp(x => (i === undefined ? Object.fromEntries(Object.entries(x).filter(([c]) => c !== k)) : { ...x, [k]: i }));
  };
  const salvar = () => {
    if (nota === null) return;
    const dia = hoje();
    const outras = (area.notas ?? []).filter(x => x.dia !== dia);
    mudarArea(area.id, { notas: [...outras, { dia, nota, respostas: validas }].slice(-24) });
    router.replace(`/area/${area.id}`);
  };
  return (
    <Tela voltar={`/area/${area.id}`} estreito>
      <Titulo sobre="Como está a área" ponto={area.cor}>
        {area.nome}
      </Titulo>
      <Text className="-mt-1 text-[17px] leading-6 text-apagado">Quanto cada frase tem a ver com você hoje. Pule a que não importa agora.</Text>
      {gerais.map(p => (
        <Respostas key={p.id} frase={p.frase} valor={resp[p.id]} onEscolher={escolher(p.id)} />
      ))}
      {deSaude.length ? (
        <View className="mt-8">
          <Secao>Saúde, se quiser</Secao>
          {aceite ? (
            deSaude.map(p => <Respostas key={p.id} frase={p.frase} valor={resp[p.id]} onEscolher={escolher(p.id)} />)
          ) : (
            <>
              <Text className="mb-2 text-[17px] leading-6 text-apagado">
                Mais {deSaude.length} frases sobre exames, dores e tratamentos. São dados de saúde: pedem o seu aceite antes.
              </Text>
              <Acao ir onPress={() => router.push('/conta/saude')}>
                Responder estas também
              </Acao>
            </>
          )}
        </View>
      ) : null}

      <View className="mt-10">
        {nota === null ? (
          <Text className="text-[17px] leading-6 text-apagado">Responda pelo menos uma frase para ver a nota.</Text>
        ) : (
          <>
            <Text className="text-[15px] text-apagado">{ajuste === null ? 'Pelas respostas, a nota fica' : 'A nota que você escolheu'}</Text>
            <View className="mt-1 flex-row items-center gap-3">
              <Text className="flex-1 font-titulo text-[40px] font-bold leading-[44px] tracking-tighter text-texto" accessibilityLabel={`${nota} de 10`}>
                {nota} <Text className="text-[22px] font-normal text-apagado">de 10</Text>
              </Text>
              <Redondo sinal="menos" rotulo="Baixar a nota" onPress={() => setAjuste(Math.max(0, nota - 1))} />
              <Redondo sinal="mais" rotulo="Subir a nota" onPress={() => setAjuste(Math.min(10, nota + 1))} />
            </View>
            <Text className="mt-1 text-[15px] leading-5 text-apagado">
              {antes ? `Antes era ${antes.nota}. ` : ''}Cada resposta vale de 0 (Nada) a 10 (Muito), e a nota é a média. Mude se não parecer você.
            </Text>
          </>
        )}
      </View>
      <View className="mt-6">
        <Botao desligado={nota === null} onPress={salvar}>
          Salvar a nota
        </Botao>
      </View>
      <Text className="mt-3 text-[15px] leading-5 text-apagado">A nota nova vira o começo de {area.nome} na roda, e os passos dos objetivos somam a partir dela.</Text>
    </Tela>
  );
}
