import { api } from '@services/apiClient';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useAuthStore } from '@store/useAuthStore';
import type {
  BoxEntry,
  BoxInvoice,
  BoxSalesDay,
  BoxDenominationGroup,
} from '@/types/reports';

interface BoxListParams {
  location_id: number;
  start_date: string;
  end_date: string;
}

export const fetchBoxesClosed = async (params: BoxListParams): Promise<BoxEntry[]> => {
  const { data } = await api.post<BoxEntry[]>('/api/restaurant/boxes/boxes-closed', params);
  return data;
};

export const fetchBoxEntryDetail = async (box_entry_id: number): Promise<BoxEntry> => {
  const { data } = await api.get<BoxEntry>(
    `/api/restaurant/boxes/box-entry-detail?box_entry_id=${box_entry_id}`,
  );
  return data;
};

export const fetchBoxInvoices = async (box_entry_id: number): Promise<BoxInvoice[]> => {
  const { data } = await api.post<BoxInvoice[]>('/api/restaurant/boxes/invoices-boxes', {
    box_entry_id,
  });
  return data;
};

export const fetchBoxSalesDay = async (box_entry_id: number): Promise<BoxSalesDay[]> => {
  const { data } = await api.post<BoxSalesDay[]>('/api/restaurant/boxes/sales-boxes-day', {
    box_entry_id,
  });
  return data;
};

/**
 * Desglose físico de billetes/monedas contado al cierre (cierre avanzado).
 * Devuelve [] si la sucursal no usa cierre avanzado o el cierre es antiguo.
 */
export const fetchBoxDenominations = async (
  box_entry_id: number,
): Promise<BoxDenominationGroup[]> => {
  const { data } = await api.get<BoxDenominationGroup[]>(
    `/api/restaurant/boxes/get-box-entry-denominations?box_entry_id=${box_entry_id}`,
    { skipErrorToast: true },
  );
  return Array.isArray(data) ? data : [];
};

/**
 * Descarga el PDF del cierre (el backend devuelve los bytes con
 * Content-Type application/pdf) y abre el share sheet. Se usa fetch nativo:
 * axios en RN no maneja bien binarios y aquí solo hace falta el buffer.
 */
export const shareBoxClosurePdf = async (box_entry_id: number): Promise<void> => {
  const { apiBaseUrl, token } = useAuthStore.getState();
  const res = await fetch(`${apiBaseUrl}/api/restaurant/boxes/get-box-closure-pdf?box_entry_id=${box_entry_id}`, {
    headers: { Accept: 'application/pdf', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(`No se pudo generar el PDF (HTTP ${res.status})`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const file = new File(Paths.cache, `cierre-caja-${box_entry_id}.pdf`);
  if (file.exists) file.delete();
  file.create();
  file.write(bytes);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Cierre de caja' });
  }
};

/** Pide al backend reenviar el reporte de cierre al Telegram de la sucursal. */
export const resendBoxTelegram = async (box_entry_id: number): Promise<{ success: boolean; message: string }> => {
  const { data } = await api.post<{ success: boolean; message: string }>(
    '/api/restaurant/boxes/resend-telegram',
    { box_entry_id },
    { skipErrorToast: true }, // 422 trae el motivo (caja abierta / sin Telegram): lo mostramos tal cual
  );
  return data;
};
