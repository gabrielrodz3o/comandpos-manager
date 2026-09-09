// ────────────────────────────────────────────────────────────────────
// Dashboard / Financial Overview
// ────────────────────────────────────────────────────────────────────
export interface FinancialSummary {
  ventas_total: number;
  ventas_subtotal: number;
  ventas_count: number;
  /** NC del período — ventas_total/subtotal/itbis YA vienen netos (server). */
  notas_credito_total?: number;
  notas_credito_count?: number;
  compras_total: number;
  compras_count: number;
  gastos_total: number;
  gastos_count: number;
  costo_ventas: number;
  utilidad_bruta: number;
  utilidad_neta: number;
  margen_bruto_pct: number;
  margen_neto_pct: number;
  itbis_cobrado: number;
  itbis_pagado: number;
  itbis_neto: number;
  cxc_total: number;
  cxp_total: number;
  dso: number;
  dpo: number;
  period_days: number;
}

export interface MonthlySeriesPoint {
  month: string;
  ventas: number;
  compras: number;
  gastos: number;
  utilidad?: number;
}

export interface ExpenseBreakdownItem {
  category: string;
  total: number;
  count: number;
  pct?: number;
}

export interface CashFlowPoint {
  /** Fecha del bucket */
  day?: string;
  /** Compatibilidad — algunos endpoints usan 'bucket' */
  bucket?: string;
  /** Etiqueta legible */
  label?: string;
  /** Entradas (cobros) */
  entradas?: number;
  /** Salidas (pagos) */
  salidas?: number;
  /** Neto del día */
  neto?: number;
  /** Compatibilidad antigua */
  in?: number;
  out?: number;
  net?: number;
}

export interface TopProduct {
  id?: number;
  /** Nombre del item — el backend devuelve 'name' */
  name?: string;
  /** Compatibilidad */
  item_name?: string;
  category_name?: string;
  /** Cantidad vendida */
  qty?: number;
  /** Compatibilidad */
  total_quantity?: number;
  /** Ingresos generados */
  revenue?: number;
  total_revenue?: number;
  cost?: number;
  /** Utilidad neta del producto */
  profit?: number;
  margin_pct?: number;
  orders_count?: number;
}

export interface TopCustomer {
  id?: number;
  /** Nombre del cliente — el backend devuelve 'name' */
  name?: string;
  /** Compatibilidad */
  customer_name?: string;
  /** Cantidad facturada */
  total?: number;
  total_sales?: number;
  /** Número de facturas */
  invoice_count?: number;
  invoices_count?: number;
  /** % del total */
  pct?: number;
  cumulative_pct?: number;
}

export interface FinancialOverviewResponse {
  summary: FinancialSummary;
  monthly_series: MonthlySeriesPoint[];
  expense_breakdown: ExpenseBreakdownItem[];
  aging_receivable?: Record<string, number>;
  aging_payable?: Record<string, number>;
  cash_flow: CashFlowPoint[];
  cash_flow_bucket: 'day' | 'week' | 'month';
  period_span_days?: number;
  heatmap?: Array<{
    day_of_week: number;
    hour_of_day: number;
    total: number;
    invoice_count?: number;
    /** Compatibilidad — campos antiguos */
    hour?: number;
    day?: number;
    value?: number;
  }>;
  top_customers: TopCustomer[];
  top_suppliers?: unknown[];
  top_products_profit: TopProduct[];
  /** Resumen del período anterior (mismo largo) para calcular deltas. */
  previous?: {
    start_date: string;
    end_date: string;
    ventas_total: number;
    compras_total: number;
    gastos_total: number;
    utilidad_bruta: number;
    utilidad_neta: number;
  } | null;
  errors?: Record<string, string>;
}

