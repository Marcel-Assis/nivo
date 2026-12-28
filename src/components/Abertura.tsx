/* A tela de carregamento do Nivo (Marcel, 28/12/2026: "coloque uma tela de carregamento").
   Continua a abertura do celular (expo-splash-screen, assets/abertura.png) e a da web (#abertura em public/index.html): o mesmo
   símbolo, do mesmo tamanho e no mesmo lugar, então a troca não pisca. Enquanto espera, a escada sobe: os três degraus acendem um
   por vez e, por último, o quadradinho lima no alto (aonde você quer chegar). Com "reduzir movimento", o símbolo fica parado.
   Depois de um segundo, uma linha em cinza diz o que está acontecendo. Caderno: sem cartão, só o símbolo e o texto.
   Onde aparece: src/app/_layout.tsx (Esperar), enquanto a conta abre e, no aparelho novo, enquanto chega o que já está na conta. */
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Text, View } from 'react-native';
import { COR } from '../tema/cores';
import { useEscuro, useSeda } from '../tema/useCores';

export const TAMANHO_ABERTURA = 120; // igual ao imageWidth do expo-splash-screen em app.json

/* as peças da escada no quadro de 100 do símbolo (o mesmo desenho de Simbolo em ui.tsx) */
const DEGRAUS = [
  { x: 14, y: 66, w: 22, h: 20 },
  { x: 36, y: 48, w: 22, h: 38 },
  { x: 58, y: 36, w: 28, h: 50 },
  { x: 64, y: 12, w: 16, h: 16 }, // o quadradinho
];

export function Abertura({ texto = 'Abrindo o seu dia' }: { texto?: string }) {
  const escuro = useEscuro();
  const seda = useSeda();
  const passo = useRef(new Animated.Value(0)).current;
  const [parado, setParado] = useState(false);
  const [mostraTexto, setMostraTexto] = useState(false);

  useEffect(() => {
    let vivo = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(r => vivo && setParado(r))
      .catch(() => {});
    const t = setTimeout(() => setMostraTexto(true), 1000);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    if (parado) return;
    /* 0 → 4: um degrau por vez, segura no alto e recomeça */
    const volta = Animated.loop(
      Animated.sequence([
        Animated.timing(passo, { toValue: 4, duration: 1100, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }),
        Animated.delay(450),
        Animated.timing(passo, { toValue: 0, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    volta.start();
    return () => volta.stop();
  }, [parado, passo]);

  const t = TAMANHO_ABERTURA;
  const arte = t * 0.74;
  const margem = (t - arte) / 2;
  return (
    <View
      className="absolute inset-0 items-center justify-center bg-fundo"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Abrindo o Nivo"
      accessibilityLiveRegion="polite"
    >
      <View
        className={escuro && !seda ? 'border border-linha' : ''}
        style={{ width: t, height: t, borderRadius: t * 0.24, backgroundColor: COR.simbolo }}
      >
        {DEGRAUS.map((d, i) => (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: margem + (d.x / 100) * arte,
              top: margem + (d.y / 100) * arte,
              width: (d.w / 100) * arte + (i < 2 ? 0.5 : 0), // meio ponto a mais: sem fresta entre os degraus
              height: (d.h / 100) * arte,
              backgroundColor: COR['sobre-simbolo'],
              opacity: parado ? 1 : passo.interpolate({ inputRange: [i, i + 0.35], outputRange: [0.22, 1], extrapolate: 'clamp' }),
            }}
          />
        ))}
      </View>
      {/* a linha fica sempre no layout (só some): o símbolo não pula quando ela aparece */}
      <View className="absolute left-0 right-0 items-center" style={{ top: '50%', marginTop: t / 2 + 28, opacity: mostraTexto ? 1 : 0 }}>
        <Text className="text-[15px] text-apagado" accessibilityElementsHidden importantForAccessibility="no">
          {texto}
        </Text>
      </View>
    </View>
  );
}
