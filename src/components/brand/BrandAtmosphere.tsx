import React, { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming,
} from 'react-native-reanimated';

/** Luz y órbitas vectoriales; solo se animan transforms y opacidad de tres vistas. */
export function BrandAtmosphere({ size, reducedMotion }: { size: number; reducedMotion: boolean }) {
  const glowId = `aura-${useId().replace(/:/g, '')}`;
  const reveal = useSharedValue(reducedMotion ? 1 : 0);
  const turn = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    reveal.value = withDelay(100, withTiming(1, { duration: 800 }));
    turn.value = withRepeat(withTiming(360, { duration: 14000, easing: Easing.linear }), -1);
    breathe.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => {
      cancelAnimation(reveal);
      cancelAnimation(turn);
      cancelAnimation(breathe);
    };
  }, [reducedMotion, reveal, turn, breathe]);

  const aura = useAnimatedStyle(() => ({
    opacity: reveal.value * (0.8 + breathe.value * 0.2),
    transform: [{ scale: 0.92 + breathe.value * 0.08 }],
  }));
  const orbit = useAnimatedStyle(() => ({
    opacity: reveal.value * 0.85,
    transform: [{ rotate: `${turn.value}deg` }],
  }));
  const counterOrbit = useAnimatedStyle(() => ({
    opacity: reveal.value * 0.55,
    transform: [{ rotate: `${-turn.value * 0.7}deg` }],
  }));

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[styles.stage, { width: size, height: size }]}>
      <Animated.View style={[StyleSheet.absoluteFill, aura]}>
        <Svg width="100%" height="100%" viewBox="0 0 400 400">
          <Defs>
            <RadialGradient id={glowId} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#5FFFC7" stopOpacity="0.38" />
              <Stop offset="0.36" stopColor="#10B981" stopOpacity="0.22" />
              <Stop offset="1" stopColor="#10B981" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="200" cy="200" r="200" fill={`url(#${glowId})`} />
          <Ellipse cx="200" cy="286" rx="93" ry="17" fill="none" stroke="#6EE7B7" strokeOpacity="0.13" />
          <Ellipse cx="200" cy="286" rx="68" ry="10" fill="none" stroke="#6EE7B7" strokeOpacity="0.16" />
        </Svg>
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, styles.orbitPlane]}>
        <Animated.View style={[StyleSheet.absoluteFill, orbit]}>
          <Svg width="100%" height="100%" viewBox="0 0 400 400">
            <Circle cx="200" cy="200" r="145" fill="none" stroke="#A7F3D0" strokeOpacity="0.18" strokeWidth="0.8" />
            <Circle cx="200" cy="200" r="145" fill="none" stroke="#A7F3D0" strokeWidth="1.6"
              strokeDasharray="95 816" strokeLinecap="round" />
            <Circle cx="345" cy="200" r="8" fill="#6EE7B7" opacity="0.12" />
            <Circle cx="345" cy="200" r="3" fill="#D1FAE5" />
            <Circle cx="55" cy="200" r="2" fill="#6EE7B7" />
          </Svg>
        </Animated.View>
      </View>
      <View style={[StyleSheet.absoluteFill, styles.secondPlane]}>
        <Animated.View style={[StyleSheet.absoluteFill, counterOrbit]}>
          <Svg width="100%" height="100%" viewBox="0 0 400 400">
            <Circle cx="200" cy="200" r="169" fill="none" stroke="#A7F3D0" strokeOpacity="0.22" strokeWidth="0.7" />
            <Circle cx="200" cy="200" r="169" fill="none" stroke="#6EE7B7" strokeWidth="1"
              strokeDasharray="44 1018" strokeLinecap="round" />
            <Circle cx="369" cy="200" r="2.5" fill="#D1FAE5" />
            <Circle cx="200" cy="31" r="1.5" fill="#D1FAE5" />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { position: 'absolute' },
  orbitPlane: { transform: [{ perspective: 900 }, { rotateZ: '-24deg' }, { rotateX: '58deg' }] },
  secondPlane: { transform: [{ perspective: 900 }, { rotateZ: '32deg' }, { rotateX: '62deg' }] },
});
