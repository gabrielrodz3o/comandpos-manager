import { api } from '@services/apiClient';
import type { PlKpisResponse, PlTrendsResponse } from '@/types/reports';
import type { PlDetailsResponse, PlChannelsResponse, PlOperationsResponse, PlPositionResponse } from '@/types/advanced';
import { normalizePlKpis, normalizePlTrends } from '@utils/normalizeReports';

interface PlParams {
  date_from: string;
  date_to: string;
  location_id?: number | null;
  business_unit_id?: number | null;
}

export const fetchPlKpis = async (params: PlParams): Promise<PlKpisResponse> => {
  const { data } = await api.post<PlKpisResponse>('/api/restaurant/reports/pl-kpis', params);
  return normalizePlKpis(data);
};

export const fetchPlTrends = async (params: PlParams): Promise<PlTrendsResponse> => {
  const { data } = await api.post<Record<string, unknown>>('/api/restaurant/reports/pl-trends', params);
  return normalizePlTrends(data);
};

// ── Secciones completas del P&L (las que usa la web y faltaban en la app) ──
export const fetchPlDetails = async (params: PlParams): Promise<PlDetailsResponse> => {
  const { data } = await api.post<PlDetailsResponse>('/api/restaurant/reports/pl-details', params);
  return data;
};

export const fetchPlChannels = async (params: PlParams): Promise<PlChannelsResponse> => {
  const { data } = await api.post<PlChannelsResponse>('/api/restaurant/reports/pl-channels', params);
  return data;
};

export const fetchPlOperations = async (params: PlParams): Promise<PlOperationsResponse> => {
  const { data } = await api.post<PlOperationsResponse>('/api/restaurant/reports/pl-operations', params);
  return data;
};

export const fetchPlPosition = async (params: PlParams): Promise<PlPositionResponse> => {
  const { data } = await api.post<PlPositionResponse>('/api/restaurant/reports/pl-position', params);
  return data;
};
