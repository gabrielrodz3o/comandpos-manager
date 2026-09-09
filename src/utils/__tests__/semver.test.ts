import { parseVersion, compareVersions, isBelowMinVersion } from '../semver';

describe('semver', () => {
  it('parsea formatos tolerantes', () => {
    expect(parseVersion('1.0.6')).toEqual([1, 0, 6]);
    expect(parseVersion('v1.2')).toEqual([1, 2, 0]);
    expect(parseVersion('1.2.3-beta+9')).toEqual([1, 2, 3]);
    expect(parseVersion('')).toEqual([0, 0, 0]);
  });
  it('compara numéricamente, no como texto', () => {
    expect(compareVersions('1.0.10', '1.0.9')).toBe(1);
    expect(compareVersions('1.0.6', '1.0.6')).toBe(0);
    expect(compareVersions('1.0.5', '1.1.0')).toBe(-1);
  });
  it('isBelowMinVersion solo bloquea con ambas versiones presentes', () => {
    expect(isBelowMinVersion('1.0.5', '1.0.6')).toBe(true);
    expect(isBelowMinVersion('1.0.6', '1.0.6')).toBe(false);
    expect(isBelowMinVersion('1.0.6', null)).toBe(false);
    expect(isBelowMinVersion(undefined, '1.0.6')).toBe(false);
  });
});
