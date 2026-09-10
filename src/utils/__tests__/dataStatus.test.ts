import { countLabel, dataStatus } from '../dataStatus';
const base = { hasData: false, error: false, pending: false, online: true };
describe('estados de datos financieros', () => {
  it('distingue un error sin datos de un cero confirmado', () => {
    expect(dataStatus({ ...base, error: true })).toBe('error');
    expect(dataStatus({ ...base, hasData: true })).toBe('ready');
    expect(countLabel(0, false)).toBe('—');
    expect(countLabel(0, true)).toBe('0');
  });
  it('conserva datos guardados cuando falla el refresco o no hay red', () => {
    expect(dataStatus({ ...base, hasData: true, error: true })).toBe('cached');
    expect(dataStatus({ ...base, hasData: true, online: false })).toBe('cached');
  });
  it('sin caché y sin red muestra recuperación, no un spinner infinito', () => {
    expect(dataStatus({ ...base, online: false, pending: true })).toBe('offline-empty');
    expect(dataStatus({ ...base, pending: true })).toBe('loading');
  });
});
