import React, { useEffect, useRef, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import Animated, {
  Easing,
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { palette } from '@theme/colors';
import { BrandMark3D } from './BrandMark3D';
import { MONOGRAM_ASPECT, MONOGRAM_SPLASH_FRACTION } from './monogramGeometry';
import { markIntroDone } from './introGate';

interface BrandIntroProps {
  /** Cuando es `true` (stores hidratados) y la coreografía ya asentó, la intro sale y llama `onDone`. */
  ready: boolean;
  onDone: () => void;
}

const EXIT_MS = 320;

/**
 * Continuación animada del splash nativo. El primer frame reproduce el splash
 * (mismo fondo `brandDeep`, mismo monograma, mismo tamaño y posición: el PNG
 * 1024² se muestra con `contain`, así que el monograma ocupa `MONOGRAM_SPLASH_FRACTION`
 * del ancho, centrado). Desde ahí la marca cobra volumen, brilla y flota hasta
 * que la app está lista; entonces se desvanece y `index` redirige con un fade.
 */
export const BrandIntro: React.FC<BrandIntroProps> = ({ ready, onDone }) => {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const size = Math.round(width * MONOGRAM_SPLASH_FRACTION);
  const markHeight = size * MONOGRAM_ASPECT;

  const [settled, setSettled] = useState(false);
  const exit = useSharedValue(0);
  const finishing = useRef(false);

  useEffect(() => {
    if (!settled || !ready || finishing.current) return;
    finishing.current = true;
    const finish = () => {
      markIntroDone();
      onDone();
    };
    if (reduceMotion) {
      finish();
      return;
    }
    exit.value = withTiming(1, { duration: EXIT_MS, easing: Easing.in(Easing.cubic) });
    const t = setTimeout(finish, EXIT_MS + 20);
    return () => clearTimeout(t);
    // `onDone` viene de un setState estable en index.tsx.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, ready, reduceMotion]);

  const markExit = useAnimatedStyle(() => ({
    opacity: 1 - exit.value,
    transform: [{ scale: 1 + exit.value * 0.14 }],
  }));
  const wordExit = useAnimatedStyle(() => ({
    opacity: 1 - exit.value,
    transform: [{ translateY: exit.value * 10 }],
  }));

  const glow = width * 1.6;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: palette.dark.brandDeep,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <StatusBar style="light" />

      {/* Foco de luz detrás de la marca: aparece con el despegue, así el primer frame sigue siendo el splash. */}
      <Animated.View
        pointerEvents="none"
        entering={FadeIn.delay(160).duration(900)}
        style={{ position: 'absolute', width: glow, height: glow }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="cglow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#12A57C" stopOpacity="0.55" />
              <Stop offset="0.45" stopColor="#0A8B67" stopOpacity="0.22" />
              <Stop offset="1" stopColor={palette.dark.brandDeep} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="50" fill="url(#cglow)" />
        </Svg>
      </Animated.View>

      <Animated.View style={markExit}>
        <BrandMark3D size={size} variant="intro" onSettled={() => setSettled(true)} />
      </Animated.View>

      {/* Wordmark bajo la marca, sin desplazar el monograma del centro (posición absoluta). */}
      <Animated.View
        pointerEvents="none"
        entering={FadeInUp.delay(620).duration(620)}
        style={[
          {
            position: 'absolute',
            top: '50%',
            left: 0,
            right: 0,
            marginTop: markHeight / 2 + 30,
            alignItems: 'center',
          },
          wordExit,
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Text style={{ color: '#FFFFFF', fontSize: 26, fontWeight: '800', letterSpacing: -0.7 }}>Comand</Text>
          <Text style={{ color: '#A7F3D0', fontSize: 26, fontWeight: '800', letterSpacing: -0.7 }}>POS</Text>
        </View>
        <Text
          style={{
            color: 'rgba(234,253,245,0.72)',
            fontSize: 11,
            fontWeight: '800',
            letterSpacing: 3,
            marginTop: 6,
          }}
        >
          MANAGER
        </Text>
      </Animated.View>
    </View>
  );
};
