import type { BusinessUnitAccess, LocationInfo, ImageStorage } from '@/types/business';

export const fmtCurrency = (n: unknown, currency = 'DOP', maxDigits = 0): string => {
  const value = Number(n) || 0;
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency,
    maximumFractionDigits: maxDigits,
  }).format(value);
};

export const fmtCompact = (n: unknown): string => {
  const value = Number(n);
  if (Number.isNaN(value)) return String(n);
  return new Intl.NumberFormat('es-DO', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(value);
};

export const fmtInt = (n: unknown): string =>
  new Intl.NumberFormat('es-DO').format(Number(n) || 0);

export const fmtPct = (n: unknown, decimals = 1): string =>
  `${(Number(n) || 0).toFixed(decimals)}%`;

export const fmtDays = (n: unknown): string =>
  `${Math.round(Number(n) || 0)} días`;

/** Nombre legible de la unidad de negocio (con fallbacks). */
export const buName = (bu?: BusinessUnitAccess | null): string => {
  if (!bu) return '—';
  return (
    bu.business_unit_description_long ??
    bu.business_unit_description_short ??
    bu.business_unit_description ??
    bu.business_unit_name ??
    `Empresa #${bu.business_unit_id}`
  );
};

/** Nombre legible de la sucursal. */
export const locName = (loc?: LocationInfo | null): string => {
  if (!loc) return '—';
  return (
    loc.description_long?.trim() ||
    loc.description_short?.trim() ||
    loc.name ||
    `Sucursal ${loc.id}`
  );
};

const POCKETBASE_DEFAULT = 'https://pocketbase.gcoderd.com';

/**
 * Resuelve la URL de la imagen de una empresa.
 * El backend puede enviar:
 *  - una URL completa (DigitalOcean Spaces) → se devuelve tal cual;
 *  - un string JSON con el storage legado de PocketBase → se parsea;
 *  - el objeto de storage legado de PocketBase → se compone `/api/files/...`.
 * Mismo comportamiento que `businessImageUrl` en la web (Nuxt).
 */
export const pbImageUrl = (
  storage?: ImageStorage | string | null,
  base: string = POCKETBASE_DEFAULT,
): string | null => {
  if (!storage) return null;
  if (typeof storage === 'string') {
    const trimmed = storage.trim();
    if (!trimmed) return null;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    try {
      return pbImageUrl(JSON.parse(trimmed) as ImageStorage, base);
    } catch {
      return null;
    }
  }
  if (!storage.collectionId || !storage.id || !storage.documents) return null;
  let root = base.replace(/\/+$/, '');
  if (!root.endsWith('/api')) root += '/api';
  return `${root}/files/${storage.collectionId}/${storage.id}/${storage.documents}`;
};

/** "PEDRO ESPINAL" → "Pedro Espinal" (nombres que llegan en mayúsculas del backend). */
export const titleCase = (s: string): string =>
  s
    .toLowerCase()
    .replace(/(^|[\s\-'])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
