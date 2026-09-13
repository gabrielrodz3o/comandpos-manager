import { useEffect, useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useBusinessStore } from '@store/useBusinessStore';
import { fetchFinancialOverview } from '@services/dashboard';
import { fetchBoxesClosed } from '@services/reports/boxes';
import { useEffectiveLocationId } from './useEffectiveLocationId';
import { isoDate } from '@utils/dates';
import { logger } from '@utils/logger';
import { locName } from '@utils/format';
import { filterActiveLocations, type LocationInfo } from '@/types/business';
import type { BoxEntry } from '@/types/reports';

/** Caja etiquetada con su sucursal: en consolidado se mezclan varias. */
export interface TodayBox extends BoxEntry {
  location_id: number;
  location_name: string;
}

export type TodayRange = 'today' | '7d' | '30d';

const computeRange = (range: TodayRange): { start: string; end: string; label: string } => {
  const end = new Date();
  const start = new Date();
  if (range === 'today') {
    return { start: isoDate(start), end: isoDate(end), label: 'Hoy' };
  }
  if (range === '7d') {
    start.setDate(end.getDate() - 6);
    return { start: isoDate(start), end: isoDate(end), label: 'Últimos 7 días' };
  }
  start.setDate(end.getDate() - 29);
  return { start: isoDate(start), end: isoDate(end), label: 'Últimos 30 días' };
};

const previousRange = (range: TodayRange): { start: string; end: string } => {
  const end = new Date();
  const start = new Date();
  if (range === 'today') {
    start.setDate(end.getDate() - 1);
    end.setDate(end.getDate() - 1);
    return { start: isoDate(start), end: isoDate(end) };
  }
  if (range === '7d') {
    end.setDate(end.getDate() - 7);
    start.setDate(end.getDate() - 6);
    return { start: isoDate(start), end: isoDate(end) };
  }
  end.setDate(end.getDate() - 30);
  start.setDate(end.getDate() - 29);
  return { start: isoDate(start), end: isoDate(end) };
};

interface Body {
  business_unit_id: number;
  start_date: string;
  end_date: string;
  location_id?: number;
  location_ids?: number[];
}

const buildBody = (
  buId: number,
  start: string,
  end: string,
  selectedLocationId: number | null,
  activeLocations: number[],
): Body => {
  const body: Body = {
    business_unit_id: buId,
    start_date: start,
    end_date: end,
  };
  if (selectedLocationId) {
    body.location_id = selectedLocationId;
  } else if (activeLocations.length > 0) {
    body.location_ids = activeLocations;
  }
  return body;
};

/**
 * Snapshot para la pantalla Hoy con rango configurable.
 * Auto-refresh cada 60s.
 */