// ────────────────────────────────────────────────────────────────────
// Sales Summary
// ────────────────────────────────────────────────────────────────────
export interface SalesSummaryCurrentPeriod {
  num_facturas: number;
  total_sales: number;
  total_cost: number;
  total_profit: number;
  total_commissions: number;
  total_box_salidas: number;
  total_real_profit: number;
  total_tips: number;
  total_taxes: number;
  total_discounts: number;
  total_shipping: number;
  total_invoiced: number;
  /** NC del período — total_sales/profit YA vienen netos de esto (server). */
  credit_notes_count?: number;
  credit_notes_total?: number;
  total_items: number;
  items_per_invoice: number;
  total_gastos: number;
  total_gastos_caja: number;
  total_gastos_factura: number;
  total_nomina: number;
  prime_cost_pct: number;
  avg_ticket: number;
  avg_tip: number;
  max_ticket: number;
  min_ticket: number;
  num_sellers: number;
  num_users: number;
  days_with_sales: number;
  avg_daily_sales: number;
  num_compras: number;
  total_compras: number;
  avg_compra: number;
  compras_vs_ventas_pct: number;
}

export interface SalesSummaryResponse {
  metadata: {
    business_unit_id: number | null;
    location_id: number | null;
    start_date: string;
    end_date: string;
    period_days: number;
    generated_at: string;
  };
  current_period: SalesSummaryCurrentPeriod;
}

export interface PaymentMethod {
  payment_type_id: number;
  payment_type_name: string;
  payment_type_icon?: string;
  payment_type_color?: string;
  payment_type_description?: string;
  num_facturas: number;
  payment_amount: number;
  payment_tip_amount: number;
  payment_tax_amount: number;
  payment_subtotal_amount: number;
  commission_percentage: number;
  commission_amount: number;
  payment_net_amount: number;
  porcentaje: number;
}

export interface PaymentsResponse {
  pagos_por_metodo: PaymentMethod[];
  credito_pendiente?: { total?: number; count?: number };
}

/**
 * Producto del ranking ABC — YA normalizado (ver utils/normalizeSales.ts).
 * El backend habla en alias SQL (item_description, total_sales, abc_category);
 * nunca uses esos nombres en pantallas.
 */
export interface AbcProduct {
  rank: number;
  product_id?: number;
  product_name: string;
  category_name?: string;
  quantity_sold: number;
  /** Venta con ITBIS — misma base que el ranking y la clase ABC. */
  revenue: number;
  /** Venta sin ITBIS. */
  revenue_net?: number;
  /** % del total del período. */
  pct?: number;
  cumulative_pct?: number;
  abc_class?: 'A' | 'B' | 'C';
}

export interface ProductsAbcResponse {
  summary: {
    total_products?: number;
    class_a_count?: number;
    class_b_count?: number;
    class_c_count?: number;
    total_revenue?: number;
  };
  products: AbcProduct[];
}

// ────────────────────────────────────────────────────────────────────
// Trends (daily sales)
// ────────────────────────────────────────────────────────────────────
export interface DailyTrendPoint {
  date: string;
  total_sales?: number;
  num_facturas?: number;
  total_profit?: number;
  total_tips?: number;
  avg_ticket?: number;
  [key: string]: unknown;
}

export interface TrendsResponse {
  current: DailyTrendPoint[];
  previous: DailyTrendPoint[];
  purchases_current?: DailyTrendPoint[];
  purchases_previous?: DailyTrendPoint[];
}

// ────────────────────────────────────────────────────────────────────
// Losses (Cortesías + Mermas)
// ────────────────────────────────────────────────────────────────────
export interface LossesSummary {
  total_count?: number;
  total_amount?: number;
  total_cost?: number;
  pct_of_sales?: number;
  avg_amount?: number;
  [key: string]: unknown;
}

export interface LossReasonRow {
  reason?: string;
  type?: string;
  count: number;
  total: number;
  pct?: number;
  [key: string]: unknown;
}

export interface LossItemRow {
  item_name: string;
  quantity: number;
  total: number;
  [key: string]: unknown;
}

export interface LossesResponse {
  cortesias: {
    resumen?: LossesSummary;
    por_razon: LossReasonRow[];
    items_mas_cortesiados: LossItemRow[];
  };
  mermas: {
    resumen?: LossesSummary;
    por_tipo: LossReasonRow[];
    items_mas_desperdiciados: LossItemRow[];
  };
}

