import {
  normalizeProductsAbc,
  normalizeCategories,
  normalizeComparatives,
} from '../normalizeSales';

// Fixtures capturados de producción (api.comandpos.com, cuenta demo, 2026-09-08).
const ABC_RAW = {
  summary: {
    total_products: 17,
    category_a_count: 5,
    category_b_count: 4,
    category_c_count: 8,
    category_a_sales: 111705.13,
    category_b_sales: 29550.16,
    category_c_sales: 9372.92,
  },
  products: [
    {
      item_id: 3704, item_description: '222', category_name: 'CIGARROS', avg_price: 50000,
      total_quantity: 1, total_amount: 50000, total_taxes: 0, total_sales: 50000, num_invoices: 1,
      grand_total: 150628.21, percentage: 33.19, cumulative_percentage: 33.19, rank: 1, abc_category: 'A',
    },
    {
      item_id: 3487, item_description: 'HAMBURGUESA GOURMET COMPLETA\t', category_name: 'PLATOS',
      total_quantity: '15', total_amount: '15974.56', total_sales: '18850.0', percentage: 12.5,
      cumulative_percentage: 45.69, rank: 2, abc_category: 'A',
    },
  ],
};

describe('normalizeProductsAbc', () => {
  const out = normalizeProductsAbc(ABC_RAW);

  it('traduce los alias del SQL al vocabulario de la app (el bug del RD$0)', () => {
    expect(out.products[0]).toMatchObject({
      rank: 1,
      product_id: 3704,
      product_name: '222',
      quantity_sold: 1,
      revenue: 50000,
      revenue_net: 50000,
      pct: 33.19,
      cumulative_pct: 33.19,
      abc_class: 'A',
    });
  });

  it('acepta números como string, recorta el nombre y usa total_sales como base del ranking', () => {
    const p = out.products[1];
    expect(p.product_name).toBe('HAMBURGUESA GOURMET COMPLETA');
    expect(p.quantity_sold).toBe(15);
    expect(p.revenue).toBe(18850);
    expect(p.revenue_net).toBeCloseTo(15974.56);
  });

  it('mapea el summary y calcula el total', () => {
    expect(out.summary).toEqual({
      total_products: 17,
      class_a_count: 5,
      class_b_count: 4,
      class_c_count: 8,
      total_revenue: 111705.13 + 29550.16 + 9372.92,
    });
  });

  it('también acepta el vocabulario de la app (si el backend cambia) y tolera vacío', () => {
    const o = normalizeProductsAbc({ products: [{ product_name: 'X', revenue: 10, quantity_sold: 2, abc_class: 'B' }] });
    expect(o.products[0]).toMatchObject({ product_name: 'X', revenue: 10, quantity_sold: 2, abc_class: 'B', rank: 1 });
    expect(normalizeProductsAbc(null)).toEqual({
      summary: { total_products: 0, class_a_count: 0, class_b_count: 0, class_c_count: 0, total_revenue: 0 },
      products: [],
    });
  });
});

describe('normalizeCategories', () => {
  const RAW = [
    { category_id: 124, category_name: 'CIGARROS', num_facturas: 2, total_quantity: 2, subtotal: 50033, total_taxes: 0, total_amount: 50033, porcentaje_ventas: 33.22 },
  ];
  it('array directo del backend → total_sales/pct que lee el donut', () => {
    expect(normalizeCategories(RAW)[0]).toMatchObject({
      category_id: 124, category_name: 'CIGARROS', total_sales: 50033, total_quantity: 2, num_items: 2, pct: 33.22,
    });
  });
  it('tolera { categories: [] } y basura', () => {
    expect(normalizeCategories({ categories: RAW })).toHaveLength(1);
    expect(normalizeCategories(null)).toEqual([]);
    expect(normalizeCategories({})).toEqual([]);
  });
});

describe('normalizeComparatives', () => {
  it('expone vs_previous a partir de vs_previous_period (la card que nunca se veía)', () => {
    const raw = {
      previous_period: { start_date: '2026-03-12', end_date: '2026-06-09' },
      last_year_period: { start_date: '2025-06-11', end_date: '2025-09-08' },
      vs_previous_period: { sales_change: 5000, sales_change_pct: 11.11, trend: 'CRECIENDO' },
      vs_last_year: { sales_change: 10000, sales_change_pct: 25 },
    };
    const out = normalizeComparatives(raw);
    expect(out.vs_previous).toEqual(raw.vs_previous_period);
    expect(out.vs_last_year).toEqual(raw.vs_last_year);
    expect(out.previous_period).toEqual(raw.previous_period);
  });
  it('respeta vs_previous si ya viene, y no inventa nada con null', () => {
    expect(normalizeComparatives({ vs_previous: { sales_change: 1 } }).vs_previous).toEqual({ sales_change: 1 });
    const empty = normalizeComparatives(null);
    expect(empty.vs_previous).toBeUndefined();
    expect(empty.vs_last_year).toBeUndefined();
  });
});
