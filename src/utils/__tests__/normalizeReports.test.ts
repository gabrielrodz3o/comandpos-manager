import { normalizeTips, normalizePlTrends, normalizePlKpis, normalizeCostAnalysis } from '../normalizeReports';
import type { PlKpisResponse } from '@/types/reports';
import type { CostAnalysisResponse } from '@/types/admin';

// Fixtures recortados de producción (api.comandpos.com, demo, 2026-09-08).
describe('normalizeTips', () => {
  const raw = {
    metadata: { location_id: [3], start_date: '2026-06-11', end_date: '2026-09-08', period_days: 90, generated_at: 'x' },
    kpis_generales: {
      total_invoices: 71, invoices_with_tip: 30, total_tips: 5000, total_sales: 100000,
      avg_tip: 166.7, avg_tip_percentage: 8.2, tip_frequency_percentage: 42.25, max_tip: 900,
    },
    distribucion_rangos: [{ tip_range: '0-5%', num_invoices: 10, total_tips: 1200, avg_tip: 120, percentage_of_total: 24 }],
    tips_por_mesero: [{ waiter_id: 1, waiter_name: 'Ana', num_invoices: 20, total_tips: 3000, avg_tip: 150, avg_tip_percentage: 9.1 }],
    tips_por_turno: [{ shift: 'Noche', num_invoices: 40, total_tips: 4000, avg_tip: 100 }],
    tips_por_dia: [{ day_of_week: 'Friday', day_number: 5, num_invoices: 12, total_tips: 900 }],
  };
  const out = normalizeTips(raw);

  it('KPIs: % facturas con propina, promedio y % sobre ventas (los que salían en 0)', () => {
    expect(out.kpis_generales.pct_invoices_with_tip).toBeCloseTo(42.25);
    expect(out.kpis_generales.avg_tip_amount).toBeCloseTo(166.7);
    expect(out.kpis_generales.tips_as_pct_of_sales).toBeCloseTo(5);
    expect(out.kpis_generales.total_tips).toBe(5000);
  });
  it('rangos, meseros, turnos y días al vocabulario de la app', () => {
    expect(out.distribucion_rangos[0]).toEqual({ tip_range: '0-5%', count: 10, total: 1200, pct: 24 });
    expect(out.tips_por_mesero[0]).toMatchObject({ waiter_name: 'Ana', invoices_count: 20, avg_tip_pct: 9.1 });
    expect(out.tips_por_turno[0]).toMatchObject({ shift: 'Noche', invoices_count: 40 });
    expect(out.tips_por_dia[0]).toMatchObject({ day: 'Friday', invoices_count: 12 });
    expect(out.metadata.location_id).toBe(3);
  });
  it('tolera vacío', () => {
    expect(normalizeTips(null).kpis_generales.total_tips).toBe(0);
    expect(normalizeTips({}).distribucion_rangos).toEqual([]);
  });
});

describe('normalizePlTrends', () => {
  it('fecha/ganancia → date/utilidad y período anterior tipado', () => {
    const out = normalizePlTrends({
      tendencia_diaria: [{ fecha: '2026-09-01', dia: 'Mon', facturas: 3, ventas: 1000, costo: 300, comisiones: 0, gastos: 100, ganancia: 600 }],
      periodo_anterior: { num_facturas: 50, ventas: 90000, costo: 30000, comisiones: 100, ganancia: 5000, gastos: 4000 },
    });
    expect(out.tendencia_diaria[0]).toMatchObject({ date: '2026-09-01', utilidad: 600, ventas: 1000, gastos: 100 });
    expect(out.periodo_anterior).toEqual({ num_facturas: 50, ventas: 90000, costo: 30000, comisiones: 100, ganancia: 5000, gastos: 4000 });
    expect(normalizePlTrends(null)).toEqual({ tendencia_diaria: [], periodo_anterior: undefined });
  });
});

describe('normalizePlKpis', () => {
  it('completa márgenes y totales de pérdidas desde la forma anidada del backend', () => {
    const raw = {
      kpis: { ventas_netas: 1000, ganancia_bruta: 600, ganancia_neta: 200, ebitda: 250 },
      estado_resultados: {
        ingresos: {}, ganancia_bruta: 600, gastos_operativos: { total: 400 },
        perdidas: { cortesias: { cantidad: 2, venta_perdida: 50, costo_real: 20, utilidad_perdida: 30 }, mermas: { cantidad: 1, costo_total: 15 }, comisiones_pago: 5 },
        ebitda: 250, ganancia_neta: 200,
      },
      compras: { total: 0 },
    } as unknown as PlKpisResponse;
    const out = normalizePlKpis(raw);
    expect(out.kpis.margen_bruto_pct).toBeCloseTo(60);
    expect(out.kpis.margen_neto_pct).toBeCloseTo(20);
    expect(out.kpis.margen_ebitda_pct).toBeCloseTo(25);
    expect(out.estado_resultados.perdidas.cortesias?.total).toBe(50);
    expect(out.estado_resultados.perdidas.mermas?.total).toBe(15);
  });
});

describe('normalizeCostAnalysis', () => {
  it('completa cost_percentage / margen_* según lo que traiga cada lista', () => {
    const raw = {
      kpis: {},
      costos_por_categoria: [],
      top_items_ventas: [{ item_id: 1, item_name: 'A', ventas_totales: 1000, costo_total: 400 }],
      items_alto_costo: [{ item_id: 2, item_name: 'B', ventas_totales: 500, costo_total: 300, cost_percentage: 60 }],
      items_mas_rentables: [{ item_id: 3, item_name: 'C', ventas_totales: 800, margen_total: 600, margen_percentage: 75 }],
    } as unknown as CostAnalysisResponse;
    const out = normalizeCostAnalysis(raw);
    expect(out.top_items_ventas[0]).toMatchObject({ cost_percentage: 40, margen_total: 600, margen_percentage: 60 });
    expect(out.items_alto_costo[0]).toMatchObject({ cost_percentage: 60, margen_total: 200, margen_percentage: 40 });
    expect(out.items_mas_rentables[0]).toMatchObject({ margen_total: 600, margen_percentage: 75, cost_percentage: 0 });
  });
});
