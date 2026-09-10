import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient } from '@tanstack/react-query';
import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client';

interface CacheStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
export const sessionCacheKey = (server: string, userId: number, sessionId: string) =>
  `comandpos-cache-v2:${encodeURIComponent(JSON.stringify([server.replace(/\/+$/, ''), userId, sessionId]))}`;

/** El cierre cancela también escrituras demoradas y restauraciones que ya estaban en vuelo. */
export function createSessionCache(key: string | null, storage: CacheStorage = AsyncStorage) {
  let active = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let writes: Promise<unknown> = Promise.resolve();
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 30_000,
        gcTime: 86_400_000,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
      },
    },
  });
  const append = (fn: () => Promise<unknown>) => {
    writes = writes.then(fn, fn).catch(() => undefined);
    return writes;
  };
  const persister: Persister = {
    persistClient: (snapshot) => {
      if (!active || !key) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        void append(async () => {
          if (active) await storage.setItem(key, JSON.stringify(snapshot));
        });
      }, 1000);
    },
    restoreClient: async () => {
      if (!active || !key) return undefined;
      try {
        const raw = await storage.getItem(key);
        return active && raw ? (JSON.parse(raw) as PersistedClient) : undefined;
      } catch {
        return undefined;
      }
    },
    removeClient: async () => {
      clearTimeout(timer);
      if (key) await append(() => storage.removeItem(key));
    },
  };
  return {
    client,
    persister,
    dispose: () => {
      active = false;
      clearTimeout(timer);
      void client.cancelQueries();
      client.clear();
      return persister.removeClient();
    },
  };
}

let current: ReturnType<typeof createSessionCache> | undefined;
let currentKey: string | null | undefined;
let requests = new AbortController();
let generation = 0;
export const sessionRequestContext = () => ({ signal: requests.signal, generation });
export function invalidateSession() {
  generation += 1;
  requests.abort();
  requests = new AbortController();
  void current?.dispose();
  current = undefined;
  currentKey = undefined;
}
export function getSessionCache(key: string | null) {
  if (!current || currentKey !== key) {
    void current?.dispose();
    current = createSessionCache(key);
    currentKey = key;
  }
  return current;
}
