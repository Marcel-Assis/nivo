/* Widgets do Hoje no Android (frente 02, E2): "Hoje" (4 × 2, com os próximos passos) e "Hoje pequeno" (2 × 2).
   Desenho aprovado nos prints de /mnt/project-files/nivo/widgets/. O Android não diz ao widget o tamanho dele, por isso são dois.
   Regras do expo-widgets no Android: só as peças Column, Row, Box, Text e Spacer, e os modificadores de tamanho, fundo, canto e
   openURL; nada de fora da função (as cores estão escritas aqui dentro, iguais às de src/tema/cores.js). O Android não tem widget na
   tela bloqueada. O widget escolhe o dia pelo relógio entre os dois que o app deixou (hoje e amanhã). */
import { Box, Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, openURL, paddingAll, padding, size } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { WIDGET_ENTRAR, type WidgetHojeProps } from './tipos';

const HojeAndroid = (props: WidgetHojeProps, env: WidgetEnvironment) => {
  'widget';
  const escuro = env.colorScheme === 'dark';
  const fundo = escuro ? '#100F0C' : '#F4F2EC';
  const tinta = escuro ? '#F2F0E8' : '#15140F';
  const apagado = escuro ? '#A9A699' : '#5C5A52';
  const anel = escuro ? '#6E6B62' : '#8C897E';
  const lima = '#D7FF3C';
  const agora = new Date();
  const dois = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const hoje = `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
  const d = props.estado === 'dia' ? props.dias.find(x => x.dia === hoje) : undefined;
  const fora = props.estado !== 'dia';
  const raiz = [fillMaxSize(), background(fundo), cornerRadius(24), paddingAll(16), openURL(fora ? 'nivo://entrar' : 'nivo://')];
  const cinza = (t: string) => <Text color={apagado} maxLines={1} style={{ fontSize: 13, fontWeight: '500' }}>{t}</Text>;
  const ponto = (c: string | null) => (c ? <Box modifiers={[size(8, 8), background(c), cornerRadius(4)]} /> : null);

  if (fora || !d)
    return (
      <Column verticalArrangement="spaceBetween" modifiers={raiz}>
        <Text color={tinta} maxLines={3} style={{ fontSize: 17, fontWeight: 'bold' }}>{fora ? 'Entre no Nivo para ver o seu dia.' : 'Abra o Nivo para ver o seu dia.'}</Text>
        <Text color={tinta} style={{ fontSize: 15, fontWeight: 'bold' }}>{fora ? 'Entrar →' : 'Abrir →'}</Text>
      </Column>
    );

  return (
    <Row horizontalArrangement={{ spacedBy: 14 }} verticalAlignment="center" modifiers={raiz}>
      <Column verticalArrangement="spaceBetween" modifiers={[size(120, 136)]}>
        {cinza(d.rotulo)}
        <Column>
          <Text color={tinta} maxLines={2} style={{ fontSize: 22, fontWeight: 'bold' }}>{d.frase[0]}</Text>
          {escuro ? (
            <Text color={lima} maxLines={2} style={{ fontSize: 22, fontWeight: 'bold' }}>{d.frase[1]}</Text>
          ) : (
            <Box modifiers={[background(lima), cornerRadius(2), padding(3, 0, 3, 0)]}>
              <Text color="#15140F" maxLines={2} style={{ fontSize: 22, fontWeight: 'bold' }}>{d.frase[1]}</Text>
            </Box>
          )}
        </Column>
        {cinza(`${d.feitos} de ${d.total} feitos`)}
      </Column>
      <Column verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth()]}>
        {d.passos.slice(0, 3).map((p, i) => (
          <Row key={i} horizontalArrangement={{ spacedBy: 9 }} verticalAlignment="center" modifiers={[fillMaxWidth(), height(30)]}>
            <Box contentAlignment="center" modifiers={[size(18, 18), background(anel), cornerRadius(9)]}>
              <Box modifiers={[size(15, 15), background(fundo), cornerRadius(7.5)]} />
            </Box>
            <Text color={tinta} maxLines={1} style={{ fontSize: 15 }}>{p.n}</Text>
            {ponto(p.c)}
          </Row>
        ))}
        {d.passos.length + d.mais > 3 ? (
          <Row modifiers={[padding(27, 0, 0, 0)]}>{cinza(`+${d.passos.length + d.mais - 3} para hoje`)}</Row>
        ) : null}
      </Column>
    </Row>
  );
};

const HojePequenoAndroid = (props: WidgetHojeProps, env: WidgetEnvironment) => {
  'widget';
  const escuro = env.colorScheme === 'dark';
  const fundo = escuro ? '#100F0C' : '#F4F2EC';
  const tinta = escuro ? '#F2F0E8' : '#15140F';
  const apagado = escuro ? '#A9A699' : '#5C5A52';
  const lima = '#D7FF3C';
  const agora = new Date();
  const dois = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const hoje = `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
  const d = props.estado === 'dia' ? props.dias.find(x => x.dia === hoje) : undefined;
  const fora = props.estado !== 'dia';
  const raiz = [fillMaxSize(), background(fundo), cornerRadius(24), paddingAll(16), openURL(fora ? 'nivo://entrar' : 'nivo://')];

  if (fora || !d)
    return (
      <Column verticalArrangement="spaceBetween" modifiers={raiz}>
        <Text color={tinta} maxLines={3} style={{ fontSize: 17, fontWeight: 'bold' }}>{fora ? 'Entre no Nivo para ver o seu dia.' : 'Abra o Nivo para ver o seu dia.'}</Text>
        <Text color={tinta} style={{ fontSize: 15, fontWeight: 'bold' }}>{fora ? 'Entrar →' : 'Abrir →'}</Text>
      </Column>
    );
  const p = d.passos[0];
  return (
    <Column verticalArrangement="spaceBetween" modifiers={raiz}>
      <Text color={apagado} maxLines={1} style={{ fontSize: 13, fontWeight: '500' }}>{d.rotulo}</Text>
      <Column>
        <Text color={tinta} maxLines={2} style={{ fontSize: 22, fontWeight: 'bold' }}>{d.frase[0]}</Text>
        {escuro ? (
          <Text color={lima} maxLines={2} style={{ fontSize: 22, fontWeight: 'bold' }}>{d.frase[1]}</Text>
        ) : (
          <Box modifiers={[background(lima), cornerRadius(2), padding(3, 0, 3, 0)]}>
            <Text color="#15140F" maxLines={2} style={{ fontSize: 22, fontWeight: 'bold' }}>{d.frase[1]}</Text>
          </Box>
        )}
      </Column>
      {p ? (
        <Row horizontalArrangement={{ spacedBy: 6 }} verticalAlignment="center">
          {p.c ? <Box modifiers={[size(8, 8), background(p.c), cornerRadius(4)]} /> : null}
          <Text color={apagado} maxLines={1} style={{ fontSize: 13 }}>{p.n}</Text>
        </Row>
      ) : (
        <Text color={apagado} maxLines={1} style={{ fontSize: 13 }}>{`${d.feitos} de ${d.total} feitos`}</Text>
      )}
    </Column>
  );
};

const hojeWidget = createWidget('Hoje', HojeAndroid, WIDGET_ENTRAR);
const pequeno = createWidget('HojePequeno', HojePequenoAndroid, WIDGET_ENTRAR);

/* o app chama isto (AtualizarWidget). O Android não tem linha do tempo: o widget escolhe o dia pelo relógio quando é redesenhado */
export function mostrarNoWidget(p: WidgetHojeProps) {
  hojeWidget.updateSnapshot(p);
  pequeno.updateSnapshot(p);
}
