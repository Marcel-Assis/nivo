/* A Roda da Vida no alto de Áreas (30/12/2026): uma fatia por área, do centro (0) até a borda (10), e UM número por área
   (src/dados/roda.ts). A parte cheia da fatia é a nota que a pessoa deu; a parte clara em cima é o que os planos somaram desde
   a nota. As linhas de guia (5 e 10) em linha fina. O nome e o número ficam fora da roda e abrem a área.
   A frase de cima diz o que mudou (quem subiu nesta semana, com o marca-texto lima) ou sugere a área mais baixa, com
   "Conversar sobre…". Com menos de 3 áreas, as clássicas que faltam aparecem como fatias vazias com "+ criar".
   A nota é pedida numa linha embaixo quando nunca foi dada e de novo depois de 30 dias, sem cobrar. */
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { hoje } from '../dados/datas';
import { useLoja } from '../dados/loja';
import { MAX, NOTA_DIAS, diasDaNota, numero, roda } from '../dados/roda';
import { COR } from '../tema/cores';
import { corVar } from '../tema/useCores';
import { CLASSICAS } from './NotaAreas';
import { Acao, Frase, Marca } from './ui';

const igual = (a: string, b: string) => a.trim().toLocaleLowerCase('pt-BR') === b.trim().toLocaleLowerCase('pt-BR');

const L = 358; // largura total (a tela de 390 menos as margens)
const C = L / 2;
const R = 86; // raio da roda (sobra espaço dos lados para o nome)
const R0 = 8; // o miolo
const ponto = (a: number, r: number) => [C + r * Math.sin(a), C - r * Math.cos(a)];
const raio = (v: number) => R0 + ((R - R0) * Math.max(0, Math.min(MAX, v))) / MAX;
function fatia(a0: number, a1: number, r: number, r1 = 0) {
  const cheia = a1 - a0 >= Math.PI * 2 - 0.001;
  if (cheia && !r1) return `M${C} ${C - r}A${r} ${r} 0 1 1 ${C - 0.01} ${C - r}Z`;
  const g = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = ponto(a0, r);
  const [x1, y1] = ponto(a1, r);
  if (!r1) return `M${C} ${C}L${x0} ${y0}A${r} ${r} 0 ${g} 1 ${x1} ${y1}Z`;
  /* um anel: de r1 (a nota) até r (com o que os planos somaram) */
  const [u0, v0] = ponto(a0, r1);
  const [u1, v1] = ponto(a1, r1);
  return `M${u0} ${v0}L${x0} ${y0}A${r} ${r} 0 ${g} 1 ${x1} ${y1}L${u1} ${v1}A${r1} ${r1} 0 ${g} 0 ${u0} ${v0}Z`;
}

