import { csvCell, buildCsv, csvFileName } from '../csv';

describe('csvCell', () => {
  it('deja pasar texto simple y escapa comas, comillas y saltos', () => {
    expect(csvCell('Ventas')).toBe('Ventas');
    expect(csvCell('RD$1,234')).toBe('"RD$1,234"');
    expect(csvCell('Dijo "hola"')).toBe('"Dijo ""hola"""');
    expect(csvCell('a\nb')).toBe('"a\nb"');
    expect(csvCell(null)).toBe('');
  });
});

describe('buildCsv', () => {
  const csv = buildCsv({
    title: 'Ventas',
    businessName: 'E&L Food',
    dateRange: '1 ago → 31 ago',
    generatedAt: new Date(2026, 7, 31, 12, 0),
    sections: [
      { title: 'Resumen', rows: [{ label: 'Total', value: 'RD$1,234' }, { label: 'Facturas', value: '56' }] },
      { title: 'Pagos', rows: [{ label: 'Efectivo', value: 'RD$900' }] },
    ],
  });
  const lines = csv.split('\r\n');

  it('empieza con BOM para que Excel abra UTF-8', () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff);
  });
  it('lleva metadatos, línea en blanco y cabecera', () => {
    expect(lines[0]).toBe('﻿Reporte,Ventas');
    expect(lines).toContain('Empresa,E&L Food');
    expect(lines).toContain('Período,1 ago → 31 ago');
    expect(lines).toContain('');
    expect(lines).toContain('Sección,Concepto,Valor');
  });
  it('una fila por concepto, con valores monetarios entrecomillados', () => {
    expect(lines).toContain('Resumen,Total,"RD$1,234"');
    expect(lines).toContain('Resumen,Facturas,56');
    expect(lines).toContain('Pagos,Efectivo,RD$900');
  });
});

describe('csvFileName', () => {
  it('quita acentos y símbolos', () => {
    expect(csvFileName('Análisis de Costos / P&L', '2026-08-31')).toBe('analisis-de-costos-p-l-2026-08-31.csv');
    expect(csvFileName('***', '2026-08-31')).toBe('reporte-2026-08-31.csv');
  });
});
