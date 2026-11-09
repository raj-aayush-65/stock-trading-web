import { apiRequest } from '@/lib/apiClient';
import type { Timeframe } from '@/features/market/types';
import { analysisSchema } from './contracts';

export const analysisApi = {
  get(symbol: string, timeframe: Timeframe) {
    return apiRequest(
      `/api/v1/analysis/${encodeURIComponent(symbol)}?timeframe=${encodeURIComponent(timeframe)}`,
      analysisSchema,
    );
  },
};
