import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withRepeat, withTiming,
} from 'react-native-reanimated';
import { palette } from '@theme/colors';
import { BrandMark3D } from './BrandMark3D';
import { BrandAtmosphere } from './BrandAtmosphere';
import { MONOGRAM_ASPECT, MONOGRAM_SPLASH_FRACTION } from './monogramGeometry';
import { markIntroDone } from './introGate';

interface BrandIntroProps {
  ready: boolean;
  onDone: () => void;
}

const EXIT_MS = 320;

/** Continúa el splash nativo y sale cuando la entrada y la hidratación terminan. */
export const BrandIntro: React.FC<BrandIntroProps> = ({ ready, onDone }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const size = Math.round(Math.min(width, height, 540) * MONOGRAM_SPLASH_FRACTION);
  const markHeight = size * MONOGRAM_ASPECT;
  const [settled, setSettled] = useState(false);
  const onSettled = useCallback(() => setSettled(true), []);
  const onDoneRef = useRef(onDone);
  useEffect(() => { onDoneRef.current = onDone; }, [onDone]);

  const exit = useSharedValue(0);
  const reveal = useSharedValue(reduceMotion ? 1 : 0);
  const word = useSharedValue(reduceMotion ? 1 : 0);
  const sweep = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    reveal.value = withDelay(80, withTiming(1, { duration: 850 }));
    word.value = withDelay(430, withTiming(1, { duration: 530, easing: Easing.out(Easing.cubic) }));
    sweep.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.cubic) }), -1);
    return () => {
      cancelAnimation(reveal);
      cancelAnimation(word);
      cancelAnimation(sweep);
    };
  }, [reduceMotion, reveal, word, sweep]);

  useEffect(() => {
    if (!settled || !ready) return;
    const finish = () => { markIntroDone(); onDoneRef.current(); };
    if (reduceMotion) { finish(); return; }
    exit.value = withTiming(1, { duration: EXIT_MS, easing: Easing.in(Easing.cubic) });
    const timer = setTimeout(finish, EXIT_MS + 20);
    return () => { clearTimeout(timer); cancelAnimation(exit); };
  }, [settled, ready, reduceMotion, exit]);

  const sceneStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.value }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: reveal.value }));
  const markStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -reveal.value * 22 }, { scale: 1 + exit.value * 0.12 }],
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.value, transform: [{ translateY: (1 - word.value) * 14 }],
  }));
  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -48 + sweep.value * 180 }],
  }));

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.scene, sceneStyle]}>
        <Animated.View pointerEvents="none" style={[styles.eyebrow, { top: insets.top + 32 }, wordStyle]}>
          <View style={styles.eyebrowLine} />
          <Text style={styles.eyebrowText}>COMANDPOS MANAGER</Text>
          <View style={styles.eyebrowLine} />
        </Animated.View>
        <BrandAtmosphere size={Math.min(width * 1.2, 580)} reducedMotion={reduceMotion} />
        <Animated.View style={markStyle}>
          <BrandMark3D size={size} variant="intro" onSettled={onSettled} />
        </Animated.View>
        <Animated.View style={[styles.wordmark, { marginTop: markHeight / 2 + 32 }, wordStyle]}>
          <View style={styles.brandName}>
            <Text style={styles.brandText}>Comand</Text>
            <Text style={[styles.brandText, styles.brandAccent]}>POS</Text>
          </View>
          <Text style={styles.tagline}>Tu negocio, en tus manos.</Text>
        </Animated.View>
        <Animated.View style={[styles.footer, { bottom: insets.bottom + 34 }, wordStyle]}>
          <View accessibilityRole="progressbar" accessibilityLabel="Preparando ComandPOS Manager"
            accessibilityState={{ busy: true }} style={styles.track}>
            {reduceMotion ? <View style={styles.staticTrack} /> : <Animated.View style={[styles.sweep, sweepStyle]} />}
          </View>
          <Text accessibilityLiveRegion="polite" style={styles.status}>
            {ready ? 'Abriendo tu espacio de trabajo' : 'Preparando tu espacio de trabajo'}
          </Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.dark.brandDeep },
  backdrop: { backgroundColor: '#032D25' },
  scene: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  eyebrow: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 12 },
  eyebrowLine: { width: 18, height: 1, backgroundColor: 'rgba(167,243,208,0.3)' },
  eyebrowText: { fontSize: 10, fontWeight: '700', letterSpacing: 2.3, color: '#A7CFC0' },
  wordmark: { position: 'absolute', top: '50%', left: 20, right: 20, alignItems: 'center' },
  brandName: { flexDirection: 'row', alignItems: 'baseline' },
  brandText: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', letterSpacing: -1.3 },
  brandAccent: { color: '#8EF0C3' },
  tagline: { color: '#AFCDC1', fontSize: 13, letterSpacing: 0.2, marginTop: 9, textAlign: 'center' },
  footer: { position: 'absolute', left: 24, right: 24, alignItems: 'center', gap: 16 },
  track: { width: 132, height: 3, borderRadius: 2, backgroundColor: 'rgba(167,243,208,0.12)', overflow: 'hidden' },
  sweep: { width: 48, height: 3, borderRadius: 2, backgroundColor: '#8EF0C3' },
  staticTrack: { width: 44, height: 3, backgroundColor: '#8EF0C3', alignSelf: 'center' },
  status: { color: '#AFCDC1', fontSize: 11, fontWeight: '500', textAlign: 'center' },
});
