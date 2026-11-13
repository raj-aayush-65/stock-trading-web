import { apiRequest } from '@/lib/apiClient';
import type { Timeframe } from '@/features/market/types';
import { analysisSchema } from './contracts';
import { alignmentSchema } from './alignmentContracts';

export const analysisApi = {
  alignment(symbol: string) {
    return apiRequest(`/api/v1/analysis/${encodeURIComponent(symbol)}/alignment`, alignmentSchema);
  },
  get(symbol: string, timeframe: Timeframe) {
    return apiRequest(
      `/api/v1/analysis/${encodeURIComponent(symbol)}?timeframe=${encodeURIComponent(timeframe)}`,
      analysisSchema,
    );
  },
};
