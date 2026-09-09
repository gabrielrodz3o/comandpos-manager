import { mul, project, transform3D } from '../matrix3d';

const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const close = (a: number[], b: number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 6));

describe('matrix3d', () => {
  it('mul: identidad y orden (a × b ≠ b × a)', () => {
    const T = [...I];
    T[12] = 5; // translateX 5
    const S = [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1];
    close(mul(I, T), T);
    // (S × T)·p = S(T p): traslada y luego escala → traslación final 10.
    expect(mul(S, T)[12]).toBe(10);
    // (T × S)·p = T(S p): escala y luego traslada → traslación final 5.
    expect(mul(T, S)[12]).toBe(5);
  });

  it('sin rotación ni z solo queda la perspectiva en m[11]', () => {
    const m = transform3D(800, 1, 0, 0, 0);
    const expected = [...I];
    expected[11] = -1 / 800;
    close(m, expected);
  });

  it('translateZ se proyecta según la rotación (semántica CSS)', () => {
    // rotateY 90°: el eje z local cae sobre +x de pantalla.
    const my = transform3D(1e9, 1, 0, 90, 10);
    expect(my[12]).toBeCloseTo(10, 6);
    expect(my[13]).toBeCloseTo(0, 6);
    // rotateX 90°: el eje z local cae sobre −y de pantalla (y crece hacia abajo).
    const mx = transform3D(1e9, 1, 90, 0, 10);
    expect(mx[12]).toBeCloseTo(0, 6);
    expect(mx[13]).toBeCloseTo(-10, 6);
  });

  it('la perspectiva encoge lo que está detrás (z < 0) y agranda lo que está delante', () => {
    const behind = project(transform3D(800, 1, 0, 0, -80), 100, 0, 0);
    const front = project(transform3D(800, 1, 0, 0, 80), 100, 0, 0);
    expect(behind.x).toBeCloseTo(100 * (800 / 880), 6);
    expect(front.x).toBeCloseTo(100 * (800 / 720), 6);
  });

  it('con la pose de reposo (−10°, −20°) las capas traseras se desplazan arriba-derecha', () => {
    // Placa: la cara está en z=0 y el grosor detrás (z<0). Con rotateY<0 el borde derecho
    // se acerca al espectador, así que las copias traseras asoman hacia la derecha; con
    // rotateX<0 el borde superior se acerca y las copias traseras asoman hacia arriba.
    const face = project(transform3D(900, 1, -10, -20, 0), 0, 0, 0);
    const back = project(transform3D(900, 1, -10, -20, -14), 0, 0, 0);
    expect(back.x).toBeGreaterThan(face.x);
    expect(back.y).toBeLessThan(face.y);
  });
});
