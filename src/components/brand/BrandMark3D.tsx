import React, { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { MONOGRAM_ASPECT, MONOGRAM_PATHS, MONOGRAM_VIEWBOX, MONOGRAM_VIEWBOX_STR } from './monogramGeometry';
import { transform3D } from './matrix3d';

/**
 * Monograma ComandPOS en 3D, sin dependencias nativas nuevas (solo Reanimated +
 * react-native-svg, que ya están en el bundle): la "C" es una placa con grosor y
 * las cuatro barras son columnas que se levantan sobre ella.
 *
 * Cómo se logra el 3D: cada "capa" es una copia del vector en una vista propia
 * con la transformación `perspective · scale · rotateX · rotateY · translateZ`.
 * RN no expone translateZ y no permite mezclar `matrix` con otros transforms,
 * así que la matriz 4×4 completa se compone en el worklet y se pasa como único
 * `matrix`. Al ser una sola vista por capa, iOS y Android proyectan el z
 * correctamente, y como todo son transforms, la animación corre entera en el
 * hilo de UI (sin re-render de React ni redibujo del SVG).
 *
 * Variantes:
 * - `intro`: arranca plano e idéntico al splash nativo, se levanta, brilla y queda flotando.
 * - `idle`: ya en pose 3D, flota suavemente con destello periódico (hero del login).
 * - `static`: pose 3D fija, sin movimiento (pantallas informativas).
 * Respeta "Reducir movimiento": pose fija sin bucles ni despegue.
 */
export type BrandMarkVariant = 'intro' | 'idle' | 'static';

export interface BrandMark3DProps {
  /** Ancho del monograma en px. El alto es `size × MONOGRAM_ASPECT`. */
  size: number;
  variant?: BrandMarkVariant;
  /** Solo `intro`: se llama cuando la coreografía de entrada terminó. */
  onSettled?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Pose de reposo: vista un poco desde arriba y desde la derecha (se ven las caras superior y derecha). */
const REST_X = -10;
const REST_Y = -20;
const FLOAT_AMP_X = 3.5;
const FLOAT_AMP_Y = 6;

/** Copias que forman el grosor de la placa y la altura de cada barra. */
const PLAQUE_LAYERS = 9;
const BAR_LAYERS = 5;
/** Grosor de la placa y altura de cada barra, relativos al ancho. */
const PLAQUE_DEPTH = 0.085;
const BAR_RISE = [0.05, 0.065, 0.085, 0.11] as const;

/** Duración de la coreografía de entrada hasta quedar "asentado". */
export const BRAND_INTRO_SETTLE_MS = 1250;
const LIFT_DELAY_MS = 90;

const FACE = '#FFFFFF';
// Caras laterales: material blanco en sombra, con el rebote verde del entorno.
const PLAQUE_SIDE_NEAR = '#D6ECE2';
const PLAQUE_SIDE_FAR = '#6FAE96';
const BAR_SIDE_NEAR = '#EAF6F0';
const BAR_SIDE_FAR = '#B3D8C8';

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: string, b: string, t: number): string => {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const ch = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${ch[0]},${ch[1]},${ch[2]})`;
};

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedPath = Animated.createAnimatedComponent(Path);

interface Pose {
  rotX: SharedValue<number>;
  rotY: SharedValue<number>;
  scale: SharedValue<number>;
}

interface LayerProps extends Pose {
  size: number;
  /** Desplazamiento en z (px) cuando `progress` = 1. Negativo = hacia atrás. */
  zAt: number;
  progress: SharedValue<number>;
  children: React.ReactNode;
}

/** Una copia del vector en su propia vista con transform 3D completo. */
const Layer: React.FC<LayerProps> = ({ size, zAt, progress, rotX, rotY, scale, children }) => {
  const height = size * MONOGRAM_ASPECT;
  const perspective = size * 5.5;
  const animated = useAnimatedStyle(() => ({
    transform: [{ matrix: transform3D(perspective, scale.value, rotX.value, rotY.value, zAt * progress.value) }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: 0, top: 0, width: size, height }, animated]}
    >
      {children}
    </Animated.View>
  );
};

const Sheet: React.FC<{ size: number; children: React.ReactNode }> = ({ size, children }) => (
  <Svg width={size} height={size * MONOGRAM_ASPECT} viewBox={MONOGRAM_VIEWBOX_STR}>
    {children}
  </Svg>
);

/** Cara frontal de la placa: blanco con iluminación cenital y un destello que la recorre. */
const PlaqueFace: React.FC<{ size: number; sheen: SharedValue<number>; lit: SharedValue<number> }> = ({
  size,
  sheen,
  lit,
}) => {
  const vb = MONOGRAM_VIEWBOX;
  const band = 260;
  const sheenProps = useAnimatedProps(() => ({
    x: vb.x - band * 1.6 + sheen.value * (vb.width + band * 3.2),
  }));
  const shadeProps = useAnimatedProps(() => ({ opacity: lit.value }));
  return (
    <Sheet size={size}>
      <Defs>
        <ClipPath id="cface">
          <Path d={MONOGRAM_PATHS.c} />
        </ClipPath>
        <SvgLinearGradient id="cshade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="0.45" stopColor="#B9F5DC" stopOpacity="0.12" />
          <Stop offset="1" stopColor="#047557" stopOpacity="0.28" />
        </SvgLinearGradient>
        <SvgLinearGradient id="csheen" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.95" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </SvgLinearGradient>
      </Defs>
      <Path d={MONOGRAM_PATHS.c} fill={FACE} />
      <AnimatedPath d={MONOGRAM_PATHS.c} fill="url(#cshade)" animatedProps={shadeProps} />
      <AnimatedRect
        animatedProps={sheenProps}
        y={vb.y - vb.height * 0.3}
        width={band}
        height={vb.height * 1.6}
        fill="url(#csheen)"
        clipPath="url(#cface)"
        rotation={22}
        origin={`${vb.x + vb.width / 2}, ${vb.y + vb.height / 2}`}
      />
    </Sheet>
  );
};

export const BrandMark3D: React.FC<BrandMark3DProps> = ({ size, variant = 'idle', onSettled, style }) => {
  const reduceMotion = useReducedMotion();
  const animateIn = variant === 'intro' && !reduceMotion;
  const float = variant !== 'static' && !reduceMotion;
  const height = size * MONOGRAM_ASPECT;
  const restX = variant === 'intro' ? -17 : REST_X;
  const restY = variant === 'intro' ? -28 : REST_Y;

  const rotX = useSharedValue(animateIn ? 0 : restX);
  const rotY = useSharedValue(animateIn ? 0 : restY);
  const scale = useSharedValue(1);
  const depth = useSharedValue(animateIn ? 0 : 1);
  const rise0 = useSharedValue(animateIn ? 0 : 1);
  const rise1 = useSharedValue(animateIn ? 0 : 1);
  const rise2 = useSharedValue(animateIn ? 0 : 1);
  const rise3 = useSharedValue(animateIn ? 0 : 1);
  const lit = useSharedValue(animateIn ? 0 : 1);
  const sheen = useSharedValue(0);
  const rises = [rise0, rise1, rise2, rise3];

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const sine = Easing.inOut(Easing.sin);

    const startFloat = () => {
      const halfY = 2600;
      const halfX = 1900;
      rotY.value = withSequence(
        withTiming(restY + FLOAT_AMP_Y, { duration: halfY / 2, easing: sine }),
        withRepeat(
          withSequence(
            withTiming(restY - FLOAT_AMP_Y, { duration: halfY, easing: sine }),
            withTiming(restY + FLOAT_AMP_Y, { duration: halfY, easing: sine }),
          ),
          -1,
          false,
        ),
      );
      rotX.value = withSequence(
        withTiming(restX - FLOAT_AMP_X, { duration: halfX / 2, easing: sine }),
        withRepeat(
          withSequence(
            withTiming(restX + FLOAT_AMP_X, { duration: halfX, easing: sine }),
            withTiming(restX - FLOAT_AMP_X, { duration: halfX, easing: sine }),
          ),
          -1,
          false,
        ),
      );
      sheen.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withDelay(3600, withTiming(1, { duration: 760, easing: Easing.inOut(Easing.cubic) })),
        ),
        -1,
        false,
      );
    };

    if (animateIn) {
      const d = LIFT_DELAY_MS;
      const liftSpring = { damping: 15, stiffness: 72 };
      // Un giro breve revela el canto antes de asentarse en la pose final.
      rotX.value = withDelay(d, withSequence(
        withTiming(-24, { duration: 380, easing: Easing.out(Easing.cubic) }),
        withTiming(restX, { duration: 650, easing: sine }),
      ));
      rotY.value = withDelay(d, withSequence(
        withTiming(-38, { duration: 420, easing: Easing.out(Easing.cubic) }),
        withTiming(restY, { duration: 610, easing: sine }),
      ));
      scale.value = withDelay(d, withSpring(1.12, liftSpring));
      depth.value = withDelay(d, withSpring(1, { damping: 16, stiffness: 80 }));
      lit.value = withDelay(d, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
      // Las barras "cuentan": suben escalonadas con un pequeño rebote.
      rises.forEach((r, i) => {
        r.value = withDelay(d + 240 + i * 90, withSpring(1, { damping: 11, stiffness: 150 }));
      });
      sheen.value = withDelay(d + 520, withTiming(1, { duration: 720, easing: Easing.inOut(Easing.cubic) }));
      if (onSettled) timers.push(setTimeout(onSettled, BRAND_INTRO_SETTLE_MS));
      if (float) timers.push(setTimeout(startFloat, BRAND_INTRO_SETTLE_MS + 100));
    } else {
      if (onSettled) timers.push(setTimeout(onSettled, variant === 'intro' ? 600 : 0));
      if (float) timers.push(setTimeout(startFloat, 350));
    }
    return () => {
      timers.forEach(clearTimeout);
      [rotX, rotY, scale, depth, ...rises, lit, sheen].forEach(cancelAnimation);
    };
    // Solo al montar: la coreografía depende de la variante inicial.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shadowStyle = useAnimatedStyle(() => ({
    opacity: 0.55 * lit.value,
    transform: [
      { translateX: -Math.sin((rotY.value * Math.PI) / 180) * size * 0.12 },
      { translateY: -(1 - lit.value) * size * 0.06 },
      { scaleX: 0.9 + 0.1 * depth.value },
    ],
  }));

  const pose: Pose = { rotX, rotY, scale };
  const depthPx = size * (variant === 'intro' ? 0.115 : PLAQUE_DEPTH);

  const plaqueLayers: React.ReactNode[] = [];
  for (let k = PLAQUE_LAYERS - 1; k >= 1; k--) {
    const t = k / (PLAQUE_LAYERS - 1);
    plaqueLayers.push(
      <Layer key={`p${k}`} size={size} zAt={-t * depthPx} progress={depth} {...pose}>
        <Sheet size={size}>
          <Path d={MONOGRAM_PATHS.c} fill={mix(PLAQUE_SIDE_NEAR, PLAQUE_SIDE_FAR, t)} />
        </Sheet>
      </Layer>,
    );
  }

  const barLayers: React.ReactNode[] = [];
  MONOGRAM_PATHS.bars.forEach((d, i) => {
    const risePx = size * BAR_RISE[i] * (variant === 'intro' ? 1.3 : 1);
    for (let k = 0; k < BAR_LAYERS; k++) {
      const t = k / (BAR_LAYERS - 1);
      const top = k === BAR_LAYERS - 1;
      barLayers.push(
        <Layer key={`b${i}-${k}`} size={size} zAt={t * risePx} progress={rises[i]} {...pose}>
          <Sheet size={size}>
            <Path d={d} fill={top ? FACE : mix(BAR_SIDE_FAR, BAR_SIDE_NEAR, t)} />
          </Sheet>
        </Layer>,
      );
    }
  });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="ComandPOS"
      style={[{ width: size, height }, style]}
    >
      {/* Sombra proyectada sobre el fondo */}
      <Animated.View
        pointerEvents="none"
        style={[
          { position: 'absolute', left: -size * 0.1, top: height * 0.84, width: size * 1.2, height: size * 0.32 },
          shadowStyle,
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 120 32">
          <Defs>
            <RadialGradient id="cshadow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#02160F" stopOpacity="0.7" />
              <Stop offset="0.6" stopColor="#02160F" stopOpacity="0.25" />
              <Stop offset="1" stopColor="#02160F" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse cx="60" cy="16" rx="60" ry="16" fill="url(#cshadow)" />
        </Svg>
      </Animated.View>

      {plaqueLayers}
      <Layer size={size} zAt={0} progress={depth} {...pose}>
        <PlaqueFace size={size} sheen={sheen} lit={lit} />
      </Layer>
      {barLayers}
    </View>
  );
};
