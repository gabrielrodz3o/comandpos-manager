import { useEffect, useRef } from 'react';
import { isoDate } from '@utils/dates';
import { publishTodayWidgetSnapshot, type TodayWidgetSnapshot } from '@/widgets/todaySnapshot';

interface Args {
  summary: { total_sales: number; num_facturas: number; avg_ticket: number } | undefined;
  deltaPct: number;
  prevSales: number;
  openBoxes: number;
  label: string;
  /** false cuando el tab Hoy está filtrado por hora: el widget siempre muestra el día completo. */
  enabled: boolean;
  dataUpdatedAt: number;
  previousAvailable: boolean;
}

/** Cada vez que el tab Hoy recibe datos nuevos, los publica para los widgets. */
export const useTodayWidgetSync = ({
  summary,
  deltaPct,
  prevSales,
  openBoxes,
  label,
  enabled,
  dataUpdatedAt,
  previousAvailable,
}: Args) => {
  const lastSig = useRef('');
  useEffect(() => {
    if (!enabled || !summary || !dataUpdatedAt) return;
    const snapshot: TodayWidgetSnapshot = {
      sales: Number(summary.total_sales) || 0,
      invoices: Number(summary.num_facturas) || 0,
      avgTicket: Number(summary.avg_ticket) || 0,
      deltaPct: previousAvailable && prevSales > 0 ? deltaPct : null,
      openBoxes,
      label,
      date: isoDate(new Date()),
      updatedAt: new Date(dataUpdatedAt).toISOString(),
    };
    // Evita republicar (y recargar el widget) si nada relevante cambió.
    const sig = [
      snapshot.sales,
      snapshot.invoices,
      snapshot.openBoxes,
      snapshot.date,
      snapshot.label,
      snapshot.deltaPct,
      snapshot.avgTicket,
      snapshot.updatedAt,
    ].join('|');
    if (sig === lastSig.current) return;
    lastSig.current = sig;
    void publishTodayWidgetSnapshot(snapshot);
  }, [enabled, summary, deltaPct, prevSales, openBoxes, label, dataUpdatedAt, previousAvailable]);
};
