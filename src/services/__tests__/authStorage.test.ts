import { AUTH_STORAGE_KEY, createAuthStorage, type StoredSession } from '../authStorage';
import type { AuthUser } from '@/types/business';
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('expo-secure-store', () => ({}));
const memoryStorage = () => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: jest.fn(async (k: string) => data.get(k) ?? null),
    setItem: jest.fn(async (k: string, v: string) => {
      data.set(k, v);
    }),
    removeItem: jest.fn(async (k: string) => {
      data.delete(k);
    }),
  };
};
const user = { use_id: 17 } as AuthUser;
const session: StoredSession = {
  apiBaseUrl: 'https://a.example',
  token: 'private-token',
  user,
  sessionId: 'session-a',
};

describe('almacenamiento de sesión', () => {
  it('migra una sesión antigua y elimina el token de AsyncStorage', async () => {
    const metadata = memoryStorage();
    const secrets = memoryStorage();
    metadata.data.set(AUTH_STORAGE_KEY, JSON.stringify({ state: { ...session, sessionId: undefined } }));
    const storage = createAuthStorage(metadata, secrets);
    const restored = await storage.load(session.apiBaseUrl);
    expect(restored.token).toBe(session.token);
    expect(restored.sessionId).toBeTruthy();
    expect(metadata.data.get(AUTH_STORAGE_KEY)).not.toContain('private-token');
    expect((await storage.load(session.apiBaseUrl)).token).toBe(session.token);
  });
  it('no deja el token antiguo en texto plano si falla Keychain', async () => {
    const metadata = memoryStorage();
    const secrets = memoryStorage();
    metadata.data.set(AUTH_STORAGE_KEY, JSON.stringify({ state: session }));
    secrets.setItem.mockRejectedValueOnce(new Error('locked'));
    await expect(createAuthStorage(metadata, secrets).load(session.apiBaseUrl)).rejects.toThrow('locked');
    expect(metadata.data.get(AUTH_STORAGE_KEY)).not.toContain('private-token');
  });
  it('no restaura credenciales huérfanas ni de otro usuario/servidor', async () => {
    const metadata = memoryStorage();
    const secrets = memoryStorage();
    const storage = createAuthStorage(metadata, secrets);
    await storage.save(session);
    metadata.data.delete(AUTH_STORAGE_KEY);
    expect((await storage.load(session.apiBaseUrl)).token).toBeNull();
    await storage.save(session);
    const raw = JSON.parse(metadata.data.get(AUTH_STORAGE_KEY)!);
    raw.state.user.use_id = 99;
    metadata.data.set(AUTH_STORAGE_KEY, JSON.stringify(raw));
    expect((await storage.load(session.apiBaseUrl)).token).toBeNull();
    await storage.save(session);
    expect((await storage.load(session.apiBaseUrl, 'https://b.example')).token).toBeNull();
  });
  it('serializa logout y nuevo login; el último usuario es quien se restaura', async () => {
    const metadata = memoryStorage();
    const secrets = memoryStorage();
    const storage = createAuthStorage(metadata, secrets);
    const second = {
      ...session,
      token: 'second-token',
      user: { use_id: 18 } as AuthUser,
      sessionId: 'session-b',
    };
    await Promise.all([
      storage.save(session),
      storage.save({ ...session, token: null, user: null }),
      storage.save(second),
    ]);
    expect(await storage.load(session.apiBaseUrl)).toEqual(second);
    expect(metadata.data.get(AUTH_STORAGE_KEY)).not.toContain('second-token');
  });
  it('un fallo al borrar Keychain no permite restaurar la sesión cerrada', async () => {
    const metadata = memoryStorage();
    const secrets = memoryStorage();
    const storage = createAuthStorage(metadata, secrets);
    await storage.save(session);
    secrets.removeItem.mockRejectedValueOnce(new Error('locked'));
    await expect(storage.save({ ...session, token: null, user: null })).rejects.toThrow();
    expect((await storage.load(session.apiBaseUrl)).token).toBeNull();
  });
  it('intenta borrar la credencial aunque falle la escritura de metadatos al salir', async () => {
    const metadata = memoryStorage();
    const secrets = memoryStorage();
    const storage = createAuthStorage(metadata, secrets);
    await storage.save(session);
    metadata.setItem.mockRejectedValueOnce(new Error('disk full'));
    await expect(storage.save({ ...session, token: null, user: null })).rejects.toThrow('disk full');
    expect((await storage.load(session.apiBaseUrl)).token).toBeNull();
  });
  it('propaga un fallo de lectura para que la app permita recuperarse sin autenticar', async () => {
    const metadata = memoryStorage();
    const secrets = memoryStorage();
    metadata.getItem.mockRejectedValueOnce(new Error('unavailable'));
    await expect(createAuthStorage(metadata, secrets).load(session.apiBaseUrl)).rejects.toThrow(
      'unavailable',
    );
  });
});
