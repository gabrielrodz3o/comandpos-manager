import { isoDate, resolvePreset, rangeSpanDays, presetRange, monthGridWeeks } from '../dates';

// Los tests corren con TZ=America/Santo_Domingo (UTC-4), ver script "test".

describe('isoDate', () => {
  it('usa la fecha LOCAL, no UTC (bug histórico de toISOString en RD)', () => {
    const tenPm = new Date(2026, 4, 26, 22, 0); // 26-may 10pm local = 27-may 02:00 UTC
    expect(isoDate(tenPm)).toBe('2026-05-26');
    expect(tenPm.toISOString().slice(0, 10)).toBe('2026-05-27'); // lo que hacía el bug
  });

  it('rellena mes y día con cero', () => {
    expect(isoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('resolvePreset / presetRange', () => {
  it('hoy → start === end === hoy', () => {
    const today = isoDate(new Date());
    expect(resolvePreset(0)).toEqual({ start: today, end: today });
    expect(presetRange('today')).toEqual({ start: today, end: today });
  });

  it('7 días → 7 días inclusive', () => {
    const { start, end } = resolvePreset(6);
    expect(rangeSpanDays(start, end)).toBe(7);
  });

  it('mes → arranca el día 1 del mes actual', () => {
    const { start } = resolvePreset(-1);
    const now = new Date();
    expect(start).toBe(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`);
  });

  it('año → arranca el 1 de enero', () => {
    expect(resolvePreset(-2).start).toBe(`${new Date().getFullYear()}-01-01`);
  });
});

describe('rangeSpanDays', () => {
  it('cuenta ambos extremos', () => {
    expect(rangeSpanDays('2026-08-01', '2026-08-31')).toBe(31);
    expect(rangeSpanDays('2026-08-31', '2026-08-31')).toBe(1);
  });
  it('nunca baja de 1 aunque el rango venga invertido', () => {
    expect(rangeSpanDays('2026-08-31', '2026-08-01')).toBe(1);
  });
});

describe('monthGridWeeks (grilla del RangePickerSheet)', () => {
  it('agosto 2026: filas de 7, empieza lunes 27-jul, el 1 cae en sábado y el 31 en lunes', () => {
    const weeks = monthGridWeeks(new Date(2026, 7, 1));
    expect(weeks).toHaveLength(6);
    weeks.forEach((w) => expect(w).toHaveLength(7));
    expect(isoDate(weeks[0][0])).toBe('2026-07-27'); // lunes
    expect(isoDate(weeks[0][5])).toBe('2026-08-01'); // sábado
    expect(isoDate(weeks[0][6])).toBe('2026-08-02'); // domingo (la columna que antes quedaba vacía)
    expect(isoDate(weeks[5][0])).toBe('2026-08-31'); // lunes
    expect(isoDate(weeks[5][6])).toBe('2026-09-06');
  });

  it('junio 2026 empieza en lunes → 5 filas sin relleno inicial', () => {
    const weeks = monthGridWeeks(new Date(2026, 5, 15));
    expect(weeks).toHaveLength(5);
    expect(isoDate(weeks[0][0])).toBe('2026-06-01');
    expect(isoDate(weeks[4][6])).toBe('2026-07-05');
  });

  it('cada fila va de lunes a domingo', () => {
    const weeks = monthGridWeeks(new Date(2026, 1, 1));
    weeks.forEach((w) => {
      expect(w[0].getDay()).toBe(1);
      expect(w[6].getDay()).toBe(0);
    });
  });
});
