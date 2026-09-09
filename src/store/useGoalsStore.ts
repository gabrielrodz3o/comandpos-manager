import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PeriodGoal {
  salesGoal: number;
  expenseBudget: number;
}

/** Ámbito de una meta: una sucursal concreta o el consolidado de la empresa. */
export type GoalScope = number | 'all';

interface GoalsState {
  /** Metas por ámbito + periodo, clave `${scope}|YYYY-MM` (ver goalKey). */
  goals: Record<string, PeriodGoal>;
  setGoal: (scope: GoalScope, period: string, goal: PeriodGoal) => void;
  clearGoal: (scope: GoalScope, period: string) => void;
}

/** Clave de periodo 'YYYY-MM' a partir de una fecha ISO (o Date). */
export const periodKey = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/** Clave compuesta ámbito + periodo. */
export const goalKey = (scope: GoalScope, period: string): string => `${scope}|${period}`;

/**
 * Resuelve el ámbito de meta que corresponde a lo que el usuario está viendo.
 * Con una sola sucursal, consolidado y sucursal son lo mismo → siempre 'all'
 * (evita que la meta "desaparezca" según cómo quedó el selector de sucursal).
 */
export const goalScope = (selectedLocationId: number | null, locationCount: number): GoalScope =>
  locationCount <= 1 ? 'all' : selectedLocationId ?? 'all';

const STORE_VERSION = 1;

export const useGoalsStore = create<GoalsState>()(
  persist(
    (set) => ({
      goals: {},
      setGoal: (scope, period, goal) =>
        set((state) => ({ goals: { ...state.goals, [goalKey(scope, period)]: goal } })),
      clearGoal: (scope, period) =>
        set((state) => {
          const next = { ...state.goals };
          delete next[goalKey(scope, period)];
          return { goals: next };
        }),
    }),
    {
      name: 'comandpos-goals',
      version: STORE_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      // v0 guardaba la clave 'YYYY-MM' sin ámbito → se migra como consolidado.
      migrate: (persisted, version) => {
        const state = persisted as Partial<GoalsState>;
        if (version < 1 && state.goals) {
          const goals: Record<string, PeriodGoal> = {};
          for (const [k, v] of Object.entries(state.goals)) {
            goals[k.includes('|') ? k : goalKey('all', k)] = v;
          }
          return { ...state, goals } as GoalsState;
        }
        return state as GoalsState;
      },
    },
  ),
);
