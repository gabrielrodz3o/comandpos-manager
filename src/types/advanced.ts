/**
 * Contratos de los reportes incorporados en sep-2026 (auditados contra
 * producción con fixtures reales). Los campos siguen el vocabulario del backend
 * porque aquí SÍ es estable (JSON construido en TS, no alias SQL sueltos).
 */

// ── Anomalías de POS (/api/reports/loss-prevention) ────────────────────
export type RiskLevel = 'alto' | 'medio' | 'bajo';

export interface LossPreventionUser {
  use_id: number;
  user_name: string;
  username: string;
  location_name: string | null;
  events: number;
  courtesies: number;
  deletions: number;
  price_changes: number;
  cancellations: number;
  amount: number;
  /** Tipos distintos de evento en los que participa (1–4). */
  kinds: number;
  z_events: number | string;
  z_amount: number | string;
  /** 0–3: desviación combinada frente al equipo. */
  score: number;
  risk: RiskLevel;
}

export interface LossPreventionResponse {
  success: boolean;
  message?: string;
  data: {
    range: { dateFrom: string; dateTo: string };
    users: LossPreventionUser[];
    totals: {
      events: number;
      amount: number;
      courtesies: number;
      deletions: number;
      price_changes: number;
      cancellations: number;
      users: number;
      high_risk: number;
    };
  };
}

// ── Comparativo de sucursales (/api/reports/branch-benchmark) ───────────
export type BenchmarkMode = 'previous' | 'yoy';

export interface BenchmarkBranch {
  location_id: number;
  location_name: string;
  invoices: number;
  /** Venta neta (sin ITBIS). */
  sales: number;
  /** Lo que paga el cliente; base del ticket promedio. */
  gross_sales: number;
  cost: number;
  avg_ticket: number;
  cost_pct: number;
  identified: number;
  identified_pct: number;
  prev_invoices: number;
  prev_sales: number;
  first_sale: string | null;
  comparable: boolean;
  /** Same-store sales growth vs. período base; null si no es comparable. */
  sssg_pct: number | null;
}

export interface BranchBenchmarkResponse {
  success: boolean;
  data: {
    range: { dateFrom: string; dateTo: string; days: number };
    comparison: { mode: BenchmarkMode; label: string; from: string; to: string };
    series: { granularity: string; points: Array<Record<string, unknown>> };
    minInvoices: number;
    branches: BenchmarkBranch[];
    totals: {
      sales: number;
      gross_sales: number;
      cost: number;
      invoices: number;
      identified: number;
      branches: number;
      comparable: number;
      avg_ticket: number;
      cost_pct: number;
      identified_pct: number;
      sssg_pct: number | null;
    };
  };
}

// ── Cash Over/Short (/api/restaurant/reports/cash-over-short) ───────────
export interface CashOverShortKpis {
  total_counts: number;
  total_expected_dop: number | null;
  total_counted_dop: number | null;
  total_difference_dop: number | null;
  avg_absolute_difference: number | null;
  count_over: number;
  count_short: number;
  count_exact: number;
  total_over: number | null;
  total_short: number | null;
  total_short_serious: number | null;
  count_perfect: number;
  count_acceptable: number;
  count_moderate: number;
  count_high: number;
  count_critical: number;
  accuracy_rate: number | null;
  variance_pct_of_expected: number | null;
  pending_count: number;
}

export interface CashOverShortUser {
  user_id?: number;
  user_name: string;
  num_counts?: number;
  count_over?: number;
  count_short?: number;
  count_exact?: number;
  count_serious?: number;
  total_difference_dop?: number;
  total_absolute_dop?: number;
  avg_absolute_difference?: number;
  accuracy_rate?: number;
  bias?: 'SHORT' | 'OVER' | 'BALANCED' | string;
  [key: string]: unknown;
}

export interface CashOverShortCase {
  entry_id?: number;
  fecha?: string;
  created_at?: string;
  box_name?: string;
  user_name?: string;
  location_name?: string;
  currency_code?: string;
  expected_balance?: number;
  amount_closed?: number;
  difference?: number;
  difference_dop?: number;
  variance_type?: string;
  variance_percentage?: number;
  severity_level?: string;
  discrepancy_cause_name?: string | null;
  count_attempts?: number;
  [key: string]: unknown;
}

