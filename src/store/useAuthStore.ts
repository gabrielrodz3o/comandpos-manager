import { create } from 'zustand';
import type { AuthUser } from '@/types/business';
import { authStorage, newSessionId, normalizeServer, type StoredSession } from '@services/authStorage';
import { invalidateSession } from '@services/sessionCache';
import { useBusinessStore } from './useBusinessStore';
import { clearTodayWidgetSnapshot } from '@/widgets/todaySnapshot';
import { useFiltersStore } from './useFiltersStore';

const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL?.trim() || undefined;
export const DEFAULT_API_BASE_URL = ENV_API_URL ?? 'https://api.comandpos.com';
interface AuthState extends StoredSession {
  hydrated: boolean;
  storageError: string | null;
  hydrate: () => Promise<void>;
  setApiBaseUrl: (url: string) => void;
  setAuth: (token: string, user: AuthUser) => Promise<void>;
  setUser: (user: AuthUser) => void;
  logout: () => void;
}
const STORAGE_ERROR =
  'No se pudo acceder al almacenamiento seguro. Desbloquea el dispositivo e inicia sesión de nuevo.';
const empty = { token: null, user: null, sessionId: null };
const sessionOnly = (s: StoredSession): StoredSession => ({
  apiBaseUrl: s.apiBaseUrl,
  token: s.token,
  user: s.user,
  sessionId: s.sessionId,
});
let hydrating: Promise<void> | undefined;
let revision = 0;
const resetSession = () => {
  invalidateSession();
  useBusinessStore.getState().reset();
  useFiltersStore.getState().reset();
  void clearTodayWidgetSnapshot();
};
export const useAuthStore = create<AuthState>((set, get) => ({
  apiBaseUrl: DEFAULT_API_BASE_URL,
  ...empty,
  hydrated: false,
  storageError: null,
  hydrate: () => {
    if (get().hydrated) return Promise.resolve();
    if (hydrating) return hydrating;
    const started = revision;
    hydrating = authStorage
      .load(DEFAULT_API_BASE_URL, ENV_API_URL)
      .then((session) => {
        if (revision !== started) return;
        if (!session.token) resetSession();
        set({ ...session, hydrated: true, storageError: null });
      })
      .catch(() => {
        if (revision !== started) return;
        resetSession();
        set({ ...empty, hydrated: true, storageError: STORAGE_ERROR });
      })
      .finally(() => {
        hydrating = undefined;
      });
    return hydrating;
  },
  setApiBaseUrl: (url) => {
    const apiBaseUrl = normalizeServer(url);
    if (apiBaseUrl === get().apiBaseUrl) return;
    revision += 1;
    resetSession();
    set({ apiBaseUrl, ...empty, hydrated: true });
    void authStorage.save(sessionOnly(get())).catch(() => set({ storageError: STORAGE_ERROR }));
  },
  setAuth: async (token, user) => {
    const started = ++revision;
    const session = { apiBaseUrl: get().apiBaseUrl, token, user, sessionId: newSessionId() };
    try {
      await authStorage.save(session);
    } catch {
      throw new Error('No se pudo guardar la sesión de forma segura. Intenta de nuevo.');
    }
    if (revision !== started) throw new Error('La sesión cambió. Inicia sesión de nuevo.');
    resetSession();
    set({ ...session, hydrated: true, storageError: null });
  },
  setUser: (user) => {
    if (!get().token || get().user?.use_id !== user.use_id) return;
    set({ user });
    void authStorage.save(sessionOnly(get())).catch(() => set({ storageError: STORAGE_ERROR }));
  },
  logout: () => {
    revision += 1;
    resetSession();
    set({ ...empty, storageError: null, hydrated: true });
    void authStorage.save(sessionOnly(get())).catch(() => set({ storageError: STORAGE_ERROR }));
  },
}));
