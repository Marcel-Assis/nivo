/* A evolução na página do hábito (31/12/2026): como você está, o gráfico do período, os recordes e o que ajuda ou atrapalha.
   As contas ficam em evolucao.ts. Tema Caderno: só texto, a barra de agora em tinta com o quadradinho lima, sem cartões. */
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Barras } from '../../components/Barras';
import { Ficha, Marca, Secao } from '../../components/ui';
import { comoEsta, descobertas, faltamDias, grafico, ideiaDaSemana, PERIODOS, recordes, type Fonte, type Outro, type Periodo } from './evolucao';

export function Evolucao({ f, hoje, outros }: { f: Fonte; hoje: string; outros: Outro[] }) {
  const [periodo, setPeriodo] = useState<Periodo>(f.alvo ? '7d' : '8s');
  const g = grafico(f, periodo, hoje);
  const frase = comoEsta(f, hoje);
  const rec = recordes(f, hoje);
  const ds = descobertas(f, hoje, outros);
  const faltam = faltamDias(f, hoje);
  const ideia = ideiaDaSemana(ds);
  const opcoes = f.alvo ? PERIODOS : PERIODOS.filter(([p]) => p !== '7d'); // no só marcar, os 7 dias já estão nas bolinhas
  return (
    <View>
      <Secao>Evolução</Secao>
      {frase ? (
        <Text className="mt-1 text-[17px] leading-6 text-texto">
          {frase.map((t, i) => (
            <Text key={i} className={t.forte ? 'font-semibold' : ''}>
              {t.marca ? <Marca>{t.t}</Marca> : t.t}
            </Text>
          ))}
        </Text>
      ) : null}
      <View className="mb-3 mt-2 flex-row gap-4">
        {opcoes.map(([p, r]) => (
          <Ficha key={p} ativa={periodo === p} onPress={() => setPeriodo(p)}>
            {r}
          </Ficha>
        ))}
      </View>
      <Barras key={periodo} itens={g.barras} alvo={g.alvo} media={g.media} fmt={g.fmt} rotulo={g.rotulo} />
      <Text className="mt-2 text-sm text-apagado">{g.alvo ? 'Tracejado escuro: o alvo do dia. Cinza: a sua média. Toque numa barra para ver o valor.' : 'Tracejado: a sua média. Toque numa barra para ver o valor.'}</Text>
      <View className="mt-5 flex-row">
        {g.numeros.map(n => (
          <Numero key={n.rotulo} {...n} />
        ))}
      </View>

      {rec.length ? (
        <>
          <Secao>Recordes</Secao>
          <View className="mt-1 flex-row">
            {rec.map(n => (
              <Numero key={n.rotulo} {...n} />
            ))}
          </View>
        </>
      ) : null}

      <Secao>O que ajuda e o que atrapalha</Secao>
      {ds.length ? (
        ds.map(d => (
          <View key={d.id} className="mt-3" accessible accessibilityLabel={`${d.titulo}. ${d.detalhe}`}>
            <Text className="text-[17px] font-semibold text-texto">{d.titulo}</Text>
            <Text className="mt-0.5 text-[15px] leading-5 text-apagado">{d.detalhe}</Text>
          </View>
        ))
      ) : (
        <Text className="mt-1 text-[15px] leading-5 text-apagado">
          {faltam > 0 ? `Faltam ${faltam} ${faltam === 1 ? 'dia' : 'dias'} de registro para as primeiras descobertas. Continue anotando.` : 'Por enquanto, nada fora do normal: o seu ritmo está parecido todos os dias.'}
        </Text>
      )}
      {ideia ? (
        <View className="mt-5">
          <Text className="text-sm text-apagado">Uma ideia para esta semana</Text>
          <Text className="mt-1 text-[17px] leading-6 text-texto">{ideia}</Text>
        </View>
      ) : null}
    </View>
  );
}

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View className="flex-1 pr-3">
      <Text className="text-2xl font-titulo font-bold text-texto" numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      <Text className="mt-0.5 text-sm text-apagado">{rotulo}</Text>
    </View>
  );
}