export interface CashOverShortResponse {
  metadata: { date_from: string; date_to: string; prev_from: string; prev_to: string; location_ids: number[] };
  kpis: CashOverShortKpis;
  kpis_prev?: Partial<CashOverShortKpis> & { count_serious?: number; total_absolute_dop?: number };
  cash_counts_list: CashOverShortCase[];
  pending_shifts: Array<Record<string, unknown>>;
  analisis_por_usuario: CashOverShortUser[];
  analisis_por_box: Array<{ box_name?: string; num_counts?: number; count_over?: number; count_short?: number; count_exact?: number; count_serious?: number; [k: string]: unknown }>;
  analisis_por_sucursal: Array<Record<string, unknown>>;
  tendencia_diaria: Array<{ fecha?: string; count_over?: number; count_short?: number; count_exact?: number; count_serious?: number; [k: string]: unknown }>;
  severity_distribution: Array<Record<string, unknown>>;
  casos_criticos: CashOverShortCase[];
  usuarios_problema: CashOverShortUser[];
  [key: string]: unknown;
}

// ── Menu Engineering (/api/restaurant/reports/menu-engineering) ─────────
export type MenuQuadrant = 'star' | 'plowhorse' | 'puzzle' | 'dog';

export interface MenuEngineeringItem {
  item_id: number;
  name: string;
  quantity: number;
  revenue: number;
  cost: number;
  profit: number;
  unit_price: number;
  unit_cost: number;
  /** Margen de contribución unitario. */
  unit_cm: number;
  margin_pct: number;
  menu_mix_pct: number;
  high_popularity: boolean;
  high_profitability: boolean;
  category: MenuQuadrant;
}

export interface MenuEngineeringResponse {
  success: boolean;
  data: {
    items: MenuEngineeringItem[];
    summary: {
      item_count: number;
      total_units: number;
      total_revenue: number;
      total_cost: number;
      total_profit: number;
      avg_cm: number;
      avg_margin_pct: number;
      pop_threshold_pct: number;
      counts: Record<MenuQuadrant, number>;
    };
  };
}

// ── Dead stock (/api/restaurant/reports/dead-stock) ─────────────────────
export interface DeadStockItem {
  item_id?: number;
  item_name: string;
  category_name?: string;
  warehouse_name?: string;
  current_balance?: number;
  balance_display?: string;
  unit_name?: string;
  inventory_value?: number;
  cost_price?: number;
  last_sale_date?: string | null;
  last_movement_date?: string | null;
  days_since_last_sale?: number;
  turnover_rate_?: number;
  stock_status?: string;
  recommended_action?: string;
  suggested_discount_pct?: number;
  max_discount_without_loss?: number;
  potential_revenue?: number;
  discounted_price?: number;
  [key: string]: unknown;
}

export interface DeadStockResponse {
  metadata: { location_ids: number[]; catalogue_id: number; report_date: string };
  kpis: {
    total_items: number;
    total_inventory_value: number | null;
    avg_days_no_movement: number | null;
    avg_turnover_rate: number | null;
    obsolete_items: number;
    critical_items: number;
    slow_items: number;
    alert_items: number;
    obsolete_value: number | null;
    critical_value: number | null;
    slow_value: number | null;
    alert_value: number | null;
    opportunity_cost: number | null;
  };
  dead_stock_list: DeadStockItem[];
  analisis_por_categoria: Array<{ category_name: string; num_items?: number; total_value?: number; critical_count?: number; critical_value?: number; avg_days_no_movement?: number; [k: string]: unknown }>;
  top_critical_items: DeadStockItem[];
  aging_analysis: Array<{ aging_bucket: string; num_items?: number; total_quantity?: number; total_value?: number; percentage_of_total?: number }>;
  promociones_sugeridas: DeadStockItem[];
}

// ── Rotación de inventario (/api/restaurant/reports/inventory-turnover) ─
export interface TurnoverItem {
  item_id?: number;
  item_name: string;
  category_name?: string;
  warehouse_name?: string;
  quantity_sold?: number;
  average_inventory?: number;
  final_inventory?: number;
  turnover_ratio?: number;
  days_of_inventory?: number;
  cogs?: number;
  velocity_category?: string;
  stock_status?: string;
  [key: string]: unknown;
}

