import { api } from './apiClient';
import { logger } from '@utils/logger';
import type { AuthUser } from '@/types/business';

interface LoginPayload {
  username: string;
  password: string;
  rememberMe?: boolean;
  location_id?: number;
}

interface LoginResponse {
  user: AuthUser;
  token: string;
}

export const login = async (payload: LoginPayload): Promise<LoginResponse> => {
  logger.info('[auth.login]', 'request', { username: payload.username });
  const { data } = await api.post<LoginResponse>('/auth/login', {
    rememberMe: true, // siempre solicitar token de larga duración
    ...payload,
  });
  logger.info('[auth.login]', 'response user keys:', Object.keys(data.user ?? {}));
  logger.debug('[auth.login]', 'business_units_with_access:', JSON.stringify(data.user?.business_units_with_access, null, 2));
  return data;
};

/**
 * Verifica el estado actual del usuario contra el backend.
 * Devuelve el user fresco con use_sta_id actualizado.
 */
export interface MeResponse {
  user: AuthUser;
  /** Versión mínima soportada de la app (null si el backend aún no la manda). */
  minVersion: string | null;
  minVersionMessage: string | null;
}

// Nombres tolerados para la versión mínima, en la raíz, en `user`, `app` o `meta`.
const MIN_VERSION_KEYS = ['min_app_version', 'app_min_version', 'minimum_app_version', 'min_version'];
const pickMinVersion = (o: unknown): string | null => {
  if (!o || typeof o !== 'object') return null;
  for (const k of MIN_VERSION_KEYS) {
    const v = (o as Record<string, unknown>)[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return null;
};

export const fetchMe = async (): Promise<MeResponse> => {
  const { data } = await api.get<Record<string, unknown>>('/auth/me');
  const user = ((data.user as AuthUser | undefined) ?? (data as unknown as AuthUser));
  const minVersion =
    pickMinVersion(data) ?? pickMinVersion(data.user) ?? pickMinVersion(data.app) ?? pickMinVersion(data.meta);
  const msg = (data.min_app_version_message ?? data.update_message) as string | undefined;
  return { user, minVersion, minVersionMessage: typeof msg === 'string' ? msg : null };
};

export const me = async (): Promise<AuthUser> => (await fetchMe()).user;

export const logout = async (): Promise<void> => {
  try {
    await api.post('/auth/logout');
  } catch {
    // backend puede no tener este endpoint — no es crítico
  }
};