// ────────────────────────────────────────────────────────────────────
// Categories
// ────────────────────────────────────────────────────────────────────
export interface CategoryRow {
  category_id?: number;
  category_name: string;
  total_sales: number;
  total_quantity?: number;
  num_items?: number;
  pct?: number;
  [key: string]: unknown;
}

/** Ya normalizado a array (ver utils/normalizeSales.ts). */
export type CategoriesResponse = CategoryRow[];

// ────────────────────────────────────────────────────────────────────
// Comparatives (vs período anterior y vs año pasado)
// ────────────────────────────────────────────────────────────────────
export interface ComparativeChange {
  sales_change?: number;
  sales_change_pct?: number;
  shipping_change?: number;
  shipping_change_pct?: number;
  profit_change?: number;
  profit_change_pct?: number;
  invoices_change?: number;
  invoices_change_pct?: number;
  purchases_change?: number;
  purchases_change_pct?: number;
  tips_change?: number;
  tips_change_pct?: number;
  [key: string]: unknown;
}

/** Ya normalizado: `vs_previous` siempre presente si el backend mandó `vs_previous_period`. */
export interface ComparativesResponse {
  previous_period?: { start_date: string; end_date: string };
  last_year_period?: { start_date: string; end_date: string };
  vs_previous?: ComparativeChange;
  vs_last_year?: ComparativeChange;
  [key: string]: unknown;
}

// ────────────────────────────────────────────────────────────────────
// Waiter Sales (rows YA agregadas por staff)
// ────────────────────────────────────────────────────────────────────
export interface WaiterAccountDetail {
  account_id: number;
  account_name?: string;
  table_name?: string;
  place_name?: string;
  invoice_id?: number;
  invoice_number?: string;
  invoice_ncf?: string;
  invoice_status_id?: number;
  emission_date?: string;
  subtotal_amount?: number;
  taxes_amount?: number;
  total_amount?: number;
  tip_amount?: number;
  discount_amount?: number;
  payment_type?: string;
  account_state?: string;
  is_delivery?: boolean;
  is_pickup?: boolean;
  customer_name?: string;
  has_invoice?: boolean;
  has_courtesy?: boolean;
  courtesy_amount?: number;
  courtesy_reason?: string;
  has_orders?: boolean;
  has_pending_orders?: boolean;
  pending_order_amount?: number;
  pending_orders_count?: number;
  total_account_amount?: number;
}

export interface WaiterSalesRow {
  staff_id: number;
  staff_name: string;
  staff_type?: 'waiter' | 'user' | 'unassigned' | string;
  waiter_pin?: string;
  total_accounts: number;
  total_invoices: number;
  total_courtesies?: number;
  invoiced_accounts?: number;
  courtesy_accounts?: number;
  pending_accounts?: number;
  total_subtotal: number;
  total_taxes: number;
  total_invoiced_sales: number;
  total_tips: number;
  total_discounts: number;
  total_courtesies_amount?: number;
  total_pending_orders?: number;
  total_pending_orders_count?: number;
  total_sales: number;
  average_invoice_ticket?: number;
  average_ticket?: number;
  first_account_date?: string;
  last_account_date?: string;
  currency_code?: string;
  currency_name?: string;
  accounts_details?: WaiterAccountDetail[];
}

export interface WaiterSalesSummary {
  total_staff: number;
  total_waiters: number;
  total_users: number;
  total_unassigned: number;
  total_accounts: number;
  total_invoices: number;
  total_sales?: number;
  total_tips?: number;
  [key: string]: unknown;
}

export interface WaiterSalesResponse {
  success: boolean;
  data: WaiterSalesRow[];
  summary?: WaiterSalesSummary;
}

// ────────────────────────────────────────────────────────────────────
// Tips Analysis
// ────────────────────────────────────────────────────────────────────
export interface TipsKpis {
  total_tips?: number;
  total_invoices?: number;
  invoices_with_tip?: number;
  pct_invoices_with_tip?: number;
  avg_tip_amount?: number;
  avg_tip_percentage?: number;
  max_tip?: number;
  total_sales?: number;
  tips_as_pct_of_sales?: number;
}

