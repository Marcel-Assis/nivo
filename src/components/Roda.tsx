/* A Roda da Vida no alto de Áreas (proposta, 30/12/2026): uma fatia por área, que cresce do centro até a borda com o nível
   (0 a 10, src/dados/roda.ts). A fatia tem a cor da área; as linhas de guia (nível 5 e 10) em linha fina. O nome e o nível ficam fora
   da roda e abrem a área. Quem passou de nível nos últimos 7 dias ganha o marca-texto lima na frase de baixo.
   Com menos de 3 áreas, as áreas prontas que faltam aparecem como fatias vazias com "+": um toque cria a área. */
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { hoje } from '../dados/datas';
import { useLoja } from '../dados/loja';
import { NIVEL_MAX, roda } from '../dados/roda';
import { COR } from '../tema/cores';
import { corVar } from '../tema/useCores';
import { Frase, Marca } from './ui';

const CLASSICAS = ['Saúde', 'Saúde mental', 'Profissional', 'Dinheiro', 'Relacionamentos', 'Família', 'Lazer', 'Espiritual'];
const igual = (a: string, b: string) => a.trim().toLocaleLowerCase('pt-BR') === b.trim().toLocaleLowerCase('pt-BR');

const L = 358; // largura total (a tela de 390 menos as margens)
const C = L / 2;
const R = 86; // raio da roda (sobra espaço dos lados para o nome)
const R0 = 10; // o miolo
const ponto = (a: number, r: number) => [C + r * Math.sin(a), C - r * Math.cos(a)];
function fatia(a0: number, a1: number, r: number) {
  if (a1 - a0 >= Math.PI * 2 - 0.001) return `M${C} ${C - r}A${r} ${r} 0 1 1 ${C - 0.01} ${C - r}Z`;
  const [x0, y0] = ponto(a0, r);
  const [x1, y1] = ponto(a1, r);
  return `M${C} ${C}L${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}Z`;
}

export function Roda() {
  const { areas, planos, feitos } = useLoja();
  const niveis = roda(areas, planos, feitos, hoje());
  const vazias = areas.length < 3 ? CLASSICAS.filter(n => !areas.some(a => igual(a.nome, n))).slice(0, 6 - areas.length) : [];
  const n = niveis.length + vazias.length;
  if (!n) return null;
  const passo = (Math.PI * 2) / n;
  const subiram = niveis.filter(x => x.subiu);
  const parada = niveis.length >= 3 ? [...niveis].sort((a, b) => a.pontos - b.pontos)[0] : null;

  return (
    <View className="mb-4">
      <Frase>
        {subiram.length ? (
          <>
            <Marca>{subiram.length > 2 ? `${subiram.length} áreas` : subiram.map(x => x.area.nome).join(' e ')}</Marca> {subiram.length === 1 ? 'subiu' : 'subiram'} de nível nesta semana.
          </>
        ) : parada && parada.pontos === 0 ? (
          <>{parada.area.nome} ainda não começou. Um plano pequeno já move a fatia.</>
        ) : (
          'Cada passo dos planos faz a fatia da área crescer.'
        )}
      </Frase>
      <View style={{ width: L, height: L, alignSelf: 'center' }} accessibilityRole="image" accessibilityLabel={niveis.map(x => `${x.area.nome}, nível ${x.nivel}`).join('; ')}>
        <Svg width={L} height={L}>
          {niveis.map((x, i) => (
            <Path key={x.area.id} d={fatia(i * passo, (i + 1) * passo, R0 + ((R - R0) * Math.min(NIVEL_MAX, x.nivel + x.fracao)) / NIVEL_MAX)} fill={corVar(x.area.cor)} />
          ))}
          <Circle cx={C} cy={C} r={R0 + (R - R0) / 2} stroke={COR.linha} strokeWidth={1} fill="none" />
          <Circle cx={C} cy={C} r={R} stroke={COR.linha} strokeWidth={1} fill="none" />
          {n > 1 ? Array.from({ length: n }, (_, i) => { const [x, y] = ponto(i * passo, R); return <Line key={i} x1={C} y1={C} x2={x} y2={y} stroke={COR.linha} strokeWidth={1} />; }) : null}
        </Svg>
        {[...niveis.map(x => ({ id: x.area.id, nome: x.area.nome, sub: `nível ${x.nivel}`, vazia: false })), ...vazias.map(v => ({ id: `+${v}`, nome: v, sub: '+ criar', vazia: true }))].map((r, i) => {
          const a = (i + 0.5) * passo;
          const [x, y] = ponto(a, R + 10);
          const lado = Math.sin(a) > 0.35 ? 'esq' : Math.sin(a) < -0.35 ? 'dir' : 'meio';
          const w = lado === 'meio' ? 130 : C - R - 10;
          const topo = Math.cos(a) > 0.35 ? y - 44 : Math.cos(a) < -0.35 ? y : y - 22;
          return (
            <Pressable
              key={r.id}
              accessibilityRole="link"
              onPress={() => router.push(r.vazia ? { pathname: '/area/nova', params: { nome: r.nome } } : `/area/${r.id}`)}
              className="absolute min-h-toque justify-center active:opacity-70"
              style={{ width: w, left: Math.max(0, Math.min(L - w, lado === 'esq' ? x : lado === 'dir' ? x - w : x - w / 2)), top: topo }}
            >
              <Text numberOfLines={1} className={`text-[14px] font-semibold ${r.vazia ? 'text-apagado' : 'text-texto'} ${lado === 'esq' ? 'text-left' : lado === 'dir' ? 'text-right' : 'text-center'}`}>
                {r.nome}
              </Text>
              <Text className={`text-[13px] text-apagado ${lado === 'esq' ? 'text-left' : lado === 'dir' ? 'text-right' : 'text-center'}`}>{r.sub}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
