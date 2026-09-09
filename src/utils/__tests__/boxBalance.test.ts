import { normalizeBoxBalance, isMovementEntry, movementLabel, cleanConcept } from '../boxBalance';
import type { BoxBalance } from '@/types/reports';

const box = (o: Partial<BoxBalance>): BoxBalance => ({ initial_amount: 0, closed_amount: null, ...o });

describe('normalizeBoxBalance', () => {
  it('null → null', () => {
    expect(normalizeBoxBalance(null)).toBeNull();
    expect(normalizeBoxBalance(undefined)).toBeNull();
  });

  it('esperado = apertura + efectivo + entradas − compras − salidas (cortesías NO mueven caja)', () => {
    const r = normalizeBoxBalance(
      box({
        initial_amount: 1000,
        sales_cash_income: 5000,
        manual_entries: 200,
        purchases_cash_outcome: 300,
        manual_exits: 400,
        courtesies_amount: 999,
        closed_amount: 5500,
        is_closed: true,
      }),
    )!;
    expect(r.expected_balance).toBe(5500);
    expect(r.difference).toBe(0);
    expect(r.status).toBe('CUADRADA');
    expect(r.is_balanced).toBe(true);
    expect(r.total_income).toBe(5200);
    expect(r.total_outcome).toBe(700);
  });

  it('SOBRANTE / FALTANTE según el físico declarado', () => {
    const base = { initial_amount: 100, sales_cash_income: 900, is_closed: true };
    expect(normalizeBoxBalance(box({ ...base, closed_amount: 1050 }))!.status).toBe('SOBRANTE');
    expect(normalizeBoxBalance(box({ ...base, closed_amount: 950 }))!.status).toBe('FALTANTE');
    expect(normalizeBoxBalance(box({ ...base, closed_amount: 950 }))!.difference).toBe(-50);
  });

  it('tolera centavos de redondeo como CUADRADA', () => {
    expect(normalizeBoxBalance(box({ initial_amount: 100, closed_amount: 100.005, is_closed: true }))!.status).toBe('CUADRADA');
  });

  it('ABIERTA si is_closed === false; SIN_CERRAR si no hay monto', () => {
    expect(normalizeBoxBalance(box({ initial_amount: 100, is_closed: false }))!.status).toBe('ABIERTA');
    const r = normalizeBoxBalance(box({ initial_amount: 100, closed_amount: null }))!;
    expect(r.status).toBe('SIN_CERRAR');
    expect(r.difference).toBeNull();
    expect(r.is_balanced).toBeNull();
  });

  it('acepta números como string (así llegan del backend)', () => {
    const r = normalizeBoxBalance(
      box({ initial_amount: '100' as never, sales_cash_income: '50.5' as never, closed_amount: '150.5' as never, is_closed: true }),
    )!;
    expect(r.expected_balance).toBe(150.5);
    expect(r.status).toBe('CUADRADA');
  });
});

describe('helpers de movimientos', () => {
  it('isMovementEntry', () => {
    expect(isMovementEntry('COBRO_CXC')).toBe(true);
    expect(isMovementEntry('SALIDA_MANUAL')).toBe(false);
    expect(isMovementEntry(undefined)).toBe(false);
  });
  it('movementLabel con fallback', () => {
    expect(movementLabel('PAGO_CXP')).toBe('Pago CxP');
    expect(movementLabel('ALGO_NUEVO')).toBe('ALGO_NUEVO');
    expect(movementLabel()).toBe('Movimiento');
  });
  it('cleanConcept recorta decimales largos', () => {
    expect(cleanConcept('Pago 12.349999 a proveedor 3.10')).toBe('Pago 12.34 a proveedor 3.10');
    expect(cleanConcept(undefined)).toBe('');
  });
});
