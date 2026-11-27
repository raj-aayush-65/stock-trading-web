import { apiRequest } from '@/lib/apiClient';
import {
  brokerCheckSchema,
  replayStudySchema,
  scanHistorySchema,
  scanJobSchema,
  spreadCheckSchema,
  tradePlanSchema,
  universeInfoSchema,
} from './contracts';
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
  replayStudy(signal: AbortSignal) {
    return apiRequest('/api/v1/scanner/scans/replay-study', replayStudySchema, { signal });
  },
  history() {
    return apiRequest('/api/v1/scanner/scans/history', scanHistorySchema);
  },
  get(id: string): Promise<ScanJob> {
    return apiRequest(`/api/v1/scanner/scans/${encodeURIComponent(id)}`, scanJobSchema);
  },
  brokerEligibility(id: string, signal: AbortSignal) {
    return apiRequest(
      `/api/v1/scanner/scans/${encodeURIComponent(id)}/broker-eligibility`,
      brokerCheckSchema,
      { signal },
    );
  },
  spreads(id: string, signal: AbortSignal) {
    return apiRequest(
      `/api/v1/scanner/scans/${encodeURIComponent(id)}/spreads`,
      spreadCheckSchema,
      { signal },
    );
  },
  plan(id: string, rank: number) {
    return apiRequest(
      `/api/v1/scanner/scans/${encodeURIComponent(id)}/plans/${rank}`,
      tradePlanSchema,
    );
  },
};
