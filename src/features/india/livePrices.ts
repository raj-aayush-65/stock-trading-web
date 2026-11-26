import { z } from 'zod';

const timestamp = z.string().datetime({ offset: true });
export const livePriceSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('heartbeat') }),
  z.object({ type: z.literal('ended'), reason: z.literal('session_expired') }),
  z.object({
    type: z.literal('status'),
    state: z.enum(['idle', 'connecting', 'live', 'stale', 'reconnecting', 'failed', 'rejected']),
    message: z.string(),
    dropped: z.number().int().nonnegative(),
    at: timestamp,
  }),
  z.object({
    type: z.literal('tick'),
    contractId: z.string(),
    lastPrice: z.string().regex(/^\d+(\.\d+)?$/),
    sourceTime: timestamp.nullable(),
    receivedAt: timestamp,
    delayStatus: z.literal('unknown'),
    provider: z.literal('indstocks'),
    dropped: z.number().int().nonnegative(),
  }),
]);
export type LivePriceEvent = z.infer<typeof livePriceSchema>;
export type LiveTick = Extract<LivePriceEvent, { type: 'tick' }>;

export function tickAge(tick: LiveTick | undefined, now: number): string {
  if (!tick) return 'Waiting for a price.';
  if (now - Date.parse(tick.receivedAt) > 30_000) return 'No recent update. This price may be old.';
  if (!tick.sourceTime) return 'Update received. The price time is missing.';
  const age = now - Date.parse(tick.sourceTime);
  if (age < -60_000 || age > 30_000) return 'The price time is old or cannot be checked.';
  return 'Recent update. The feed delay is not confirmed.';
}
