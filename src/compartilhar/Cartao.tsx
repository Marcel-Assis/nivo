/* O cartão que vai para os stories (Marcel, 28/12/2026): 9:16, desenhado em 360 × 640 e salvo em 1080 × 1920. Três visuais que a
   pessoa escolhe, com as cores do Caderno: Papel (o claro), Tinta (o escuro) e Lima (o lima inteiro, com o marca-texto em tinta).
   Não segue o tema do app: a imagem sai igual em qualquer aparelho. O alto e o fim ficam livres (84 px e 104 px), porque o
   Instagram põe o nome e a resposta por cima. s = escala (a prévia usa 0,5; a imagem salva usa 1). */
import type { ReactNode } from 'react';
import { Text, View, type TextStyle } from 'react-native';
import { TEMAS } from '../tema/cores';
import type { CorArea } from '../tema/useCores';
import { NOMES_DIAS, diaPorExtenso, periodo, type Chegada, type Marco, type Mes, type Recap } from './contas';

export type Visual = 'papel' | 'tinta' | 'lima';
export const VISUAIS: [Visual, string][] = [
  ['papel', 'Papel'],
  ['tinta', 'Tinta'],
  ['lima', 'Lima'],
];
export type Conteudo = { tipo: 'semana'; r: Recap } | { tipo: 'marco'; m: Marco } | { tipo: 'etapa'; c: Chegada; area?: { nome: string; cor: CorArea } } | { tipo: 'medida'; m: Mes };
export type Opcoes = { numeros: boolean; areas: boolean };

const C = TEMAS.caderno.claro;
const E = TEMAS.caderno.escuro;
type Paleta = { fundo: string; texto: string; apagado: string; fraco: string; marca: string; sobreMarca: string; forte: string; pingo: string };
const PALETAS: Record<Visual, Paleta> = {
  papel: { fundo: C.fundo, texto: C.texto, apagado: C.apagado, fraco: C.fraco, marca: C.lima, sobreMarca: C.texto, forte: C.lima, pingo: C.lima },
  tinta: { fundo: E.fundo, texto: E.texto, apagado: E.apagado, fraco: E.fraco, marca: 'transparent', sobreMarca: E.lima, forte: E.lima, pingo: E.lima },
  /* no lima, o destaque vira tinta (o mais forte que dá sobre o lima) e o apagado é a tinta a 70% */
  lima: { fundo: C.lima, texto: C['sobre-lima'], apagado: `${C['sobre-lima']}B3`, fraco: `${C['sobre-lima']}1F`, marca: C['sobre-lima'], sobreMarca: C.lima, forte: C['sobre-lima'], pingo: C['sobre-lima'] },
};
const COR_AREA: Record<CorArea, string> = { a1: C.a1, a2: C.a2, a3: C.a3, a4: C.a4 };

