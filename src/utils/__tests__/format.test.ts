import { fmtCurrency, fmtInt, fmtPct, fmtDays, buName, locName, pbImageUrl, titleCase } from '../format';
import type { BusinessUnitAccess, LocationInfo } from '@/types/business';

describe('fmtCurrency', () => {
  it('redondea a entero por defecto con separador de miles', () => {
    expect(fmtCurrency(1234.56)).toMatch(/1,235/);
  });
  it('respeta decimales cuando se piden', () => {
    expect(fmtCurrency(1234.5, 'DOP', 2)).toMatch(/1,234\.50/);
  });
  it('trata basura como 0', () => {
    expect(fmtCurrency('abc')).toMatch(/0/);
    expect(fmtCurrency(null)).toMatch(/0/);
  });
});

describe('fmtInt / fmtPct / fmtDays', () => {
  it('fmtInt', () => {
    expect(fmtInt(1234567)).toBe('1,234,567');
    expect(fmtInt('12')).toBe('12');
    expect(fmtInt(undefined)).toBe('0');
  });
  it('fmtPct', () => {
    expect(fmtPct(12.345)).toBe('12.3%');
    expect(fmtPct(12.345, 0)).toBe('12%');
    expect(fmtPct(null)).toBe('0.0%');
  });
  it('fmtDays redondea', () => {
    expect(fmtDays(3.6)).toBe('4 días');
    expect(fmtDays(0)).toBe('0 días');
  });
});

describe('buName', () => {
  const bu = (o: Partial<BusinessUnitAccess>) => o as BusinessUnitAccess;
  it('prefiere la descripción larga y cae en cascada', () => {
    expect(buName(bu({ business_unit_id: 1, business_unit_description_long: 'E&L Food', business_unit_name: 'EL' }))).toBe('E&L Food');
    expect(buName(bu({ business_unit_id: 1, business_unit_name: 'EL' }))).toBe('EL');
    expect(buName(bu({ business_unit_id: 7 }))).toBe('Empresa #7');
  });
  it('null → guion', () => {
    expect(buName(null)).toBe('—');
  });
});

describe('locName', () => {
  const loc = (o: Partial<LocationInfo>) => o as LocationInfo;
  it('ignora descripciones vacías/espacios', () => {
    expect(locName(loc({ id: 3, description_long: '   ', description_short: 'Centro' }))).toBe('Centro');
    expect(locName(loc({ id: 3, name: 'Sucursal Norte' }))).toBe('Sucursal Norte');
    expect(locName(loc({ id: 3 }))).toBe('Sucursal 3');
  });
});

describe('pbImageUrl', () => {
  it('null si falta cualquier parte', () => {
    expect(pbImageUrl(null)).toBeNull();
    expect(pbImageUrl(undefined)).toBeNull();
    expect(pbImageUrl('')).toBeNull();
    expect(pbImageUrl('   ')).toBeNull();
    expect(pbImageUrl({ collectionId: 'c', id: 'i' } as never)).toBeNull();
  });
  it('compone la URL de PocketBase desde el objeto legado', () => {
    expect(pbImageUrl({ collectionId: 'c', id: 'i', documents: 'f.png' } as never, 'https://pb')).toBe(
      'https://pb/api/files/c/i/f.png',
    );
  });
  it('no duplica /api ni barras finales en la base', () => {
    expect(pbImageUrl({ collectionId: 'c', id: 'i', documents: 'f.png' } as never, 'https://pb/api/')).toBe(
      'https://pb/api/files/c/i/f.png',
    );
  });
  it('devuelve tal cual una URL completa (DigitalOcean Spaces)', () => {
    const url = 'https://comandpos.nyc3.digitaloceanspaces.com/business/42/logo.png';
    expect(pbImageUrl(url)).toBe(url);
    expect(pbImageUrl(`  ${url}  `)).toBe(url);
    expect(pbImageUrl('http://cdn.example.com/x.jpg')).toBe('http://cdn.example.com/x.jpg');
  });
  it('parsea el JSON string del storage legado', () => {
    const json = JSON.stringify({ collectionId: 'c', id: 'i', documents: 'f.png' });
    expect(pbImageUrl(json, 'https://pb')).toBe('https://pb/api/files/c/i/f.png');
  });
  it('null si el string no es URL ni JSON válido', () => {
    expect(pbImageUrl('no-es-nada')).toBeNull();
    expect(pbImageUrl('{"collectionId":"c"}')).toBeNull();
  });
});

describe('titleCase', () => {
  it('normaliza nombres en mayúsculas del backend', () => {
    expect(titleCase('PEDRO ESPINAL')).toBe('Pedro Espinal');
    expect(titleCase('maría-josé d\'ávila')).toBe('María-José D\'Ávila');
    expect(titleCase('')).toBe('');
  });
});
