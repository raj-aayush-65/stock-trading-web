import { z } from 'zod';

const time = z.string().datetime({ offset: true });
const price = z.string().regex(/^\d+(\.\d+)?$/);
const contract = z.object({
  contractId: z.string(),
  tradingSymbol: z.string(),
  expiry: z.string().date(),
  kind: z.enum(['future', 'call', 'put']),
  strike: price.nullable(),
});
export const historyContractsSchema = z.object({
  items: z.array(contract).max(100),
  page: z.number().int(),
  total: z.number().int(),
  sourceUrl: z.string().url(),
  retrievedAt: time,
});
export const historySchema = z.object({
  schemaVersion: z.literal('india-history-v1'),
  contract,
  interval: z.enum(['1minute', '5minute', '15minute', '60minute', '1day']),
  requestedStart: time,
  requestedEnd: time,
  candles: z
    .array(
      z.object({
        time,
        open: price,
        high: price,
        low: price,
        close: price,
        volume: z.number().int().nonnegative(),
      }),
    )
    .max(10000),
  windows: z
    .array(
      z.object({
        start: time,
        end: time,
        sourceUrl: z.string().url(),
        receivedAt: time,
        returnedRows: z.number().int(),
        acceptedRows: z.number().int(),
        rejectedRows: z.number().int(),
        missingInstrument: z.boolean(),
      }),
    )
    .max(2),
  status: z.enum(['returned', 'partial', 'empty']),
  duplicateRows: z.number().int(),
  rejectedRows: z.number().int(),
  conflictingTimestamps: z.number().int(),
  observedGaps: z.number().int(),
  completeness: z.literal('unverified'),
  persisted: z.literal(false),
  provider: z.literal('indstocks'),
  timestampUnit: z.literal('epoch_seconds_UTC'),
  priceUnit: z.literal('INR per index point'),
  contentHash: z.string(),
  warnings: z.array(z.string()),
});
export type HistoryView = z.infer<typeof historySchema>;
export interface HistoryRequest {
  contractId: string;
  interval: HistoryView['interval'];
  start: string;
  end: string;
}

export function saveHistory(data: HistoryView): void {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `nifty-history-${data.contentHash.slice(0, 12)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
