/**
 * Geometría vectorial del monograma ComandPOS: la "C" con la gráfica de barras
 * ascendentes en su interior.
 *
 * Reconstruida a partir de `assets/splash-icon.png` (1024×1024) midiendo el
 * canal alfa: círculos exterior/interior, los dos cortes a 45° de la abertura,
 * el arco concéntrico donde apoyan las barras y el remate en "marcador" de la
 * barra alta. Coincide con el PNG en ~98 % (IoU); el resto es antialiasing.
 *
 * Todas las coordenadas están en el espacio del PNG original (1024×1024), así
 * que la primera pantalla de la app puede solaparse pixel a pixel con el splash
 * nativo (que muestra ese mismo PNG con `resizeMode: contain`).
 */

export interface Pt {
  x: number;
  y: number;
}

interface Circle {
  cx: number;
  cy: number;
  r: number;
}

export const MONOGRAM = {
  /** Contorno exterior de la "C". */
  outer: { cx: 535, cy: 511, r: 236 } as Circle,
  /** Hueco de la "C" (el centro está desplazado a la derecha, como en tipografía). */
  inner: { cx: 541, cy: 511, r: 142 } as Circle,
  /** Corte superior de la abertura: recta `y = cutUpper − x` (45°, sube hacia la derecha). */
  cutUpper: 1073,
  /** Corte inferior de la abertura: recta `y = x − cutLower` (45°, baja hacia la derecha). */
  cutLower: 64,
  /** Las bases de las barras 1–3 siguen este arco concéntrico al hueco. */
  barsBaseR: 128,
  /** Radio de las esquinas superiores de cada barra. */
  cornerR: 6,
  /** Barras 1–3 (de izquierda a derecha), su base la recorta el arco `barsBaseR`. */
  bars: [
    { x0: 461, x1: 503, top: 579 },
    { x0: 524, x1: 565, top: 541 },
    { x0: 586, x1: 628, top: 503 },
  ],
  /** Barra alta: sobresale del hueco y remata abajo en un chevron tipo "marcador". */
  tallBar: {
    x0: 649,
    x1: 690,
    top: 464,
    left: { x: 649, y: 582 } as Pt,
    apex: { x: 658, y: 573 } as Pt,
    right: { x: 690, y: 605 } as Pt,
  },
} as const;

const fmt = (n: number): string => String(Math.round(n * 100) / 100);
const pt = (p: Pt): string => `${fmt(p.x)} ${fmt(p.y)}`;

/**
 * Intersección del lado derecho entre la recta `y = k + sign·x` y un círculo.
 * Se usa para los dos cortes a 45° de la abertura (sign = −1 arriba, +1 abajo).
 */
export function rightIntersection(c: Circle, sign: 1 | -1, k: number): Pt {
  // (x − cx)² + (sign·x + m)² = r²   con m = k − cy   y sign² = 1
  // ⇒ 2x² + 2(sign·m − cx)x + (cx² + m² − r²) = 0
  const m = k - c.cy;
  const b = c.cx - sign * m;
  const disc = b * b - 2 * (c.cx * c.cx + m * m - c.r * c.r);
  if (disc < 0) throw new Error('La recta no corta el círculo');
  const x = (b + Math.sqrt(disc)) / 2;
  return { x, y: k + sign * x };
}

/** Punto inferior del arco de base de las barras para una abscisa dada. */
export function barBaseY(x: number): number {
  const { cx, cy } = MONOGRAM.inner;
  const r = MONOGRAM.barsBaseR;
  const dx = x - cx;
  return cy + Math.sqrt(r * r - dx * dx);
}

/** Path SVG de la "C" (placa): arco exterior, corte inferior, arco interior, corte superior. */
export function buildCPath(): string {
  const { outer, inner, cutUpper, cutLower } = MONOGRAM;
  const aOut = rightIntersection(outer, -1, cutUpper);
  const aIn = rightIntersection(inner, -1, cutUpper);
  const bOut = rightIntersection(outer, 1, -cutLower);
  const bIn = rightIntersection(inner, 1, -cutLower);
  return [
    `M ${pt(aOut)}`,
    // Exterior: de arriba-derecha a abajo-derecha dando la vuelta por la izquierda (antihorario en pantalla).
    `A ${outer.r} ${outer.r} 0 1 0 ${pt(bOut)}`,
    `L ${pt(bIn)}`,
    // Interior: de vuelta por la izquierda (horario en pantalla).
    `A ${inner.r} ${inner.r} 0 1 1 ${pt(aIn)}`,
    'Z',
  ].join(' ');
}

/** Cabecera común de las barras: lado izquierdo, esquinas redondeadas y lado derecho. */
function barHead(x0: number, x1: number, top: number): string {
  const r = MONOGRAM.cornerR;
  return [
    `M ${fmt(x0)} ${fmt(top + r)}`,
    `A ${r} ${r} 0 0 1 ${fmt(x0 + r)} ${fmt(top)}`,
    `L ${fmt(x1 - r)} ${fmt(top)}`,
    `A ${r} ${r} 0 0 1 ${fmt(x1)} ${fmt(top + r)}`,
  ].join(' ');
}

/** Paths SVG de las cuatro barras, de la más baja a la más alta. */
export function buildBarPaths(): string[] {
  const R = MONOGRAM.barsBaseR;
  const short = MONOGRAM.bars.map(({ x0, x1, top }) => {
    const yR = barBaseY(x1);
    const yL = barBaseY(x0);
    return [
      barHead(x0, x1, top),
      `L ${fmt(x1)} ${fmt(yR)}`,
      // Base curva siguiendo el arco concéntrico (horario en pantalla, de derecha a izquierda).
      `A ${R} ${R} 0 0 1 ${fmt(x0)} ${fmt(yL)}`,
      'Z',
    ].join(' ');
  });
  const t = MONOGRAM.tallBar;
  const tall = [barHead(t.x0, t.x1, t.top), `L ${pt(t.right)}`, `L ${pt(t.apex)}`, `L ${pt(t.left)}`, 'Z'].join(' ');
  return [...short, tall];
}

/** Caja envolvente ajustada del monograma, en coordenadas del PNG. */
export const MONOGRAM_VIEWBOX = (() => {
  const { outer, cutLower } = MONOGRAM;
  const right = rightIntersection(outer, 1, -cutLower).x;
  const x = outer.cx - outer.r;
  const y = outer.cy - outer.r;
  return {
    x,
    y,
    width: Math.ceil(right) - x,
    height: outer.r * 2,
  };
})();

export const MONOGRAM_VIEWBOX_STR = `${MONOGRAM_VIEWBOX.x} ${MONOGRAM_VIEWBOX.y} ${MONOGRAM_VIEWBOX.width} ${MONOGRAM_VIEWBOX.height}`;

/** alto / ancho del monograma. */
export const MONOGRAM_ASPECT = MONOGRAM_VIEWBOX.height / MONOGRAM_VIEWBOX.width;

/**
 * Fracción del ancho de pantalla que ocupa el monograma bajo el splash nativo
 * (`resizeMode: contain` de un PNG 1024×1024 en una pantalla vertical).
 */
export const MONOGRAM_SPLASH_FRACTION = MONOGRAM_VIEWBOX.width / 1024;

/** Paths listos para usar (se calculan una sola vez). */
export const MONOGRAM_PATHS = {
  c: buildCPath(),
  bars: buildBarPaths(),
} as const;
