import { apiRequest } from '@/lib/apiClient';
import { scanHistorySchema, scanJobSchema, tradePlanSchema, universeInfoSchema } from './contracts';
import type { ScanJob, UniverseInfo } from './types';

export const scannerApi = {
  universe(): Promise<UniverseInfo> {
    return apiRequest('/api/v1/scanner/universe', universeInfoSchema);
  },
  startScan(): Promise<ScanJob> {
    return apiRequest('/api/v1/scanner/scans', scanJobSchema, { method: 'POST' });
  },
  latest(): Promise<ScanJob | null> {
    return apiRequest('/api/v1/scanner/scans/latest', scanJobSchema.nullable());
  },
  history() {
    return apiRequest('/api/v1/scanner/scans/history', scanHistorySchema);
  },
  get(id: string): Promise<ScanJob> {
    return apiRequest(`/api/v1/scanner/scans/${encodeURIComponent(id)}`, scanJobSchema);
  },
  plan(id: string, rank: number) {
    return apiRequest(
      `/api/v1/scanner/scans/${encodeURIComponent(id)}/plans/${rank}`,
      tradePlanSchema,
    );
  },
};
