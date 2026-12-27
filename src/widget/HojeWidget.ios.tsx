/* Widget do Hoje no iPhone (frente 02, E2): pequeno e médio na tela de início, retangular e redondo na tela bloqueada.
   Desenho aprovado nos prints de /mnt/project-files/nivo/widgets/. Tema Caderno: papel e tinta, o marca-texto lima só no que falta.
   Regras do expo-widgets: a função com 'widget' vira um texto que roda fora do app, sem hooks, sem imports e sem nada de fora dela
   (as peças do @expo/ui chegam como globais); por isso as cores estão escritas aqui dentro, iguais às de src/tema/cores.js.
   O widget só lê o que o app deixou (src/widget/AtualizarWidget.tsx): os dias de hoje e de amanhã, e escolhe o do relógio.
   Na tela bloqueada, só o número: nunca o nome de um passo. Na tela de início, os nomes somem com o iPhone bloqueado (privacySensitive). */
import { Circle, Gauge, HStack, Rectangle, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { background, clipShape, containerBackground, font, foregroundStyle, frame, gaugeStyle, lineLimit, padding, privacySensitive, strokeBorder, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { WIDGET_ENTRAR, type WidgetHojeProps } from './tipos';

const Hoje = (props: WidgetHojeProps, env: WidgetEnvironment) => {
  'widget';
  const escuro = env.colorScheme === 'dark';
  const fundo = escuro ? '#100F0C' : '#F4F2EC';
  const tinta = escuro ? '#F2F0E8' : '#15140F';
  const apagado = escuro ? '#A9A699' : '#5C5A52';
  const anel = escuro ? '#6E6B62' : '#8C897E';
  const lima = '#D7FF3C';
  const familia = env.widgetFamily ?? 'systemSmall';
  const bloqueio = familia === 'accessoryRectangular' || familia === 'accessoryCircular' || familia === 'accessoryInline';

  const agora = env.date ? new Date(env.date) : new Date();
  const dois = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const hoje = `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
  const d = props.estado === 'dia' ? props.dias.find(x => x.dia === hoje) : undefined;
  const fora = props.estado !== 'dia';
  const url = fora ? 'nivo://entrar' : 'nivo://';
  const raiz = [containerBackground(bloqueio ? '#00000000' : fundo, 'widget'), widgetURL(url)];

  /* tela bloqueada: o número e a barra, sem nomes */
  if (bloqueio) {
    const texto = fora ? 'Entre no Nivo' : !d ? 'Abra o Nivo' : d.total === d.feitos ? (d.total ? 'Tudo feito' : 'Dia livre') : `${d.frase[0]} ${d.frase[1]}`;
    if (familia === 'accessoryInline') return <Text modifiers={raiz}>{`Nivo: ${texto.toLowerCase()}`}</Text>;
    if (familia === 'accessoryCircular')
      return (
        <Gauge value={d && d.total ? d.feitos / d.total : 0} modifiers={[...raiz, gaugeStyle('circular')]} currentValueLabel={<Text>{d && d.total ? `${d.feitos}/${d.total}` : fora || !d ? '–' : '0'}</Text>} />
      );
    return (
      <VStack alignment="leading" spacing={2} modifiers={[...raiz, frame({ maxWidth: 1e4, alignment: 'leading' })]}>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>NIVO · HOJE</Text>
        <Text modifiers={[font({ size: 16, weight: 'bold' }), lineLimit(1)]}>{texto}</Text>
        {d && d.total ? <Gauge value={d.feitos / d.total} modifiers={[gaugeStyle('linearCapacity')]} /> : null}
      </VStack>
    );
  }

  /* a frase grande, com a segunda parte no marca-texto (faixa lima no claro, a palavra em lima no escuro) */
  const frase = (partes: [string, string], tamanho: number) => (
    <VStack alignment="leading" spacing={1}>
      <Text modifiers={[font({ size: tamanho, weight: 'bold' }), foregroundStyle(tinta), lineLimit(2)]}>{partes[0]}</Text>
      {partes[1] ? (
        <Text
          modifiers={
            escuro
              ? [font({ size: tamanho, weight: 'bold' }), foregroundStyle(lima), lineLimit(2)]
              : [font({ size: tamanho, weight: 'bold' }), foregroundStyle('#15140F'), lineLimit(2), padding({ leading: 3, trailing: 3 }), background(lima)]
          }
        >
          {partes[1]}
        </Text>
      ) : null}
    </VStack>
  );
  const cinza = (t: string) => <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(apagado), lineLimit(1)]}>{t}</Text>;
  const ponto = (c: string | null) => (c ? <Circle modifiers={[foregroundStyle(c), frame({ width: 8, height: 8 })]} /> : null);

  if (fora || !d) {
    return (
      <VStack alignment="leading" spacing={0} modifiers={[...raiz, frame({ maxWidth: 1e4, maxHeight: 1e4, alignment: 'topLeading' })]}>
        {/* a escada do Nivo em 3 degraus, com o quadradinho lima */}
        <HStack alignment="bottom" spacing={0} modifiers={[frame({ width: 30, height: 30 }), background('#15140F'), clipShape('roundedRectangle', 8)]}>
          <Rectangle modifiers={[foregroundStyle(lima), frame({ width: 5, height: 4.5 })]} />
          <Rectangle modifiers={[foregroundStyle(lima), frame({ width: 5, height: 8.5 })]} />
          <VStack spacing={1.8} modifiers={[padding({ bottom: 4 })]}>
            <Rectangle modifiers={[foregroundStyle(lima), frame({ width: 3.5, height: 3.5 })]} />
            <Rectangle modifiers={[foregroundStyle(lima), frame({ width: 6, height: 11 })]} />
          </VStack>
        </HStack>
        <Spacer />
        <Text modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(tinta), lineLimit(3)]}>{fora ? 'Entre no Nivo para ver o seu dia.' : 'Abra o Nivo para ver o seu dia.'}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(tinta)]}>{fora ? 'Entrar →' : 'Abrir →'}</Text>
      </VStack>
    );
  }

  const coluna = (
    <VStack alignment="leading" spacing={0} modifiers={[frame({ maxWidth: familia === 'systemMedium' ? 120 : 1e4, maxHeight: 1e4, alignment: 'topLeading' })]}>
      {cinza(d.rotulo)}
      <Spacer minLength={6} />
      {frase(d.frase, 22)}
      <Spacer minLength={6} />
      {familia === 'systemSmall' && d.passos.length ? (
        <HStack spacing={6} modifiers={[privacySensitive()]}>
          {ponto(d.passos[0].c)}
          {cinza(d.passos[0].n)}
        </HStack>
      ) : (
        cinza(`${d.feitos} de ${d.total} feitos`)
      )}
    </VStack>
  );
  if (familia !== 'systemMedium' || !d.passos.length) return <VStack modifiers={[...raiz, frame({ maxWidth: 1e4, maxHeight: 1e4, alignment: 'topLeading' })]}>{coluna}</VStack>;

  return (
    <HStack spacing={14} alignment="center" modifiers={raiz}>
      {coluna}
      <VStack alignment="leading" spacing={4} modifiers={[frame({ maxWidth: 1e4, alignment: 'leading' }), privacySensitive()]}>
        {d.passos.slice(0, 3).map((p, i) => (
          <HStack key={i} spacing={9} modifiers={[frame({ height: 30 })]}>
            <Circle modifiers={[strokeBorder({ content: anel, style: { lineWidth: 1.5 } }), frame({ width: 18, height: 18 })]} />
            <Text modifiers={[font({ size: 15 }), foregroundStyle(tinta), lineLimit(1)]}>{p.n}</Text>
            <Spacer />
            {ponto(p.c)}
          </HStack>
        ))}
        {d.passos.length + d.mais > 3 ? (
          <Text modifiers={[font({ size: 13 }), foregroundStyle(apagado), padding({ leading: 27 })]}>{`+${d.passos.length + d.mais - 3} para hoje`}</Text>
        ) : null}
      </VStack>
    </HStack>
  );
};

const widget = createWidget('Hoje', Hoje, WIDGET_ENTRAR);
export default widget;

/* o app chama isto (AtualizarWidget): a linha do tempo tem agora e as duas próximas meias-noites, para o widget virar o dia sozinho
   (com o app fechado) e, no dia seguinte a amanhã, pedir para abrir o Nivo em vez de mostrar um dia velho */
export function mostrarNoWidget(props: WidgetHojeProps) {
  const meiaNoite = (n: number) => {
    const d = new Date();
    d.setHours(24 * n, 0, 0, 0);
    return d;
  };
  widget.updateTimeline([{ date: new Date(), props }, { date: meiaNoite(1), props }, { date: meiaNoite(2), props }]);
}
