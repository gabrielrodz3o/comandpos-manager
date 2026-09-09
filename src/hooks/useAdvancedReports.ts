import { useQuery } from '@tanstack/react-query';
import { useReportScope } from './useReportScope';
import {
  fetchLossPrevention,
  fetchBranchBenchmark,
  fetchCashOverShort,
  fetchMenuEngineering,
  fetchDeadStock,
  fetchInventoryTurnover,
  fetchAiInsights,
  fetchCostAnalysisInsights,
} from '@services/reports/advanced';
import type { BenchmarkMode } from '@/types/advanced';

export const useLossPrevention = () => {
  const { buId, startDate, endDate } = useReportScope();
  return useQuery({
    queryKey: ['loss-prevention', buId, startDate, endDate],
    queryFn: () => fetchLossPrevention({ business_unit_id: buId!, start: startDate, end: endDate }),
    enabled: !!buId,
    staleTime: 60_000,
  });
};

export const useBranchBenchmark = (mode: BenchmarkMode) => {
  const { buId, startDate, endDate } = useReportScope();
  return useQuery({
    queryKey: ['branch-benchmark', buId, startDate, endDate, mode],
    queryFn: () => fetchBranchBenchmark({ business_unit_id: buId!, start: startDate, end: endDate, comparisonMode: mode }),
    enabled: !!buId,
    staleTime: 60_000,
  });
};

export const useCashOverShort = () => {
  const scope = useReportScope();
  return {
    ...useQuery({
      queryKey: ['cash-over-short', scope.locationIds, scope.startDate, scope.endDate],
      queryFn: () => fetchCashOverShort({ start: scope.startDate, end: scope.endDate, location_ids: scope.locationIds }),
      enabled: scope.locationIds.length > 0,
      staleTime: 60_000,
    }),
    scope,
  };
};

export const useMenuEngineering = () => {
  const scope = useReportScope();
  return {
    ...useQuery({
      queryKey: ['menu-engineering', scope.buId, scope.locationIds, scope.startDate, scope.endDate],
      queryFn: () => fetchMenuEngineering({ business_unit_id: scope.buId!, start: scope.startDate, end: scope.endDate, location_ids: scope.locationIds }),
      enabled: !!scope.buId && scope.locationIds.length > 0,
      staleTime: 60_000,
    }),
    scope,
  };
};

export const useDeadStock = () => {
  const scope = useReportScope();
  return {
    ...useQuery({
      queryKey: ['dead-stock', scope.locationIds],
      queryFn: () => fetchDeadStock({ location_ids: scope.locationIds }),
      enabled: scope.locationIds.length > 0,
      staleTime: 5 * 60_000, // snapshot de inventario: no cambia por fecha
    }),
    scope,
  };
};

export const useInventoryTurnover = () => {
  const scope = useReportScope();
  return {
    ...useQuery({
      queryKey: ['inventory-turnover', scope.locationIds, scope.startDate, scope.endDate],
      queryFn: () => fetchInventoryTurnover({ start: scope.startDate, end: scope.endDate, location_ids: scope.locationIds }),
      enabled: scope.locationIds.length > 0,
      staleTime: 5 * 60_000,
    }),
    scope,
  };
};

/**
 * Insights de IA sobre un reporte ya cargado. NO se dispara solo (cuesta tokens
 * y tarda): la card llama `run()`. Cache de 15 min por dominio + alcance.
 */
export const useAiInsights = (args: {
  domain: string;
  report: unknown;
  period?: { from?: string; to?: string } | null;
  endpoint?: 'generic' | 'cost';
}) => {
  const { buId, locationIds, startDate, endDate } = useReportScope();
  const from = args.period?.from ?? startDate;
  const to = args.period?.to ?? endDate;
  const query = useQuery({
    queryKey: ['ai-insights', args.endpoint ?? 'generic', buId, args.domain, locationIds, from, to],
    queryFn: () =>
      args.endpoint === 'cost'
        ? fetchCostAnalysisInsights({ business_unit_id: buId!, report: args.report })
        : fetchAiInsights({ business_unit_id: buId!, domain: args.domain, report: args.report, period: { from, to } }),
    enabled: false,
    retry: 0,
    staleTime: 15 * 60_000,
    gcTime: 60 * 60_000,
  });
  return { ...query, run: () => query.refetch(), canRun: !!buId && !!args.report };
};