export interface TipsByRange {
  tip_range: string;
  count: number;
  total: number;
  pct: number;
}

export interface TipsByWaiter {
  waiter_id: number;
  waiter_name: string;
  total_tips: number;
  invoices_count: number;
  avg_tip: number;
  avg_tip_pct: number;
}

export interface TipsByShift {
  shift: string;
  total_tips: number;
  invoices_count: number;
  avg_tip: number;
}

export interface TipsByDay {
  day: string;
  day_of_week?: string;
  total_tips: number;
  invoices_count: number;
}

export interface TipsAnalysisResponse {
  metadata: {
    location_id: number | null;
    start_date: string;
    end_date: string;
    period_days: number;
    generated_at: string;
  };
  kpis_generales: TipsKpis;
  distribucion_rangos: TipsByRange[];
  tips_por_mesero: TipsByWaiter[];
  tips_por_turno: TipsByShift[];
  tips_por_dia: TipsByDay[];
}

// ────────────────────────────────────────────────────────────────────
// Profit & Loss (pl-kpis + pl-trends)
// ────────────────────────────────────────────────────────────────────
export interface PlKpisFinancial {
  ventas_brutas: number;
  descuentos: number;
  ingresos_envio: number;
  ventas_netas: number;
  itbis_cobrado: number;
  propinas: number;
  costo_ventas: number;
  ganancia_bruta: number;
  total_gastos: number;
  total_nomina: number;
  total_ocupacion: number;
  gastos_sin_nomina: number;
  cortesias_venta: number;
  mermas_costo: number;
  total_compras: number;
  num_facturas: number;
  total_comisiones: number;
  ebitda: number;
  ganancia_neta?: number;
  margen_bruto_pct?: number;
  margen_neto_pct?: number;
  margen_ebitda_pct?: number;
}

export interface PlKpisResponse {
  kpis: PlKpisFinancial;
  estado_resultados: {
    ingresos: {
      ventas_brutas: number;
      descuentos: number;
      ventas_netas: number;
      envios: number;
      itbis_cobrado: number;
      propinas: number;
      num_facturas: number;
    };
    ganancia_bruta: number;
    gastos_operativos: {
      total: number;
      nomina?: { total?: number };
    };
    perdidas: {
      cortesias?: { total?: number };
      mermas?: { total?: number };
      comisiones_pago: number;
    };
    ebitda: number;
    ganancia_neta: number;
  };
  compras: { total: number };
}

/** Día de la tendencia P&L — YA normalizado (backend: fecha/ganancia). */
export interface PlTrendDay {
  date: string;
  dia?: string;
  facturas?: number;
  ventas: number;
  costo?: number;
  gastos: number;
  comisiones?: number;
  utilidad: number;
}

export interface PlPeriodoAnterior {
  num_facturas: number;
  ventas: number;
  costo: number;
  comisiones: number;
  ganancia: number;
  gastos: number;
}

export interface PlTrendsResponse {
  tendencia_diaria: PlTrendDay[];
  periodo_anterior?: PlPeriodoAnterior;
}

// ────────────────────────────────────────────────────────────────────
// Purchases & Expenses Dashboard
// ────────────────────────────────────────────────────────────────────
export interface PurchasesExpensesSummary {
  total_purchases?: number;
  total_expenses?: number;
  total_combined?: number;
  purchases_count?: number;
  expenses_count?: number;
  unclassified_expenses_total?: number;
  unclassified_pct?: number;
  total_days?: number;
  zero_egress_days?: number;
  avg_daily?: number;
}

export interface PurchasesTimePoint {
  day: string;
  purchases: number;
  expenses: number;
  purchases_count: number;
  expenses_count: number;
}

export interface ExpenseCategory {
  id?: number | null;
  code?: string;
  name: string;
  description?: string;
  is_unclassified: boolean;
  count: number;
  total: number;
  avg_amount: number;
}

export interface SupplierStat {
  id?: number;
  name: string;
  invoice_count: number;
  purchases_total: number;
  expenses_total: number;
  total: number;
}