export interface InventoryTurnoverResponse {
  metadata: { location_ids: number[]; start_date: string; end_date: string; period_days: number };
  kpis: {
    total_items: number;
    avg_turnover_ratio: number | null;
    avg_days_of_inventory: number | null;
    total_cogs: number | null;
    total_avg_inventory_value: number | null;
    global_turnover_ratio: number;
    very_fast_items: number;
    fast_items: number;
    normal_items: number;
    slow_items: number;
    very_slow_items: number;
    stockout_items: number;
    overstock_items: number;
    lowstock_items: number;
    optimal_items: number;
  };
  turnover_list: TurnoverItem[];
  analisis_por_categoria: Array<{ category_name: string; num_items?: number; category_turnover_ratio?: number; avg_days_of_inventory?: number; slow_items?: number; [k: string]: unknown }>;
  top_rotadores: TurnoverItem[];
  bottom_rotadores: TurnoverItem[];
  [key: string]: unknown;
}

// ── Insights de IA (/api/restaurant/reports/ai-insights, cost-analysis-insights) ─
export type Semaforo = 'verde' | 'amarillo' | 'rojo';
export type Prioridad = 'alta' | 'media' | 'baja';

export interface AiInsightsPayload {
  resumen_ejecutivo: string;
  semaforo: Semaforo;
  /** 0–100 (rojo <40, amarillo 40–69, verde ≥70). */
  score: number;
  hallazgos: Array<{ titulo: string; detalle: string; severidad: Prioridad; impacto_dop: number }>;
  recomendaciones: Array<{ accion: string; impacto: string; prioridad: Prioridad; ahorro_dop: number }>;
  oportunidad_total_dop: number;
}

export interface AiInsightsResponse {
  success: boolean;
  enabled: boolean;
  /** Presente cuando enabled=false: la empresa no tiene IA configurada. */
  message?: string;
  provider?: string;
  model?: string;
  insights?: AiInsightsPayload;
}

// ── P&L completo ───────────────────────────────────────────────────────
export interface PlChannelRow {
  canal: string;
  facturas: number;
  ventas_brutas: number;
  subtotal: number;
  costo: number;
  ticket_promedio: number;
  comision_estimada: number;
  margen_neto: number;
}
export interface PlChannelsResponse {
  por_canal: PlChannelRow[];
  total_general: { total_ventas: number; total_facturas: number };
  rates_aplicadas?: Record<string, number>;
}

export interface PlOperationsResponse {
  heatmap: Array<{ dow: number; hora: number; num_facturas: number; total_ventas: number }>;
  resumen: {
    total_facturas: number;
    total_ventas: number;
    ticket_promedio: number;
    ticket_min: number;
    ticket_max: number;
    mesas_usadas: number;
    facturas_delivery: number;
    facturas_pickup: number;
    facturas_dine_in: number;
  };
  items_promedio: number;
  top_mesas: Array<{ table_id: number; mesa: string; chairs: number; turnos: number; total_ventas: number; ticket_promedio: number }>;
  capacidad: { total_sillas: number; total_mesas: number };
  dias_operados: number;
}

export interface PlPositionResponse {
  posicion_financiera: {
    activos: Record<string, unknown>;
    pasivos: Record<string, unknown>;
    capital_de_trabajo: number;
    ratio_liquidez: number;
    ratio_rapido: number;
  };
  cash_flow: {
    fco_ebitda: number;
    fco_delta_cxc: number;
    fco_delta_cxp: number;
    fco_delta_inv: number;
    fco_total: number;
    ffi_compras: number;
    cash_actual: number;
  };
}

export interface PlDetailsResponse {
  costo_ventas_por_categoria: Array<{ category_id: number; category_name: string; num_facturas: number; total_ventas: number; total_costo: number; ganancia: number; cost_pct: number }>;
  gastos_detalle: Array<Record<string, unknown>>;
  ingenieria_menu: Array<{ item_name: string; category_name: string; cantidad: number; ventas: number; costo: number; margen_pct: number; ganancia_total: number }>;
  theoretical_cogs?: { totales: { total_theoretical: number; total_actual: number; variance_cogs: number }; por_categoria: Array<{ category_name: string; theoretical_cost: number; actual_cost: number }> };
  labor_por_posicion: Array<{ posicion: string; pagos: number; total: number }>;
  labor_summary?: { total_empleados: number; bruto_promedio_periodo: number; num_corridas: number };
  labor_split?: Array<{ clasificacion: string; total: number; empleados: number }>;
  [key: string]: unknown;
}

// ── Ventas por canal (/api/restaurant/reports/analytics/channels) ───────
export interface SalesChannel {
  canal_key: string;
  canal: string;
  num_facturas: number;
  num_nc: number;
  venta_neta: number;
  total_facturado: number;
  costo: number;
  comisiones: number;
  propinas: number;
  ticket_promedio: number;
  porcentaje: number;
  utilidad_estimada: number;
  margen_estimado_pct: number;
}
