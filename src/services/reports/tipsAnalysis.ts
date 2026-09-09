import { api } from '@services/apiClient';
import type { TipsAnalysisResponse } from '@/types/reports';
import { normalizeTips } from '@utils/normalizeReports';

interface TipsAnalysisParams {
  location_id: number;
  date_from: string;
  date_to: string;
}

export const fetchTipsAnalysis = async (params: TipsAnalysisParams): Promise<TipsAnalysisResponse> => {
  const { data } = await api.post<Record<string, unknown>>(
    '/api/restaurant/reports/tips-analysis',
    params,
  );
  return normalizeTips(data);
};