export const useTodaySnapshot = (
  range: TodayRange = 'today',
  opts?: { startTime?: string | null; endTime?: string | null },
) => {
  // Recalcular el rango al cambiar de día incluso si la pantalla sigue abierta.
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);
  const buId = useBusinessStore((s) => s.activeBusinessUnitId);
  const selectedLocationId = useBusinessStore((s) => s.selectedLocationId);
  const activeBu = useBusinessStore((s) => s.activeBusinessUnit);
  const eff = useEffectiveLocationId();

  const startTime = opts?.startTime ?? null;
  const endTime = opts?.endTime ?? null;
  // Compone 'YYYY-MM-DD HH:mm:ss' si hay franja horaria; si no, fecha pura.
  const withStart = (date: string) => (startTime ? `${date} ${startTime}:00` : date);
  const withEnd = (date: string) => (endTime ? `${date} ${endTime}:59` : date);

  const current = computeRange(range);
  const previous = previousRange(range);

  const activeLocIds = filterActiveLocations(activeBu?.locations ?? []).map((l) => l.id);

  const currentQ = useQuery({
    queryKey: ['today-overview', buId, selectedLocationId, current.start, current.end, startTime, endTime],
    queryFn: async () => {
      if (!buId) throw new Error('No BU');
      const body = buildBody(
        buId,
        withStart(current.start),
        withEnd(current.end),
        selectedLocationId,
        activeLocIds,
      );
      logger.info('[today-current]', body);
      const data = await fetchFinancialOverview(body);
      if (!data?.summary) throw new Error('El servidor no devolvió el resumen del día.');
      logger.info('[today-current]', 'result', {
        ventas: data?.summary?.ventas_total,
        facturas: data?.summary?.ventas_count,
      });
      return data;
    },
    enabled: !!buId,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const prevQ = useQuery({
    queryKey: ['today-prev', buId, selectedLocationId, previous.start, previous.end, startTime, endTime],
    queryFn: async () => {
      if (!buId) throw new Error('No BU');
      const body = buildBody(
        buId,
        withStart(previous.start),
        withEnd(previous.end),
        selectedLocationId,
        activeLocIds,
      );
      const data = await fetchFinancialOverview(body);
      if (!data?.summary) throw new Error('No se recibió el período anterior.');
      return data;
    },
    enabled: !!buId,
    staleTime: 5 * 60_000,
  });

  // Cajas: el endpoint solo acepta una sucursal, así que en consolidado se
  // consulta cada sucursal activa en paralelo y se mezclan los turnos.
  const boxTargets: LocationInfo[] = eff.location
    ? [eff.location]
    : filterActiveLocations(activeBu?.locations ?? []);

  const boxesQs = useQueries({
    queries: boxTargets.map((loc) => ({
      queryKey: ['today-boxes', loc.id, current.start, current.end],
      queryFn: () =>
        fetchBoxesClosed({
          location_id: loc.id,
          start_date: current.start,
          end_date: current.end,
        }),
      staleTime: 30_000,
      refetchInterval: 60_000,
    })),
  });

  const boxes: TodayBox[] = boxTargets.flatMap((loc, i) =>
    (boxesQs[i]?.data ?? []).map((b) => ({
      ...b,
      location_id: loc.id,
      location_name: locName(loc),
    })),
  );
  const boxesEnabled = boxTargets.length > 0;
  // Parcial: si una sucursal falla se muestran las demás junto al aviso.
  const boxesError = boxesQs.find((q) => q.error)?.error ?? null;
  const boxesAvailable = boxesEnabled && boxesQs.some((q) => q.data !== undefined);
  const boxesLoading = boxesEnabled && boxesQs.some((q) => q.isPending);
  const boxesFetching = boxesQs.some((q) => q.isFetching);
  const boxesRefetching = boxesQs.some((q) => q.isRefetching);
  // La más antigua de las respuestas: no sobreestima la frescura del conjunto.
  const boxesStamps = boxesQs.map((q) => q.dataUpdatedAt).filter((t) => t > 0);
  const boxesUpdatedAt = boxesStamps.length ? Math.min(...boxesStamps) : 0;
  const refreshBoxes = () => boxesQs.forEach((q) => q.refetch());

  useEffect(() => {
    return () => logger.debug('[today]', 'cleanup');
  }, []);

  const overview = currentQ.data;
  const s = overview?.summary;
  const prevS = prevQ.data?.summary;

  const summary = s
    ? {
        total_sales: Number(s.ventas_total ?? 0),
        num_facturas: Number(s.ventas_count ?? 0),
        avg_ticket:
          Number(s.ventas_count ?? 0) > 0 ? Number(s.ventas_total ?? 0) / Number(s.ventas_count) : 0,
        total_tips: 0,
        total_profit: Number(s.utilidad_bruta ?? 0),
        total_items: 0,
        items_per_invoice: 0,
        total_cost: Number(s.costo_ventas ?? 0),
        total_discounts: 0,
        // NC del período — ventas_total/utilidad ya vienen NETAS de esto (server)
        credit_notes_total: Number(s.notas_credito_total ?? 0),
        credit_notes_count: Number(s.notas_credito_count ?? 0),
      }
    : undefined;

  const prevSales = Number(prevS?.ventas_total ?? 0);
  const currentSales = Number(s?.ventas_total ?? 0);
  const deltaPct =
    prevSales > 0 ? ((currentSales - prevSales) / prevSales) * 100 : currentSales > 0 ? 100 : 0;

  return {
    summary,
    overview,
    prevSummary: prevS,
    deltaPct,
    prevSales,
    boxes,
    range,
    rangeLabel: current.label,
    today: current.end,
    startDate: current.start,
    endDate: current.end,
    isLoading: currentQ.isPending,
    dataUpdatedAt: currentQ.dataUpdatedAt,
    previousAvailable: prevQ.data !== undefined && !prevQ.isError,
    previousError: prevQ.error,
    boxesAvailable,
    boxesLoading,
    boxesError,
    boxesUpdatedAt,
    boxesEnabled,
    /** true cuando las cajas mezclan varias sucursales (consolidado). */
    boxesConsolidated: boxTargets.length > 1,
    refreshBoxes,
    isFetching: currentQ.isFetching || boxesFetching,
    isRefetching: currentQ.isRefetching || boxesRefetching,
    error: currentQ.error,
    refetch: () => {
      currentQ.refetch();
      prevQ.refetch();
      refreshBoxes();
    },
    locationName: eff.location ? (eff.location.description_long ?? eff.location.description_short) : null,
  };
};
