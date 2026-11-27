import { z } from 'zod';
import { provenanceSchema } from '@/features/market/contracts';
import { apiRequest } from '@/lib/apiClient';

const amount = z.string().regex(/^-?\d+(\.\d+)?$/);
const timestamp = z.string().datetime({ offset: true });
const position = z.object({
  id: z.string(),
  symbol: z.string(),
  shares: z.number().int().positive(),
  entryPrice: amount,
  stopPrice: amount,
  targetPrice: amount,
  stopRisk: amount,
  openedAt: timestamp,
  entryQuoteAt: timestamp.nullish(),
  autoExit: z.boolean().optional(),
  exitQuoteAt: timestamp.nullish(),
  exitTrigger: z.enum(['stop', 'target', 'time']).nullish(),
  exitPrice: amount.nullable(),
  netPnl: amount.nullable(),
  closedAt: timestamp.nullable(),
});
const exitCheck = z.object({
  status: z.enum(['hold', 'stop', 'target', 'time', 'unavailable']),
  reason: z.string(),
  timeExitAt: timestamp.nullable(),
  observedAt: timestamp.nullable(),
  bid: amount.nullable(),
  provenance: provenanceSchema.nullable(),
});
const portfolio = z.object({
  availableCash: amount.nullable(),
  openRisk: amount,
  realizedPnl: amount,
  positions: z.array(position),
});
export type PaperPosition = z.infer<typeof position>;

type OpenPosition = {
  requestId: string;
  symbol: string;
  shares: number;
  entryPrice: string;
  stopPrice: string;
  targetPrice: string;
  fees: string;
};
const endpoint = '/api/v1/us-paper';

export const paperApi = {
  read: (signal: AbortSignal, offset: number) =>
    apiRequest(endpoint + '?offset=' + offset, portfolio, { signal }),
  open: (body: OpenPosition) =>
    apiRequest(`${endpoint}/positions`, position, { method: 'POST', body }),
  openFromScan: (
    scanId: string,
    rank: number,
    body: Pick<OpenPosition, 'requestId' | 'shares' | 'fees'> & { maximumPrice: string },
  ) =>
    apiRequest(`${endpoint}/scans/${encodeURIComponent(scanId)}/plans/${rank}`, position, {
      method: 'POST',
      body,
    }),
  setAutoExit: (id: string, fees: string | null) =>
    apiRequest(`${endpoint}/positions/${encodeURIComponent(id)}/auto-exit`, z.undefined(), {
      method: 'PUT',
      body: { fees },
    }),
  exitCheck: (id: string, signal: AbortSignal) =>
    apiRequest(`${endpoint}/positions/${encodeURIComponent(id)}/exit-check`, exitCheck, { signal }),
  close: (id: string, body: { exitPrice: string; fees: string }) =>
    apiRequest(`${endpoint}/positions/${encodeURIComponent(id)}/close`, position, {
      method: 'PUT',
      body,
    }),
};