export interface VoucherTypeStat {
  code: string;
  name: string;
  invoice_count: number;
  total: number;
}

export interface RecentInvoice {
  id: number;
  invoice_number: string;
  invoice_ncf?: string;
  emission_date: string;
  total_amount: number;
  expense_type_id?: number | null;
  expense_type_name?: string;
  entity_name?: string;
  location_name?: string;
  kind?: 'purchase' | 'expense' | string;
  needs_classification?: boolean;
}

export interface PurchasesExpensesResponse {
  summary: PurchasesExpensesSummary;
  time_series: PurchasesTimePoint[];
  expense_breakdown: ExpenseCategory[];
  top_suppliers: SupplierStat[];
  location_comparison?: Array<{
    location_id: number;
    location_name: string;
    invoice_count: number;
    purchases_total: number;
    expenses_total: number;
    total: number;
  }>;
  voucher_types: VoucherTypeStat[];
  recent: RecentInvoice[];
  errors?: Record<string, string>;
}

// ────────────────────────────────────────────────────────────────────
// Boxes (cajas)
// ────────────────────────────────────────────────────────────────────
export interface BoxAmount {
  currency_id: number;
  currency_code: string;
  amount_opened: number;
  is_closed: boolean;
  amount_closed: number | null;
}

export interface BoxEntry {
  box_entry_id: number;
  box_id: number;
  box_name: string;
  shift_code?: string;
  user_id: number;
  use_fullname: string;
  authorized_by?: string;
  open_at: string;
  close_at: string | null;
  is_open: boolean;
  boxe_entry_type_id: number;
  status: string;
  amounts: BoxAmount[] | null;
}

export interface BoxPaymentBreakdown {
  payment_type_id?: number;
  payment_type_name?: string;
  amount?: number;
  count?: number;
  currency_code?: string;
  [key: string]: unknown;
}

/** Una factura individual emitida durante el turno de caja. */
export interface BoxInvoice {
  invoice_id: number;
  invoice_number?: string;
  invoice_ncf?: string;
  emission_date?: string;
  total_amount: number;
  subtotal_amount?: number;
  taxes_amount?: number;
  invoice_tip?: number;
  discount_amount?: number;
  currency_code?: string;
  customer_name?: string;
  waiter_name?: string;
  table_name?: string;
  payment_type?: string;
  status_id?: number;
  status_name?: string;
  invoice_payments?: Array<{
    payment_type_name: string;
    amount: number;
    currency_code?: string;
  }>;
  [key: string]: unknown;
}

// ⚠️ La forma de estos tipos refleja EXACTAMENTE lo que devuelve la función SQL
// `finances.get_box_shift_payments_new` (mismo endpoint que consume la web:
// POST /api/restaurant/boxes/sales-boxes-day). NO inventar campos: la versión
// anterior leía `sales_card_income`, `expenses_total`, `movements_total`,
// `courtesy_total`, `s.movements[]`, `s.courtesies[]` — ninguno existe en la
// respuesta, por eso los montos salían en 0 / la diferencia salía "rara".

/** Balance de efectivo de una caja (la SP ya entrega esperado/diferencia/estado). */
export interface BoxBalance {
  initial_amount: number;
  /** Ventas cobradas en efectivo durante el turno. */
  sales_cash_income?: number;
  /** Compras pagadas en efectivo (egreso). */
  purchases_cash_outcome?: number;
  /** Entradas manuales de efectivo (cobros, reintegros, etc.). */
  manual_entries?: number;
  /** Salidas manuales de efectivo (sangrías, gastos, etc.). */
  manual_exits?: number;
  /** Solo informativo — utilidad perdida, NO mueve caja. */
  courtesies_amount?: number;
  /** = sales_cash_income + manual_entries */
  total_income?: number;
  /** = purchases_cash_outcome + manual_exits */
  total_outcome?: number;
  /** = initial + ingresos − egresos (lo que DEBERÍA haber en gaveta). */
  expected_balance?: number;
  /** Efectivo físico declarado al cerrar (null si sigue abierta). */
  closed_amount: number | null;
  /** = closed_amount − expected_balance (null si abierta). */
  difference?: number | null;
  is_balanced?: boolean | null;
  /** SIN_CERRAR | CUADRADA | SOBRANTE | FALTANTE (la SP no marca ABIERTA). */
  status?: string;
  is_closed?: boolean;
}