export function CartaoStory({ conteudo, visual, opcoes, s = 1 }: { conteudo: Conteudo; visual: Visual; opcoes: Opcoes; s?: number }) {
  const p = PALETAS[visual];
  const t = (tam: number, extra: TextStyle = {}): TextStyle => ({ fontSize: tam * s, lineHeight: tam * s * 1.15, color: p.texto, ...extra });
  const titulo = (tam: number, extra: TextStyle = {}): TextStyle => t(tam, { fontFamily: 'Bricolage Grotesque', fontWeight: '700', letterSpacing: -tam * s * 0.035, lineHeight: tam * s * 1.04, ...extra });
  const rotulo: TextStyle = t(12, { color: p.apagado, fontWeight: '700', letterSpacing: 1.4 * s, textTransform: 'uppercase' });
  const cinza = (tam: number, extra: TextStyle = {}) => t(tam, { color: p.apagado, lineHeight: tam * s * 1.35, ...extra });
  const Marca = ({ children }: { children: ReactNode }) => <Text style={{ backgroundColor: p.marca, color: p.sobreMarca }}>{children}</Text>;
  const Topo = ({ direita }: { direita: string }) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Logo s={s} p={p} />
      <Text style={cinza(14)}>{direita}</Text>
    </View>
  );
  const gap = (n: number) => <View style={{ height: n * s }} />;

  let corpo: ReactNode = null;
  if (conteudo.tipo === 'semana') {
    const r = conteudo.r;
    const max = Math.max(1, ...r.areas.map(a => a.feitos));
    corpo = (
      <>
        <Topo direita={periodo(r.de, r.ate)} />
        {gap(26)}
        <Text style={rotulo}>Minha semana</Text>
        {gap(8)}
        {opcoes.numeros ? (
          <>
            <Text style={titulo(112, { letterSpacing: -112 * s * 0.05, lineHeight: 112 * s * 0.92 })}>{r.feitos}</Text>
            {gap(10)}
            <Text style={titulo(30)}>
              {r.feitos === 1 ? 'passo ' : 'passos '}
              <Marca>feitos</Marca>
            </Text>
            {r.previstos ? (
              <>
                {gap(6)}
                <Text style={cinza(16)}>de {r.previstos} combinados comigo mesmo</Text>
              </>
            ) : null}
          </>
        ) : (
          <Text style={titulo(52)}>
            Uma semana{'\n'}em <Marca>movimento</Marca>
          </Text>
        )}
        {gap(22)}
        <View style={{ flexDirection: 'row', gap: 7 * s }}>
          {r.dias.map((d, i) => (
            <View key={d.dia} style={{ flex: 1, alignItems: 'center' }}>
              <View
                style={{
                  alignSelf: 'stretch',
                  height: 34 * s,
                  borderRadius: 7 * s,
                  /* o melhor dia: lima no Papel e na Tinta; no Lima, vazado (a tinta cheia já é o dia com passo) */
                  backgroundColor: d.dia === r.melhor ? (visual === 'lima' ? 'transparent' : p.forte) : d.feitos ? p.texto : p.fraco,
                  borderWidth: d.dia === r.melhor && visual === 'lima' ? 3 * s : 0,
                  borderColor: p.texto,
                }}
              />
              <Text style={cinza(11, { fontWeight: '700', marginTop: 6 * s })}>{['S', 'T', 'Q', 'Q', 'S', 'S', 'D'][i]}</Text>
            </View>
          ))}
        </View>
        {gap(8)}
        <Text style={cinza(14)}>
          {r.comFeito} de 7 dias em movimento
        </Text>
        {opcoes.areas && r.areas.length ? (
          <>
            {gap(12)}
            {r.areas.slice(0, 3).map(a => (
              <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 * s, paddingVertical: 4 * s }}>
                <View style={{ width: 8 * s, height: 8 * s, borderRadius: 4 * s, backgroundColor: COR_AREA[a.cor] }} />
                <Text style={t(16, { width: 92 * s })} numberOfLines={1}>
                  {a.nome}
                </Text>
                {opcoes.numeros ? (
                  <>
                    <View style={{ height: 6 * s, borderRadius: 3 * s, backgroundColor: p.fraco, width: 90 * s, overflow: 'hidden' }}>
                      <View style={{ height: '100%', width: `${(a.feitos / max) * 100}%`, backgroundColor: p.texto }} />
                    </View>
                    <Text style={titulo(18, { marginLeft: 'auto' })}>{a.feitos}</Text>
                  </>
                ) : null}
              </View>
            ))}
          </>
        ) : null}
      </>
    );
  } else if (conteudo.tipo === 'marco') {
    const m = conteudo.m;
    const quadros = Math.min(m.n, 30);
    corpo = (
      <>
        <Topo direita={opcoes.areas && m.area ? m.area.nome : ''} />
        {gap(26)}
        <Text style={rotulo}>Conquista</Text>
        {gap(14)}
        <Text style={titulo(m.nome.length > 14 ? 40 : 54)}>
          {m.nome}
          {'\n'}pela <Marca>{m.n}ª</Marca> vez
        </Text>
        {gap(34)}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 * s }}>
          {Array.from({ length: quadros }, (_, i) => (
            <View
              key={i}
              style={{
                width: 24.6 * s,
                height: 24.6 * s,
                borderRadius: 6 * s,
                backgroundColor: i === quadros - 1 ? (visual === 'lima' ? 'transparent' : p.forte) : p.texto,
                borderWidth: i === quadros - 1 && visual === 'lima' ? 3 * s : 0,
                borderColor: p.texto,
              }}
            />
          ))}
        </View>
        {gap(18)}
        <Text style={cinza(16)}>
          {m.alvo ? `${m.alvo}, ` : ''}desde {diaPorExtenso(m.desde)}
        </Text>
      </>
    );
  } else if (conteudo.tipo === 'etapa') {
    const c = conteudo.c;
    const n = c.etapas.length;
    corpo = (
      <>
        <Topo direita={`Semana ${c.semana} de ${c.semanas}`} />
        {gap(26)}
        <Text style={rotulo}>{c.n === c.total ? 'Cheguei' : 'Subi um degrau'}</Text>
        {gap(14)}
        <Text style={titulo(46)}>
          {c.n === c.total ? (
            <>
              Cheguei na{'\n'}
              <Marca>última etapa</Marca>
            </>
          ) : (
            <>
              Cheguei na{'\n'}
              <Marca>etapa {c.n}</Marca> de {c.total}
            </>
          )}
        </Text>
        {gap(10)}
        <Text style={cinza(17)}>{c.nomePlano}</Text>
        {gap(56)}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 * s, height: 170 * s }}>
          {c.etapas.map((nome, i) => {
            const feita = i < c.n - 1;
            const atual = i === c.n - 1;
            return (
              <View key={i} style={{ flex: 1, height: `${((i + 1) / n) * 100}%`, justifyContent: 'flex-start' }}>
                <Text style={cinza(12, { fontWeight: '700', marginTop: -22 * s, height: 20 * s })} numberOfLines={1}>
                  {nome}
                </Text>
                <View style={{ flex: 1, borderTopLeftRadius: 10 * s, borderTopRightRadius: 10 * s, backgroundColor: atual ? p.forte : feita ? p.texto : p.fraco }} />
              </View>
            );
          })}
        </View>
      </>
    );
  } else {
    const m = conteudo.m;
    const max = Math.max(1, ...m.semanas.map(x => x.valor));
    corpo = (
      <>
        <Topo direita={m.mes[0].toUpperCase() + m.mes.slice(1)} />
        {gap(26)}
        <Text style={rotulo}>{m.habito}</Text>
        {gap(8)}
        {opcoes.numeros ? (
          <Text style={titulo(112, { letterSpacing: -112 * s * 0.05, lineHeight: 112 * s * 0.92 })}>
            {m.numero}
            <Text style={titulo(44)}> {m.unidade}</Text>
          </Text>
        ) : (
          <Text style={titulo(52)}>Um mês de {m.habito.toLowerCase()}</Text>
        )}
        {gap(10)}
        <Text style={titulo(30)}>
          <Marca>em {m.mes}</Marca>
        </Text>
        {gap(6)}
        <Text style={cinza(16)}>
          {m.dias} {m.dias === 1 ? 'dia' : 'dias'}
          {opcoes.numeros && m.maior ? `, o maior de ${m.maior}` : ''}
        </Text>
        {gap(36)}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 * s, height: 150 * s }}>
          {m.semanas.map((x, i) => (
            <View key={x.rotulo} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
              {opcoes.numeros ? <Text style={titulo(14, { marginBottom: 6 * s })}>{x.texto}</Text> : null}
              <View style={{ alignSelf: 'stretch', height: Math.max(4, (x.valor / max) * 110) * s, borderRadius: 8 * s, backgroundColor: i === m.semanas.length - 1 ? p.forte : p.texto }} />
              <Text style={cinza(11, { fontWeight: '700', marginTop: 6 * s })}>{x.rotulo}</Text>
            </View>
          ))}
        </View>
      </>
    );
  }

  return (
    <View style={{ width: 360 * s, height: 640 * s, backgroundColor: p.fundo, paddingTop: 84 * s, paddingHorizontal: 30 * s, overflow: 'hidden' }}>
      {corpo}
    </View>
  );
}

/* "nivo" com o quadradinho no lugar do pingo do i (o mesmo do Logo de ui.tsx, nas cores do cartão) */
function Logo({ s, p }: { s: number; p: Paleta }) {
  const tam = 24 * s;
  const pingo = Math.round(tam * 0.25);
  const letra: TextStyle = { fontFamily: 'Bricolage Grotesque', fontWeight: '700', fontSize: tam, lineHeight: tam * 1.2, color: p.texto, letterSpacing: -tam * 0.02 };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }} accessibilityLabel="nivo">
      <Text style={letra}>n</Text>
      <View>
        <Text style={letra}>ı</Text>
        <View style={{ position: 'absolute', width: pingo, height: pingo, backgroundColor: p.pingo, top: tam * 0.18, left: '50%', marginLeft: -pingo / 2 }} />
      </View>
      <Text style={letra}>vo</Text>
    </View>
  );
}

/* o dia de mais passos, por extenso ("quarta") */
export const nomeDoDia = (dia: string) => NOMES_DIAS[new Date(`${dia}T12:00:00`).getDay()];

