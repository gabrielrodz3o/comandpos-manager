/** Versión "1.2.3" (tolera "v1.2", "1.2.3-beta", "1.2.3+7") → [1, 2, 3]. */
export const parseVersion = (v: string): [number, number, number] => {
  const parts = String(v ?? '')
    .trim()
    .replace(/^v/i, '')
    .split(/[+-]/)[0]
    .split('.')
    .map((p) => parseInt(p, 10));
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
};

export const compareVersions = (a: string, b: string): -1 | 0 | 1 => {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] < pb[i]) return -1;
    if (pa[i] > pb[i]) return 1;
  }
  return 0;
};

/** true si `current` es menor que `min` (y ambas existen). */
export const isBelowMinVersion = (current: string | null | undefined, min: string | null | undefined): boolean =>
  !!current && !!min && compareVersions(current, min) < 0;
