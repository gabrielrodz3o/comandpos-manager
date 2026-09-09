/**
 * Normalizadores de contrato para reportes cuya respuesta real (alias SQL del
 * backend) no coincide con el vocabulario de las pantallas. Auditoría contra
 * producción del 2026-09-08 — ver __tests__/normalizeReports.test.ts para los
 * fixtures reales. Misma filosofía que normalizeSales.ts: traducir UNA vez.
 */
import type {
  TipsAnalysisResponse,
  TipsKpis,
  TipsByRange,
  TipsByWaiter,
  TipsByShift,
  TipsByDay,
  PlKpisResponse,
  PlTrendsResponse,
  PlTrendDay,
} from '@/types/reports';
import type { CostAnalysisResponse, CostItem } from '@/types/admin';

type Raw = Record<string, unknown>;
const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const has = (o: Raw, k: string) => o[k] !== undefined && o[k] !== null;
const pct = (part: number, total: number) => (total > 0 ? (part / total) * 100 : 0);
const list = (v: unknown): Raw[] => (Array.isArray(v) ? (v as Raw[]) : []);

// ── Propinas ───────────────────────────────────────────────────────────
// Backend: tip_frequency_percentage / avg_tip / num_invoices / percentage_of_total.
// App:     pct_invoices_with_tip / avg_tip_amount / invoices_count / pct.
export const normalizeTips = (raw: Raw | null | undefined): TipsAnalysisResponse => {
  const k = (raw?.kpis_generales as Raw) ?? {};
  const m = (raw?.metadata as Raw) ?? {};
  const totalTips = num(k.total_tips);
  const totalSales = num(k.total_sales);
  const kpis: TipsKpis = {
    total_tips: totalTips,
    total_invoices: num(k.total_invoices),
    invoices_with_tip: num(k.invoices_with_tip),
    pct_invoices_with_tip: has(k, 'pct_invoices_with_tip') ? num(k.pct_invoices_with_tip) : num(k.tip_frequency_percentage),
    avg_tip_amount: has(k, 'avg_tip_amount') ? num(k.avg_tip_amount) : num(k.avg_tip),
    avg_tip_percentage: num(k.avg_tip_percentage),
    max_tip: num(k.max_tip),
    total_sales: totalSales,
    tips_as_pct_of_sales: has(k, 'tips_as_pct_of_sales') ? num(k.tips_as_pct_of_sales) : pct(totalTips, totalSales),
  };
  const ranges: TipsByRange[] = list(raw?.distribucion_rangos).map((r) => ({
    tip_range: String(r.tip_range ?? r.range ?? ''),
    count: num(r.count ?? r.num_invoices),
    total: num(r.total ?? r.total_tips),
    pct: num(r.pct ?? r.percentage_of_total),
  }));
  const waiters: TipsByWaiter[] = list(raw?.tips_por_mesero).map((w) => ({
    waiter_id: num(w.waiter_id),
    waiter_name: String(w.waiter_name ?? 'Sin nombre'),
    total_tips: num(w.total_tips),
    invoices_count: num(w.invoices_count ?? w.num_invoices),
    avg_tip: num(w.avg_tip),
    avg_tip_pct: num(w.avg_tip_pct ?? w.avg_tip_percentage),
  }));
  const shifts: TipsByShift[] = list(raw?.tips_por_turno).map((s) => ({
    shift: String(s.shift ?? ''),
    total_tips: num(s.total_tips),
    invoices_count: num(s.invoices_count ?? s.num_invoices),
    avg_tip: num(s.avg_tip),
  }));
  const days: TipsByDay[] = list(raw?.tips_por_dia).map((d) => ({
    day: String(d.day ?? d.day_of_week ?? ''),
    day_of_week: d.day_of_week != null ? String(d.day_of_week) : undefined,
    total_tips: num(d.total_tips),
    invoices_count: num(d.invoices_count ?? d.num_invoices),
  }));
  const loc = m.location_id;
  return {
    metadata: {
      location_id: Array.isArray(loc) ? (loc[0] as number) ?? null : ((loc as number | null) ?? null),
      start_date: String(m.start_date ?? ''),
      end_date: String(m.end_date ?? ''),
      period_days: num(m.period_days),
      generated_at: String(m.generated_at ?? ''),
    },
    kpis_generales: kpis,
    distribucion_rangos: ranges,
    tips_por_mesero: waiters,
    tips_por_turno: shifts,
    tips_por_dia: days,
  };
};

