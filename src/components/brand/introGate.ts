/**
 * Señal global "la intro de marca terminó". Permite que superficies que aparecen
 * en el arranque (p. ej. el tour de onboarding) esperen a que la animación 3D
 * del splash termine en vez de taparla.
 */
let done = false;
const waiters: Array<() => void> = [];

export function markIntroDone(): void {
  done = true;
  waiters.splice(0).forEach((fn) => fn());
}

/**
 * Resuelve cuando la intro termina. Si la intro nunca se monta (p. ej. cold start
 * por deep link directo a una ruta), resuelve igual pasado `timeoutMs`.
 */
export function waitForIntro(timeoutMs = 4000): Promise<void> {
  if (done) return Promise.resolve();
  return new Promise((resolve) => {
    const t = setTimeout(resolve, timeoutMs);
    waiters.push(() => {
      clearTimeout(t);
      resolve();
    });
  });
}

/** Solo para tests. */
export function __resetIntroGate(): void {
  done = false;
  waiters.length = 0;
}
