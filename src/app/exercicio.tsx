/* A página de um exercício do treino (Marcel, 31/12/2026: "organizar visualmente os treinos como o Homya fazia"; Hevy e Strong):
   o recorde, o melhor volume e quantas vezes fez, o gráfico do melhor de cada treino (a barra do recorde em tinta com o quadradinho
   lima) e cada vez que fez, com as séries e o volume. Abre pela lista de Recordes da página do treino. Parâmetros: plano, habito, ex. */
import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { Barras } from '../components/Barras';
import { LinhaBloco, Marca, Secao, Tela, Titulo } from '../components/ui';
import { curto } from '../dados/datas';
import { useLoja } from '../dados/loja';
import { useExtras } from '../blocos/habitos/guardar';
import { evolucao, lerSeries, lerTreino, nomeDo, pesoTexto, recorde, seriesTexto, valorTexto, volume } from '../blocos/habitos/treino';

export default function PaginaExercicio() {
  const q = useLocalSearchParams<{ plano?: string; habito?: string; ex?: string }>();
  const { planos } = useLoja();
  const { pronto, de } = useExtras();
  const p = planos.find(x => x.id === q.plano);
  const h = p?.habitos.find(x => x.id === q.habito);
  const voltar = p && h ? (`/habito/${p.id}/${h.id}` as const) : '/';
  if (!pronto) return null;
  const extras = de(`${q.plano}:${q.habito}`);
  const t = lerTreino(extras.treino);
  const H = lerSeries(extras.series);
  const ex = String(q.ex ?? '');
  if (!h || !t.ex.some(x => x.id === ex))
    return (
      <Tela voltar={voltar} estreito>
        <Text className="text-base text-apagado">Este exercício não está mais no treino.</Text>
      </Tela>
    );

  const rec = recorde(H, ex);
  const E = evolucao(H, ex, 10);
  const vezes = H.filter(x => x.ex === ex && x.s.length).sort((a, b) => b.dia.localeCompare(a.dia));
  const melhorVol = Math.max(0, ...vezes.map(x => volume(x.s)));
  const fmt = (v: number) => (E.un === 'kg' ? String(Math.round(v * 10) / 10).replace('.', ',') : String(v));

  return (
    <Tela voltar={voltar} estreito>
      <Titulo sobre={h.nome}>{nomeDo(t, ex)}</Titulo>
      {!rec ? (
        <Text className="-mt-1 text-[17px] text-apagado">Anote as séries no treino de hoje: cada vez aparece aqui, com o recorde.</Text>
      ) : (
        <>
          <View className="-mt-1 flex-row">
            <View className="flex-1 pr-3">
              <Text className="font-titulo text-[34px] font-bold leading-[40px] text-texto">
                <Marca>{valorTexto(rec.v, rec.un)}</Marca>
              </Text>
              <Text className="mt-0.5 text-sm text-apagado">{`Recorde, ${curto(rec.dia)}`}</Text>
            </View>
          </View>
          <View className="mt-5 flex-row">
            <Numero rotulo="Melhor volume num treino" valor={melhorVol ? pesoTexto(melhorVol) : '—'} />
            <Numero rotulo={vezes.length === 1 ? 'Vez que fez' : 'Vezes que fez'} valor={String(vezes.length)} />
          </View>

          <Secao>{E.un === 'kg' ? 'Maior peso de cada treino' : 'Mais repetições numa série, por treino'}</Secao>
          <Barras
            rotulo={E.un === 'kg' ? 'Maior peso de cada treino' : 'Mais repetições por treino'}
            itens={E.pontos.map(x => ({
              rotulo: curto(x.dia).split(' ')[0],
              v: x.v,
              destaque: x.dia === rec.dia,
              dica: `${curto(x.dia)}: ${valorTexto(x.v, E.un)}${x.recorde ? ', recorde' : ''}`,
            }))}
            fmt={fmt}
          />
          <Text className="mt-1 text-sm text-apagado">A barra com o quadradinho lima é o recorde. Toque numa barra para ver o dia.</Text>

          <Secao>Cada vez que fez</Secao>
          {vezes.slice(0, 20).map(x => (
            <LinhaBloco key={x.dia} nome={curto(x.dia)} estado={`${seriesTexto(x.s)}${volume(x.s) ? ` · ${pesoTexto(volume(x.s))}` : ''}`} />
          ))}
        </>
      )}
    </Tela>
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
