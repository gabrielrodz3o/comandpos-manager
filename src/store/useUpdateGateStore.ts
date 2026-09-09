import { create } from 'zustand';

interface UpdateGateState {
  /** Versión mínima soportada que reporta el backend (null = sin restricción). */
  minVersion: string | null;
  /** Mensaje opcional del backend para la pantalla de bloqueo. */
  message: string | null;
  setMinVersion: (v: string | null, message?: string | null) => void;
}

/** No se persiste: se rellena en cada /auth/me (health check). */
export const useUpdateGateStore = create<UpdateGateState>((set) => ({
  minVersion: null,
  message: null,
  setMinVersion: (minVersion, message = null) => set({ minVersion, message }),
}));
