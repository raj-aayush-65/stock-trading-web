import { apiRequest } from '@/lib/apiClient';
import { filingsResponseSchema, newsResponseSchema } from './contracts';

export const newsApi = {
  filings(symbol: string) {
    return apiRequest(`/api/v1/news/${encodeURIComponent(symbol)}/filings`, filingsResponseSchema);
  },
  news(symbol: string) {
    return apiRequest(`/api/v1/news/${encodeURIComponent(symbol)}`, newsResponseSchema);
  },
};
