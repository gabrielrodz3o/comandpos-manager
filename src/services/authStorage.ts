import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { AuthUser } from '@/types/business';

export const AUTH_STORAGE_KEY = 'comandpos-auth';
const SECRET_KEY = 'comandpos-session-v2';
export interface StoredSession {
  apiBaseUrl: string;
  token: string | null;
  user: AuthUser | null;
  sessionId: string | null;
}
interface StoragePort {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
export const normalizeServer = (url: string) => url.trim().replace(/\/+$/, '');
const identity = (s: StoredSession) =>
  JSON.stringify([normalizeServer(s.apiBaseUrl), s.user?.use_id, s.sessionId]);
export const newSessionId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Serializa login/logout/migración para que una escritura antigua no reviva una sesión. */
export function createAuthStorage(metadata: StoragePort, secrets: StoragePort) {
  let pending: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(operation: () => Promise<T>): Promise<T> => {
    const next = pending.then(operation, operation);
    pending = next.catch(() => undefined);
    return next;
  };
  const writeMetadata = (session: StoredSession) => {
    const { token: _token, ...state } = session;
    return metadata.setItem(AUTH_STORAGE_KEY, JSON.stringify({ state, version: 2 }));
  };
  return {
    load: (defaultServer: string, forcedServer?: string) =>
      enqueue(async (): Promise<StoredSession> => {
        const empty: StoredSession = {
          apiBaseUrl: forcedServer ?? defaultServer,
          token: null,
          user: null,
          sessionId: null,
        };
        const raw = await metadata.getItem(AUTH_STORAGE_KEY);
        // Keychain puede sobrevivir a una desinstalación. Sin metadatos no se restaura.
        if (!raw) return empty;
        const state = JSON.parse(raw).state as Partial<StoredSession>;
        const server = normalizeServer(state.apiBaseUrl || defaultServer);
        if (forcedServer && server !== normalizeServer(forcedServer)) {
          await writeMetadata(empty);
          await secrets.removeItem(SECRET_KEY);
          return empty;
        }
        if (!state.user?.use_id) {
          await writeMetadata({ ...empty, apiBaseUrl: server });
          return { ...empty, apiBaseUrl: server };
        }
        const session: StoredSession = {
          apiBaseUrl: server,
          user: state.user,
          token: null,
          sessionId: state.sessionId ?? newSessionId(),
        };
        if (state.token) {
          // Migración: nunca conservar el token en texto plano si el almacén seguro falla.
          try {
            await secrets.setItem(
              SECRET_KEY,
              JSON.stringify({ token: state.token, identity: identity(session) }),
            );
          } finally {
            await writeMetadata(session);
          }
        }
        const secret = await secrets.getItem(SECRET_KEY);
        const credential = secret ? JSON.parse(secret) : null;
        if (
          credential?.identity === identity(session) &&
          typeof credential.token === 'string' &&
          credential.token
        ) {
          return { ...session, token: credential.token };
        }
        await writeMetadata({ ...empty, apiBaseUrl: server });
        return { ...empty, apiBaseUrl: server };
      }),
    save: (session: StoredSession) =>
      enqueue(async () => {
        if (session.token && session.user) {
          await secrets.setItem(
            SECRET_KEY,
            JSON.stringify({ token: session.token, identity: identity(session) }),
          );
          await writeMetadata(session);
        } else {
          // Primero quitar la identidad: aunque falle Keychain, no puede restaurarse.
          const results = await Promise.allSettled([
            writeMetadata({ ...session, token: null, user: null, sessionId: null }),
            secrets.removeItem(SECRET_KEY),
          ]);
          const failed = results.find((result) => result.status === 'rejected');
          if (failed?.status === 'rejected') throw failed.reason;
        }
      }),
  };
}

// En web el token solo vive en memoria; al recargar se vuelve a iniciar sesión.
const memory = new Map<string, string>();
const secretStorage: StoragePort =
  Platform.OS === 'web'
    ? {
        getItem: async (key) => memory.get(key) ?? null,
        setItem: async (key, value) => {
          memory.set(key, value);
        },
        removeItem: async (key) => {
          memory.delete(key);
        },
      }
    : {
        getItem: (key) => SecureStore.getItemAsync(key),
        setItem: (key, value) =>
          SecureStore.setItemAsync(key, value, {
            keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
          }),
        removeItem: (key) => SecureStore.deleteItemAsync(key),
      };
export const authStorage = createAuthStorage(AsyncStorage, secretStorage);
