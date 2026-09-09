import { api } from '@services/apiClient';
import type {
  LossPreventionResponse,
  BranchBenchmarkResponse,
  BenchmarkMode,
  CashOverShortResponse,
  MenuEngineeringResponse,
  DeadStockResponse,
  InventoryTurnoverResponse,
  AiInsightsResponse,
} from '@/types/advanced';

interface BuRange {
  business_unit_id: number;
  start: string; // YYYY-MM-DD
  end: string;
}

// Los dos endpoints de /api/reports/* filtran por EMPRESA (las tablas de log
// guardan location_id y el backend resuelve el alcance); usan camelCase.
export const fetchLossPrevention = async (p: BuRange): Promise<LossPreventionResponse> => {
  const { data } = await api.post<LossPreventionResponse>('/api/reports/loss-prevention', {
    businessUnitId: p.business_unit_id,
    dateFrom: p.start,
    dateTo: p.end,
  });
  return data;
};

export const fetchBranchBenchmark = async (
  p: BuRange & { comparisonMode?: BenchmarkMode; minInvoices?: number },
): Promise<BranchBenchmarkResponse> => {
  const { data } = await api.post<BranchBenchmarkResponse>('/api/reports/branch-benchmark', {
    businessUnitId: p.business_unit_id,
    dateFrom: p.start,
    dateTo: p.end,
    comparisonMode: p.comparisonMode ?? 'previous',
    minInvoices: p.minInvoices ?? 100,
  });
  return data;
};

// Zod en el backend: fechas YYYY-MM-DD estrictas (sin hora).
export const fetchCashOverShort = async (p: { start: string; end: string; location_ids: number[] }): Promise<CashOverShortResponse> => {
  const { data } = await api.post<CashOverShortResponse>('/api/restaurant/reports/cash-over-short', {
    date_from: p.start,
    date_to: p.end,
    location_ids: p.location_ids,
  });
  return data;
};

export const fetchMenuEngineering = async (p: BuRange & { location_ids: number[] }): Promise<MenuEngineeringResponse> => {
  const { data } = await api.post<MenuEngineeringResponse>('/api/restaurant/reports/menu-engineering', {
    dateFrom: p.start,
    dateTo: p.end,
    business_unit_id: p.business_unit_id,
    location_ids: p.location_ids,
  });
  return data;
};

export const fetchDeadStock = async (p: { location_ids: number[] }): Promise<DeadStockResponse> => {
  const { data } = await api.post<DeadStockResponse>('/api/restaurant/reports/dead-stock', {
    location_ids: p.location_ids,
    catalogue_id: 1,
  });
  return data;
};

export const fetchInventoryTurnover = async (p: { start: string; end: string; location_ids: number[] }): Promise<InventoryTurnoverResponse> => {
  const { data } = await api.post<InventoryTurnoverResponse>('/api/restaurant/reports/inventory-turnover', {
    date_from: p.start,
    date_to: p.end,
    location_ids: p.location_ids,
  });
  return data;
};

// ── IA ──────────────────────────────────────────────────────────────────
// El motor de IA de la empresa (Comandi o BYO-key) puede tardar más que el
// timeout global de 20 s; se amplía por request. Sin toast: la card lo maneja.
const AI_TIMEOUT = 90_000;

export const fetchAiInsights = async (p: {
  business_unit_id: number;
  domain: string;
  report: unknown;
  period?: { from?: string; to?: string } | null;
}): Promise<AiInsightsResponse> => {
  const { data } = await api.post<AiInsightsResponse>(
    '/api/restaurant/reports/ai-insights',
    { business_unit_id: p.business_unit_id, domain: p.domain, report: p.report, period: p.period ?? null },
    { timeout: AI_TIMEOUT, skipErrorToast: true },
  );
  return data;
};

export const fetchCostAnalysisInsights = async (p: { business_unit_id: number; report: unknown }): Promise<AiInsightsResponse> => {
  const { data } = await api.post<AiInsightsResponse>(
    '/api/restaurant/reports/cost-analysis-insights',
    { business_unit_id: p.business_unit_id, report: p.report },
    { timeout: AI_TIMEOUT, skipErrorToast: true },
  );
  return data;
};
