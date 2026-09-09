/**
 * Normalizadores de las respuestas de `/api/restaurant/reports/analytics/*`.
 *
 * El backend devuelve los alias del SQL (item_description, total_sales,
 * abc_category, vs_previous_period…). Las pantallas usan un vocabulario propio
 * (product_name, revenue, abc_class, vs_previous…). Antes ambos se mezclaban
 * en los tipos y `fmtCurrency(undefined)` caía a RD$0 sin avisar. Aquí se
 * traduce UNA vez; las pantallas nunca ven los alias crudos.
 *
 * Fixtures reales de producción en __tests__/normalizeSales.test.ts.
 */
import type {
  AbcProduct,
  ProductsAbcResponse,
  CategoryRow,
  CategoriesResponse,
  ComparativesResponse,
  ComparativeChange,
} from '@/types/reports';

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

// ── Productos ABC ──────────────────────────────────────────────────────
export interface RawAbcProduct {
  item_id?: number;
  item_description?: string;
  category_name?: string;
  avg_price?: number | string;
  total_quantity?: number | string;
  /** Venta sin ITBIS. */
  total_amount?: number | string;
  total_taxes?: number | string;
  /** Venta con ITBIS — base del ranking, % y clase ABC en el SQL. */
  total_sales?: number | string;
  num_invoices?: number | string;
  grand_total?: number | string;
  percentage?: number | string;
  cumulative_percentage?: number | string;
  rank?: number | string;
  abc_category?: string;
  // Por si algún día el backend adopta el vocabulario de la app.
  product_id?: number;
  product_name?: string;
  quantity_sold?: number | string;
  revenue?: number | string;
  abc_class?: string;
  cumulative_pct?: number | string;
}

export interface RawProductsAbcResponse {
  summary?: {
    total_products?: number | string;
    category_a_count?: number | string;
    category_b_count?: number | string;
    category_c_count?: number | string;
    category_a_sales?: number | string;
    category_b_sales?: number | string;
    category_c_sales?: number | string;
    // vocabulario app
    class_a_count?: number | string;
    class_b_count?: number | string;
    class_c_count?: number | string;
    total_revenue?: number | string;
  };
  products?: RawAbcProduct[];
}

const abcClass = (v: unknown): AbcProduct['abc_class'] =>
  v === 'A' || v === 'B' || v === 'C' ? v : undefined;

export const normalizeAbcProduct = (r: RawAbcProduct, idx: number): AbcProduct => ({
  rank: num(r.rank) || idx + 1,
  product_id: r.product_id ?? r.item_id,
  product_name: (r.product_name ?? r.item_description ?? 'Sin nombre').trim(),
  category_name: r.category_name,
  quantity_sold: num(r.quantity_sold ?? r.total_quantity),
  // `total_sales` (con ITBIS) es lo que el SQL usa para ordenar y clasificar; si
  // mostráramos `total_amount` las barras y la clase ABC no cuadrarían entre sí.
  revenue: num(r.revenue ?? r.total_sales ?? r.total_amount),
  revenue_net: num(r.total_amount),
  pct: num(r.percentage),
  cumulative_pct: num(r.cumulative_pct ?? r.cumulative_percentage),
  abc_class: abcClass(r.abc_class ?? r.abc_category),
});

export const normalizeProductsAbc = (raw: RawProductsAbcResponse | null | undefined): ProductsAbcResponse => {
  const s = raw?.summary ?? {};
  const products = (raw?.products ?? []).map(normalizeAbcProduct);
  const a = num(s.category_a_sales);
  const b = num(s.category_b_sales);
  const c = num(s.category_c_sales);
  return {
    summary: {
      total_products: num(s.total_products) || products.length,
      class_a_count: num(s.class_a_count ?? s.category_a_count),
      class_b_count: num(s.class_b_count ?? s.category_b_count),
      class_c_count: num(s.class_c_count ?? s.category_c_count),
      total_revenue: num(s.total_revenue) || a + b + c,
    },
    products,
  };
};

// ── Categorías ─────────────────────────────────────────────────────────
export interface RawCategoryRow {
  category_id?: number;
  category_name?: string;
  num_facturas?: number | string;
  total_quantity?: number | string;
  subtotal?: number | string;
  total_taxes?: number | string;
  /** Con ITBIS. */
  total_amount?: number | string;
  porcentaje_ventas?: number | string;
  // vocabulario app
  total_sales?: number | string;
  pct?: number | string;
  num_items?: number | string;
}

export const normalizeCategory = (r: RawCategoryRow): CategoryRow => ({
  category_id: r.category_id,
  category_name: r.category_name ?? 'Sin categoría',
  total_sales: num(r.total_sales ?? r.total_amount ?? r.subtotal),
  total_quantity: num(r.total_quantity),
  num_items: num(r.num_items ?? r.num_facturas),
  pct: num(r.pct ?? r.porcentaje_ventas),
});

/** El backend devuelve un array directo; toleramos también `{ categories: [] }`. */
export const normalizeCategories = (raw: unknown): CategoriesResponse => {
  const list: RawCategoryRow[] = Array.isArray(raw)
    ? raw
    : ((raw as { categories?: RawCategoryRow[] } | null | undefined)?.categories ?? []);
  return list.map(normalizeCategory);
};

// ── Comparativos ───────────────────────────────────────────────────────
export interface RawComparativesResponse {
  previous_period?: { start_date: string; end_date: string };
  last_year_period?: { start_date: string; end_date: string };
  vs_previous_period?: ComparativeChange;
  vs_last_year?: ComparativeChange;
  // vocabulario app
  vs_previous?: ComparativeChange;
  [key: string]: unknown;
}

export const normalizeComparatives = (raw: RawComparativesResponse | null | undefined): ComparativesResponse => ({
  ...(raw ?? {}),
  vs_previous: raw?.vs_previous ?? raw?.vs_previous_period,
  vs_last_year: raw?.vs_last_year,
});
