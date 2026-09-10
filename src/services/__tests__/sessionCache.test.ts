import {
  createSessionCache,
  sessionCacheKey,
  invalidateSession,
  sessionRequestContext,
} from '../sessionCache';
import type { PersistedClient } from '@tanstack/react-query-persist-client';
import { bindSessionRequest, assertCurrentSession } from '../sessionRequests';
import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
jest.mock('@react-native-async-storage/async-storage', () => ({}));
const snapshot: PersistedClient = { timestamp: 1, buster: 'v1', clientState: { queries: [], mutations: [] } };
const storage = () => ({
  getItem: jest.fn(async (_k: string): Promise<string | null> => null),
  setItem: jest.fn(async (_k: string, _v: string) => {}),
  removeItem: jest.fn(async (_k: string) => {}),
});

describe('caché y peticiones por sesión', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  it('dos cuentas con IDs de empresa iguales no comparten datos ni claves', async () => {
    const a = sessionCacheKey('https://a.example', 1, 'a');
    const b = sessionCacheKey('https://a.example', 2, 'b');
    expect(a).not.toBe(b);
    expect(a).not.toBe(sessionCacheKey('https://b.example', 1, 'a'));
    const first = createSessionCache(a, storage());
    const second = createSessionCache(b, storage());
    first.client.setQueryData(['today', 42], { sales: 900 });
    expect(second.client.getQueryData(['today', 42])).toBeUndefined();
    await first.dispose();
    await second.dispose();
  });
  it('una escritura programada no vuelve a crear la caché después del logout', async () => {
    const disk = storage();
    const cache = createSessionCache('a', disk);
    cache.persister.persistClient(snapshot);
    await cache.dispose();
    jest.advanceTimersByTime(2000);
    await Promise.resolve();
    expect(disk.setItem).not.toHaveBeenCalled();
    expect(disk.removeItem).toHaveBeenCalledWith('a');
  });
  it('borra después de una escritura que ya estaba en vuelo', async () => {
    const disk = storage();
    let finish!: () => void;
    disk.setItem.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const cache = createSessionCache('a', disk);
    cache.persister.persistClient(snapshot);
    jest.advanceTimersByTime(1000);
    await Promise.resolve();
    const disposed = cache.dispose();
    finish();
    await disposed;
    expect(disk.removeItem).toHaveBeenCalledWith('a');
    expect(disk.setItem.mock.invocationCallOrder[0]).toBeLessThan(
      disk.removeItem.mock.invocationCallOrder[0],
    );
  });
  it('descarta una restauración que termina tras cerrar sesión', async () => {
    const disk = storage();
    let finish!: (s: string) => void;
    disk.getItem.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const cache = createSessionCache('a', disk);
    const restore = cache.persister.restoreClient();
    await cache.dispose();
    finish(JSON.stringify(snapshot));
    expect(await restore).toBeUndefined();
  });
  it('aborta las APIs de la sesión anterior y rechaza respuestas tardías', () => {
    const config = bindSessionRequest({ headers: new AxiosHeaders() } as InternalAxiosRequestConfig);
    invalidateSession();
    expect(config.signal?.aborted).toBe(true);
    expect(() => assertCurrentSession(config)).toThrow('Sesión anterior');
    expect(sessionRequestContext().signal.aborted).toBe(false);
  });
  it('mantiene la cancelación solicitada por el consumidor', () => {
    const original = new AbortController();
    const config = bindSessionRequest({
      headers: new AxiosHeaders(),
      signal: original.signal,
    } as InternalAxiosRequestConfig);
    original.abort();
    expect(config.signal?.aborted).toBe(true);
    config.releaseSessionSignal?.();
  });
});
