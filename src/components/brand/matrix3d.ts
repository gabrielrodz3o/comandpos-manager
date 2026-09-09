/**
 * Matrices 4×4 por columnas (mismo orden que RN y CSS `matrix3d`) para componer
 * en un solo `matrix` la cadena `perspective · scale · rotateX · rotateY · translateZ`.
 * RN no expone translateZ y no permite mezclar `matrix` con otros transforms.
 * Funciones puras marcadas como worklet: se pueden llamar desde `useAnimatedStyle`.
 */

/** Producto de matrices 4×4 por columnas: `a × b`. */
export function mul(a: number[], b: number[]): number[] {
  'worklet';
  const o = new Array<number>(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] =
        a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

/**
 * Matriz equivalente a `[{perspective}, {scale}, {rotateX}, {rotateY}, {translateZ}]`
 * con la semántica de CSS: el punto se traslada en z primero, luego se rota, se
 * escala y al final se proyecta. Ángulos en grados.
 */
export function transform3D(
  perspective: number,
  scale: number,
  rotXDeg: number,
  rotYDeg: number,
  z: number,
): number[] {
  'worklet';
  const rx = (rotXDeg * Math.PI) / 180;
  const ry = (rotYDeg * Math.PI) / 180;
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const P = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1 / perspective, 0, 0, 0, 1];
  const S = [scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, 1];
  const RX = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1];
  const RY = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
  const TZ = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, z, 1];
  return mul(mul(mul(mul(P, S), RX), RY), TZ);
}

/** Aplica la matriz a un punto (x, y, z) y devuelve el punto proyectado en 2D (división por w). */
export function project(m: number[], x: number, y: number, z: number): { x: number; y: number } {
  'worklet';
  const px = m[0] * x + m[4] * y + m[8] * z + m[12];
  const py = m[1] * x + m[5] * y + m[9] * z + m[13];
  const pw = m[3] * x + m[7] * y + m[11] * z + m[15];
  return { x: px / pw, y: py / pw };
}
