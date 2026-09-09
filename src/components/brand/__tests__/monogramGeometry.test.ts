import {
  MONOGRAM,
  MONOGRAM_ASPECT,
  MONOGRAM_PATHS,
  MONOGRAM_SPLASH_FRACTION,
  MONOGRAM_VIEWBOX,
  barBaseY,
  buildBarPaths,
  buildCPath,
  rightIntersection,
} from '../monogramGeometry';

describe('monogramGeometry', () => {
  it('los cortes a 45° cortan los círculos donde se midió en el PNG', () => {
    // Valores medidos sobre assets/splash-icon.png (ver comentario del módulo).
    const aOut = rightIntersection(MONOGRAM.outer, -1, MONOGRAM.cutUpper);
    expect(aOut.x).toBeCloseTo(714.8, 0);
    expect(aOut.y).toBeCloseTo(358.2, 0);

    const aIn = rightIntersection(MONOGRAM.inner, -1, MONOGRAM.cutUpper);
    expect(aIn.x).toBeCloseTo(651, 0);
    expect(aIn.y).toBeCloseTo(422, 0);

    const bOut = rightIntersection(MONOGRAM.outer, 1, -MONOGRAM.cutLower);
    expect(bOut.x).toBeCloseTo(720.7, 0);
    expect(bOut.y).toBeCloseTo(656.7, 0);

    const bIn = rightIntersection(MONOGRAM.inner, 1, -MONOGRAM.cutLower);
    expect(bIn.x).toBeCloseTo(656, 0);
    expect(bIn.y).toBeCloseTo(592, 0);
  });

  it('lanza si la recta no toca el círculo', () => {
    expect(() => rightIntersection({ cx: 0, cy: 0, r: 10 }, 1, 100)).toThrow();
  });

  it('la base de las barras sigue el arco medido (±2 px)', () => {
    expect(barBaseY(503)).toBeCloseTo(633, -1);
    expect(barBaseY(565)).toBeCloseTo(637, -1);
    expect(barBaseY(628)).toBeCloseTo(605, -1);
  });

  it('genera paths SVG válidos, cerrados y sin NaN', () => {
    const paths = [buildCPath(), ...buildBarPaths()];
    expect(paths).toHaveLength(5);
    for (const d of paths) {
      expect(d.startsWith('M ')).toBe(true);
      expect(d.endsWith('Z')).toBe(true);
      expect(d).not.toMatch(/NaN|undefined/);
    }
    // La "C" son dos arcos grandes (exterior + interior) unidos por los dos cortes.
    expect(buildCPath().match(/ A /g)).toHaveLength(2);
    // Cada barra corta tiene dos esquinas redondeadas + el arco de base; la alta, dos esquinas + chevron.
    const bars = buildBarPaths();
    expect(bars[0].match(/ A /g)).toHaveLength(3);
    expect(bars[3].match(/ A /g)).toHaveLength(2);
    expect(bars[3]).toContain(`L ${MONOGRAM.tallBar.apex.x} ${MONOGRAM.tallBar.apex.y}`);
    expect(MONOGRAM_PATHS.c).toBe(buildCPath());
  });

  it('el viewBox envuelve el monograma y conserva la proporción del PNG', () => {
    expect(MONOGRAM_VIEWBOX).toEqual({ x: 299, y: 275, width: 422, height: 472 });
    expect(MONOGRAM_ASPECT).toBeCloseTo(472 / 422, 5);
    // El monograma ocupa ~41 % del ancho de pantalla bajo el splash nativo.
    expect(MONOGRAM_SPLASH_FRACTION).toBeCloseTo(0.412, 2);
  });
});
