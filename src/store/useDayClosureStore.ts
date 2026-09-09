import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface DayClosureChecklistItem {
  id: string;
  label: string;
  required: boolean;
  checked: boolean;
}

/** Registro de un cierre del día hecho desde el wizard de Operaciones. */
export interface DayClosureRecord {
  id: string;
  /** YYYY-MM-DD (hora local) del día que se cierra. */
  date: string;
  /** ISO del momento en que se confirmó. */
  closedAt: string;
  businessUnitId: number | null;
  locationId: number | null;
  locationName: string | null;
  userName: string | null;
  totals: { sales: number; invoices: number; avgTicket: number; tips: number };
  boxesOpen: number;
  boxesClosed: number;
  checklist: DayClosureChecklistItem[];
  notes: string;
  /** false hasta que exista el endpoint del backend y se envíe. */
  synced: boolean;
}

interface DayClosureState {
  /** Más reciente primero. Se conservan los últimos MAX_RECORDS. */
  closures: DayClosureRecord[];
  addClosure: (record: DayClosureRecord) => void;
  markSynced: (id: string) => void;
}

const MAX_RECORDS = 90;

/**
 * Persistencia LOCAL del cierre del día. Antes el wizard simulaba el envío con un
 * setTimeout y no quedaba rastro. Con esto al menos hay registro (quién, cuándo,
 * totales, checklist, notas) hasta que el backend exponga el endpoint.
 */
export const useDayClosureStore = create<DayClosureState>()(
  persist(
    (set) => ({
      closures: [],
      addClosure: (record) =>
        set((state) => ({ closures: [record, ...state.closures].slice(0, MAX_RECORDS) })),
      markSynced: (id) =>
        set((state) => ({
          closures: state.closures.map((c) => (c.id === id ? { ...c, synced: true } : c)),
        })),
    }),
    {
      name: 'comandpos-day-closures',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
