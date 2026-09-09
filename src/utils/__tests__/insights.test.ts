import { generateInsights } from '../insights';
import type { FinancialOverviewResponse, FinancialSummary } from '@/types/reports';

const summary = (o: Partial<FinancialSummary> = {}): FinancialSummary => ({
  ventas_total: 1_000_000,
  ventas_subtotal: 900_000,
  ventas_count: 500,
  compras_total: 300_000,
  compras_count: 40,
  gastos_total: 200_000,
  gastos_count: 30,
  costo_ventas: 350_000,
  utilidad_bruta: 650_000,
  utilidad_neta: 150_000,
  margen_bruto_pct: 65,
  margen_neto_pct: 15,
  itbis_cobrado: 0,
  itbis_pagado: 0,
  itbis_neto: 0,
  cxc_total: 0,
  cxp_total: 0,
  dso: 10,
  dpo: 10,
  period_days: 30,
  ...o,
});

const overview = (o: Partial<FinancialOverviewResponse> = {}): FinancialOverviewResponse => ({
  summary: summary(),
  monthly_series: [],
  expense_breakdown: [],
  cash_flow: [],
  cash_flow_bucket: 'day',
  top_customers: [],
  top_products_profit: [],
  ...o,
});

const ids = (list: ReturnType<typeof generateInsights>) => list.map((i) => i.id);

describe('generateInsights', () => {
  it('sin datos → vacío; negocio sano → "todo en orden"', () => {
    expect(generateInsights(null)).toEqual([]);
    expect(ids(generateInsights(overview()))).toEqual(['all-good']);
  });

  it('pérdida neta en período → crítico y primero', () => {
    const out = generateInsights(overview({ summary: summary({ utilidad_neta: -50_000, margen_neto_pct: -5 }) }));
    expect(out[0].id).toBe('negative-margin');
    expect(out[0].severity).toBe('critical');
  });

  it('en vista de 1 día NO alarma por utilidad neta negativa si el margen bruto es sano', () => {
    const data = overview({ summary: summary({ utilidad_neta: -90_000, utilidad_bruta: 60_000, margen_bruto_pct: 65 }) });
    expect(ids(generateInsights(data, { isSingleDay: true }))).not.toContain('negative-margin');
    // ...pero sí si se vendió por debajo del costo
    const bad = overview({ summary: summary({ utilidad_bruta: -1000 }) });
    expect(generateInsights(bad, { isSingleDay: true })[0].id).toBe('negative-margin');
  });

  it('gastos > 40% de ventas → advertencia', () => {
    const out = generateInsights(overview({ summary: summary({ gastos_total: 450_000 }) }));
    expect(ids(out)).toContain('high-expenses');
  });

  it('margen neto > 25% → positivo', () => {
    expect(ids(generateInsights(overview({ summary: summary({ margen_neto_pct: 30 }) })))).toContain('high-margin');
  });

  it('compara contra el período anterior', () => {
    const prev = { start_date: '', end_date: '', ventas_total: 800_000, compras_total: 0, gastos_total: 0, utilidad_bruta: 0, utilidad_neta: 0 };
    expect(ids(generateInsights(overview({ previous: prev })))).toContain('sales-vs-prev-up');
    const prevHigh = { ...prev, ventas_total: 1_500_000 };
    expect(ids(generateInsights(overview({ previous: prevHigh })))).toContain('sales-vs-prev-down');
  });

  it('ordena críticos primero y nunca devuelve más de 6', () => {
    const out = generateInsights(
      overview({
        summary: summary({ utilidad_neta: -1, margen_neto_pct: -1, gastos_total: 500_000, cxc_total: 1, dso: 90 }),
        previous: { start_date: '', end_date: '', ventas_total: 2_000_000, compras_total: 0, gastos_total: 0, utilidad_bruta: 0, utilidad_neta: 0 },
        top_customers: [{ total: 300_000 }, { total: 200_000 }, { total: 100_000 }] as never,
        expense_breakdown: [{ category: 'Nómina', total: 400_000, count: 1 }],
      }),
    );
    expect(out.length).toBeLessThanOrEqual(6);
    expect(out[0].severity).toBe('critical');
    const weight = { critical: 0, warning: 1, positive: 2, info: 3 } as const;
    for (let i = 1; i < out.length; i++) {
      expect(weight[out[i].severity]).toBeGreaterThanOrEqual(weight[out[i - 1].severity]);
    }
  });
});