/** Una fila de pago agrupada por método (incluye CRÉDITO con id -1). */
export interface BoxPayment {
  payment_type_id: number;
  payment_type_name: string;
  total_ingresos: number;
  total_egresos: number;
  total_neto: number;
  sales_count: number;
  purchase_count: number;
  payment_count: number;
  invoice_count: number;
  currency_code?: string;
  /** Plataforma externa (PedidosYa/Uber): liquida la plataforma, no es efectivo. */
  is_external?: boolean;
  credit_count?: number;
  total_credito_pendiente?: number;
}

export interface BoxManualMovement {
  movement_type: string;
  concept?: string;
  amount: number;
  /** 'in' = entrada, 'out' = salida (espejo de box_movement_types.direction). */
  direction?: 'in' | 'out';
  user_name?: string;
  created_at?: string;
  [key: string]: unknown;
}

export interface BoxCourtesy {
  table_name?: string;
  authorized_by?: string;
  waiter?: string;
  reason?: string;
  note?: string;
  total_sale_price: number;
  utility_lost?: number;
  authorized_at?: string;
  [key: string]: unknown;
}

/** Balance/operación de una caja agrupada por moneda de salida. */
export interface BoxSalesDay {
  out_currency_id: number;
  out_currency: string;
  box_balance?: BoxBalance;
  /** Pagos agrupados por método (objeto, no `sales`). */
  new_payments?: BoxPayment[];
  /** Movimientos manuales (objeto anidado, no array `movements`). */
  manual_movements?: {
    total_entries?: number;
    total_exits?: number;
    entries_count?: number;
    exits_count?: number;
    net_amount?: number;
    movements_detail?: BoxManualMovement[];
  };
  /** Cortesías (objeto anidado, no array `courtesies`). */
  courtesies?: {
    courtesies_count?: number;
    total_courtesies_sale?: number;
    total_courtesies_cost?: number;
    total_utility_lost?: number;
    courtesies_detail?: BoxCourtesy[];
  };
  /** Notas de crédito del turno (informativo — no altera el cuadre; el efectivo
   *  devuelto ya resta como salida manual DEVOLUCION_NOTA_CREDITO). */
  credit_notes?: {
    notes_count?: number;
    total_credited?: number;
    total_cash_refunded?: number;
    notes_detail?: Array<{
      nc_id?: number;
      nc_number?: string;
      nc_ncf?: string;
      nc_total?: number;
      modification_code?: string;
      created_at?: string;
      user_name?: string;
      affected_invoice_number?: string;
      affected_invoice_ncf?: string;
      affected_invoice_total?: number;
      payments_annulled?: boolean;
      /** Qué pago(s) devolvió la NC (método y monto). Requiere migración 202607022000 en el server. */
      annulled_payments?: Array<{ payment_type_name?: string; amount?: number }>;
      cash_refund?: number;
    }>;
  };
  /** Cambio devuelto en otra moneda (multi-moneda, opcional). */
  currency_changes?: {
    changes_count?: number;
    change_given_currency?: string;
    total_excess_in_payment_currency?: number;
    total_change_given?: number;
    changes_detail?: Array<Record<string, unknown>>;
  };
  entries?: Array<{ amount_opened?: number; amount_closed?: number; [key: string]: unknown }>;
  [key: string]: unknown;
}

/** Desglose físico de billetes/monedas contadas al cierre (cierre avanzado). */
export interface BoxDenominationRow {
  value: number;
  type: 'BILL' | 'COIN';
  quantity: number;
  subtotal: number;
}
export interface BoxDenominationGroup {
  currency_id: number;
  currency_code: string;
  currency_name: string;
  total: number;
  rows: BoxDenominationRow[];
}