// ── P&L tendencia ──────────────────────────────────────────────────────
// Backend: fecha / ganancia. App: date / utilidad.
export const normalizePlTrends = (raw: Raw | null | undefined): PlTrendsResponse => {
  const days: PlTrendDay[] = list(raw?.tendencia_diaria).map((d) => ({
    date: String(d.date ?? d.fecha ?? ''),
    dia: d.dia != null ? String(d.dia) : undefined,
    facturas: num(d.facturas),
    ventas: num(d.ventas),
    costo: num(d.costo),
    gastos: num(d.gastos),
    comisiones: num(d.comisiones),
    utilidad: has(d, 'utilidad') ? num(d.utilidad) : num(d.ganancia),
  }));
  const p = (raw?.periodo_anterior as Raw) ?? null;
  return {
    tendencia_diaria: days,
    periodo_anterior: p
      ? {
          num_facturas: num(p.num_facturas),
          ventas: num(p.ventas),
          costo: num(p.costo),
          comisiones: num(p.comisiones),
          ganancia: num(p.ganancia),
          gastos: num(p.gastos),
        }
      : undefined,
  };
};

// ── P&L KPIs ───────────────────────────────────────────────────────────
// Casi todo coincide; se completan `perdidas.cortesias.total` / `mermas.total`
// (el backend manda venta_perdida / costo_total) y el margen neto si falta.
export const normalizePlKpis = (raw: PlKpisResponse): PlKpisResponse => {
  const k = raw.kpis;
  const er = raw.estado_resultados as unknown as Raw;
  const perdidas = ((er?.perdidas as Raw) ?? {}) as Raw;
  const cort = (perdidas.cortesias as Raw) ?? {};
  const mer = (perdidas.mermas as Raw) ?? {};
  return {
    ...raw,
    kpis: {
      ...k,
      margen_bruto_pct: k.margen_bruto_pct ?? pct(num(k.ganancia_bruta), num(k.ventas_netas)),
      margen_neto_pct: k.margen_neto_pct ?? pct(num(k.ganancia_neta), num(k.ventas_netas)),
      margen_ebitda_pct: k.margen_ebitda_pct ?? pct(num(k.ebitda), num(k.ventas_netas)),
    },
    estado_resultados: {
      ...raw.estado_resultados,
      perdidas: {
        ...raw.estado_resultados.perdidas,
        cortesias: { ...cort, total: has(cort, 'total') ? num(cort.total) : num(cort.venta_perdida) },
        mermas: { ...mer, total: has(mer, 'total') ? num(mer.total) : num(mer.costo_total) },
      },
    },
  };
};

// ── Análisis de costos ─────────────────────────────────────────────────
// Cada lista trae un subconjunto distinto de porcentajes; se completan a partir
// de ventas_totales / costo_total para que la pantalla no muestre 0%.
type RawCostItem = CostItem & { costo_total?: number; qty_total?: number };
const completeItem = (it: RawCostItem): CostItem => {
  const r = it as unknown as Raw;
  const ventas = num(it.ventas_totales);
  const costo = num(it.costo_total);
  const margenTotal = has(r, 'margen_total') ? num(it.margen_total) : ventas - costo;
  return {
    ...it,
    ventas_totales: ventas,
    cost_percentage: has(r, 'cost_percentage') ? num(it.cost_percentage) : pct(costo, ventas),
    theoretical_cost_percentage: has(r, 'theoretical_cost_percentage') ? num(it.theoretical_cost_percentage) : undefined,
    margen_total: margenTotal,
    margen_percentage: has(r, 'margen_percentage') ? num(it.margen_percentage) : pct(margenTotal, ventas),
  };
};
export const normalizeCostAnalysis = (raw: CostAnalysisResponse): CostAnalysisResponse => ({
  ...raw,
  top_items_ventas: (raw.top_items_ventas ?? []).map(completeItem),
  items_alto_costo: (raw.items_alto_costo ?? []).map(completeItem),
  items_mas_rentables: (raw.items_mas_rentables ?? []).map(completeItem),
});
