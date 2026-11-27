import { z } from 'zod';
import { apiRequest } from '@/lib/apiClient';

const price = z.string().regex(/^\d+(\.\d+)?$/);
const tradeFields = z.object({
  symbol: z.string(),
  shares: price,
  entryPrice: price,
  exitPrice: price,
  fees: price,
  entryDate: z.string().date(),
  exitDate: z.string().date(),
  planStop: price.nullable(),
  planTarget: price.nullable(),
});
const record = tradeFields.extend({
  id: z.string(),
  recordedAt: z.string().datetime({ offset: true }),
  planScanId: z.string().nullish(),
  planRank: z.number().int().positive().nullish(),
  planEntry: price.nullish(),
  netPnl: z.string().regex(/^-?\d+\.\d{2}$/),
});
export type JournalDraft = z.infer<typeof tradeFields> & { planScanId?: string; planRank?: number };
const endpoint = '/api/v1/us-journal';

export const journalApi = {
  recent: (signal: AbortSignal) => apiRequest(endpoint, z.array(record), { signal }),
  record: (body: JournalDraft & { requestId: string }) =>
    apiRequest(endpoint, record, { method: 'POST', body }),
};
