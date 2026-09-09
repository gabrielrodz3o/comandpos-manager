import type { PdfSection } from './exportPdf';

/** Mismos datos que el PDF: el CSV es la vista "para Excel" del reporte. */
export interface CsvPayload {
  title: string;
  subtitle?: string;
  businessName?: string;
  locationName?: string;
  dateRange?: string;
  sections: PdfSection[];
  generatedAt?: Date;
}

/** Escapa una celda CSV (RFC 4180): comillas dobles si trae coma, comillas o salto. */
export const csvCell = (v: unknown): string => {
  const s = v == null ? '' : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const row = (cells: unknown[]): string => cells.map(csvCell).join(',');

/**
 * Construye el CSV completo: cabecera con metadatos del reporte, línea en blanco
 * y luego una fila por cada concepto (Sección, Concepto, Valor).
 * Va con BOM UTF-8 para que Excel abra acentos y "RD$" correctamente.
 */
export const buildCsv = (p: CsvPayload): string => {
  const lines: string[] = [];
  const meta: Array<[string, string]> = [['Reporte', p.title]];
  if (p.subtitle) meta.push(['Detalle', p.subtitle]);
  if (p.businessName) meta.push(['Empresa', p.businessName]);
  if (p.locationName) meta.push(['Sucursal', p.locationName]);
  if (p.dateRange) meta.push(['Período', p.dateRange]);
  meta.push(['Generado', (p.generatedAt ?? new Date()).toLocaleString('es-DO')]);
  meta.forEach((m) => lines.push(row(m)));
  lines.push('');
  lines.push(row(['Sección', 'Concepto', 'Valor']));
  p.sections.forEach((sec) => sec.rows.forEach((r) => lines.push(row([sec.title, r.label, r.value]))));
  return '﻿' + lines.join('\r\n');
};

/** Nombre de archivo seguro a partir del título del reporte. */
export const csvFileName = (title: string, date: string): string => {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return `${slug || 'reporte'}-${date}.csv`;
};