/* simples: só a frase e a roda (o começo usa assim, sem o Conversar nem o pedido da nota) */
export function Roda({ simples }: { simples?: boolean } = {}) {
  const E: 'cor' | 'tinta' | 'cinza' | 'barras' = ((globalThis as { __roda?: 'cor' | 'tinta' | 'cinza' | 'barras' }).__roda) ?? 'cor'; // PROVISÓRIO: só para os prints
  const { areas, planos, feitos } = useLoja();
  const lista = roda(areas, planos, feitos, hoje()).slice(0, 8);
  const dias = diasDaNota(areas, hoje());
  const vazias = areas.length < 3 ? CLASSICAS.filter(n => !areas.some(a => igual(a.nome, n))).slice(0, 6 - areas.length) : [];
  const n = lista.length + vazias.length;
  if (!n) return null;
  const passo = (Math.PI * 2) / n;
  const subiram = lista.filter(x => x.subiu);
  const baixa = lista.length >= 2 ? [...lista].sort((a, b) => a.valor - b.valor)[0] : null;
  const somaram = lista.some(x => x.somou >= 0.05);

  return (
    <View className="mb-4">
      <Frase>
        {subiram.length ? (
          <>
            <Marca>{subiram.length > 2 ? `${subiram.length} áreas` : subiram.map(x => x.area.nome).join(' e ')}</Marca>{' '}
            {subiram.length === 1 ? `subiu para ${numero(subiram[0])}` : 'subiram'} nesta semana.
          </>
        ) : simples ? (
          'Esta é a sua roda hoje.'
        ) : baixa ? (
          `${baixa.area.nome} está em ${numero(baixa)}. Quer começar por ela?`
        ) : (
          'Cada passo dos objetivos faz a fatia da área crescer.'
        )}
      </Frase>
      {E === 'barras' ? (
        <View className="mt-2" accessibilityRole="image" accessibilityLabel={lista.map(x => `${x.area.nome}: ${numero(x)} de 10`).join('; ')}>
          {lista.map(x => (
            <Pressable key={x.area.id} onPress={() => router.push(`/area/${x.area.id}`)} accessibilityRole="link" className="min-h-toque justify-center py-1.5 active:opacity-70">
              <View className="flex-row items-baseline justify-between">
                <Text className="text-[17px] text-texto">{x.area.nome}</Text>
                <Text className="font-titulo text-[20px] font-bold text-texto">{numero(x)}</Text>
              </View>
              <View className="mt-1.5 h-2 flex-row overflow-hidden rounded-full" style={{ backgroundColor: COR.fraco }}>
                <View style={{ width: `${(x.base / MAX) * 100}%`, backgroundColor: COR.texto }} />
                {x.somou >= 0.05 ? <View style={{ width: `${((x.valor - x.base) / MAX) * 100}%`, backgroundColor: COR.lima }} /> : null}
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={{ width: L, height: L, alignSelf: 'center', display: E === 'barras' ? 'none' : 'flex' }} accessibilityRole="image" accessibilityLabel={lista.map(x => `${x.area.nome}: ${numero(x)} de 10`).join('; ')}>
        <Svg width={L} height={L}>
          {lista.map((x, i) => (
            <Path key={x.area.id} d={fatia(i * passo, (i + 1) * passo, raio(x.base))} fill={E === 'cor' ? corVar(x.area.cor) : E === 'tinta' ? COR.texto : COR.apagado} stroke={E === 'cor' ? undefined : COR.fundo} strokeWidth={E === 'cor' ? 0 : 2} />
          ))}
          {/* a parte clara: o que os planos somaram desde a nota */}
          {lista.map((x, i) =>
            x.somou >= 0.05 ? <Path key={`s${x.area.id}`} d={fatia(i * passo, (i + 1) * passo, raio(x.valor), raio(x.base))} fill={E === 'cor' ? corVar(x.area.cor) : COR.lima} opacity={E === 'cor' ? 0.4 : 1} stroke={E === 'cor' ? undefined : COR.fundo} strokeWidth={E === 'cor' ? 0 : 2} /> : null,
          )}
          <Circle cx={C} cy={C} r={raio(5)} stroke={COR.linha} strokeWidth={1} fill="none" />
          <Circle cx={C} cy={C} r={R} stroke={COR.linha} strokeWidth={1} fill="none" />
          {n > 1 ? Array.from({ length: n }, (_, i) => { const [x, y] = ponto(i * passo, R); return <Line key={i} x1={C} y1={C} x2={x} y2={y} stroke={COR.linha} strokeWidth={1} />; }) : null}
        </Svg>
        {[...lista.map(x => ({ id: x.area.id, nome: x.area.nome, sub: String(numero(x)), vazia: false })), ...vazias.map(v => ({ id: `+${v}`, nome: v, sub: '+ criar', vazia: true }))].map((r, i) => {
          const a = (i + 0.5) * passo;
          const [x, y] = ponto(a, R + 10);
          const lado = Math.sin(a) > 0.35 ? 'esq' : Math.sin(a) < -0.35 ? 'dir' : 'meio';
          const w = lado === 'meio' ? 130 : C - R - 10;
          const topo = Math.cos(a) > 0.35 ? y - 50 : Math.cos(a) < -0.35 ? y : y - 25;
          const alinha = lado === 'esq' ? 'text-left' : lado === 'dir' ? 'text-right' : 'text-center';
          return (
            <Pressable
              key={r.id}
              accessibilityRole="link"
              accessibilityLabel={r.vazia ? `Criar a área ${r.nome}` : `${r.nome}: ${r.sub} de 10`}
              onPress={() => router.push(r.vazia ? { pathname: '/area/nova', params: { nome: r.nome } } : `/area/${r.id}`)}
              className="absolute min-h-toque justify-center active:opacity-70"
              style={{ width: w, left: Math.max(0, Math.min(L - w, lado === 'esq' ? x : lado === 'dir' ? x - w : x - w / 2)), top: topo }}
            >
              <Text numberOfLines={1} className={`text-[14px] ${r.vazia ? 'text-apagado' : 'text-texto'} ${alinha}`}>
                {r.nome}
              </Text>
              <Text className={`${r.vazia ? 'text-[13px] text-apagado' : 'font-titulo text-[20px] font-bold leading-6 text-texto'} ${alinha}`}>{r.sub}</Text>
            </Pressable>
          );
        })}
      </View>
      {somaram ? <Text className="mt-1 text-center text-[15px] text-apagado">{E === 'cor' ? 'A parte clara é o que os seus objetivos somaram.' : 'Em lima, o que os seus objetivos somaram.'}</Text> : null}
      {!simples && baixa && !subiram.length ? (
        <View className="mt-3">
          <Acao ir onPress={() => router.push({ pathname: '/conversa', params: { sugestao: `Quero melhorar ${baixa.area.nome.toLowerCase()}`, area: baixa.area.id } })}>
            {`Conversar sobre ${baixa.area.nome}`}
          </Acao>
        </View>
      ) : null}
      {!simples && (dias === null || dias >= NOTA_DIAS) ? (
        <View className="mt-3">
          <Text className="mb-1 text-[15px] text-apagado">
            {dias === null ? 'Dê uma nota a cada área, de 0 a 10: a roda começa de onde você está.' : `Sua última nota foi há ${dias} dias.`}
          </Text>
          <Acao href="/roda/nota">{dias === null ? 'Dar a nota de cada área' : 'Dar a nota de novo'}</Acao>
        </View>
      ) : null}
    </View>
  );
}
