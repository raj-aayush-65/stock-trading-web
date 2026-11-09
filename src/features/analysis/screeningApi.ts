import { apiRequest } from '@/lib/apiClient';
import { screenResponseSchema, type ScreenInput } from './screeningContracts';
export const screeningApi = {
  get(symbol: string, input: ScreenInput) {
    const params = new URLSearchParams(input);
    return apiRequest(
      `/api/v1/analysis/${encodeURIComponent(symbol)}/screen?${params}`,
      screenResponseSchema,
    );
  },
};
