import { forecast, detectAnomalies } from '../forecasting';

describe('forecast', () => {
  it('línea perfecta → pendiente 1, R² 1, tendencia al alza', () => {
    const f = forecast([1, 2, 3, 4, 5], 2)!;
    expect(f.slope).toBeCloseTo(1);
    expect(f.intercept).toBeCloseTo(1);
    expect(f.r2).toBeCloseTo(1);
    expect(f.forecast.map((p) => p.y)).toEqual([6, 7]);
    expect(f.trend).toBe('up');
  });

  it('menos de 3 puntos → null', () => {
    expect(forecast([1, 2])).toBeNull();
    expect(forecast([])).toBeNull();
  });

  it('serie plana → pendiente 0 y tendencia flat', () => {
    const f = forecast([5, 5, 5, 5], 3)!;
    expect(f.slope).toBeCloseTo(0);
    expect(f.trend).toBe('flat');
    expect(f.changePct).toBeCloseTo(0);
  });

  it('nunca proyecta ventas negativas', () => {
    const f = forecast([100, 50, 0], 3)!;
    expect(f.trend).toBe('down');
    f.forecast.forEach((p) => expect(p.y).toBeGreaterThanOrEqual(0));
  });

  it('ignora NaN/Infinity', () => {
    expect(forecast([1, NaN, 2, Infinity, 3])).not.toBeNull();
  });
});

describe('detectAnomalies', () => {
  it('marca solo el punto que se sale de 2σ', () => {
    const out = detectAnomalies([10, 10, 10, 10, 10, 10, 10, 100]);
    expect(out).toHaveLength(1);
    expect(out[0].index).toBe(7);
    expect(out[0].deviation).toBeGreaterThan(2);
  });
  it('sin dispersión o con pocos datos no hay anomalías', () => {
    expect(detectAnomalies([5, 5, 5, 5, 5])).toEqual([]);
    expect(detectAnomalies([1, 100, 1])).toEqual([]);
  });
});
