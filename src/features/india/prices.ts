import { z } from 'zod';

const decimal = z.string().nullable().optional();
const flag = z.enum(['no_quote', 'one_sided', 'crossed', 'wide']);

const provenanceSchema = z.object({
  provider: z.literal('indstocks'),
  endpoint: z.string(),
  receivedAt: z.string().datetime({ offset: true }),
  sourceTime: z.string().datetime({ offset: true }).nullable().optional(),
  sourceTimeNote: z.string(),
  delayStatus: z.enum(['unknown', 'delayed', 'real_time']),
  sessionAtReceipt: z.enum(['open', 'closed', 'holiday', 'interruption', 'unknown']),
  freshForSeconds: z.number(),
  cached: z.boolean(),
});

const legSchema = z.object({
  securityId: z.string(),
  tradingSymbol: z.string(),
  contractId: z.string().nullable().optional(),
  lastPrice: decimal,
  previousClose: decimal,
  change: decimal,
  oi: z.number().nullable().optional(),
  previousOi: z.number().nullable().optional(),
  oiChange: z.number().nullable().optional(),
  volume: z.number().nullable().optional(),
  bid: decimal,
  bidQty: z.number().nullable().optional(),
  ask: decimal,
  askQty: z.number().nullable().optional(),
  spread: decimal,
  flags: z.array(flag),
  ivPercent: decimal,
  greeks: z
    .object({ delta: decimal, gamma: decimal, theta: decimal, vega: decimal })
    .nullable()
    .optional(),
});

export const chainSchema = z.object({
  schemaVersion: z.literal('india-chain-v1'),
  underlying: z.string(),
  underlyingLastPrice: decimal,
  expiry: z.string().date(),
  strikeCount: z.number(),
  rows: z.array(
    z.object({
      strike: z.string(),
      call: legSchema.nullable().optional(),
      put: legSchema.nullable().optional(),
    }),
  ),
  lotSize: z.number().nullable(),
  priceUnit: z.literal('INR per index point'),
  ivUnit: z.literal('percent'),
  greeksSource: z.literal('provider'),
  greeksNote: z.string(),
  oiNote: z.string(),
  provenance: provenanceSchema,
  warnings: z.array(z.string()),
});

export const expiriesSchema = z.object({
  schemaVersion: z.literal('india-expiries-v1'),
  underlying: z.string(),
  expiries: z.array(
    z.object({ expiry: z.string().date(), hasFuture: z.boolean(), optionCount: z.number() }),
  ),
  catalogueStatus: z.string(),
  catalogueRetrievedAt: z.string().datetime({ offset: true }),
});

export const quotesSchema = z.object({
  schemaVersion: z.literal('india-quotes-v1'),
  items: z.array(
    z.object({
      contractId: z.string(),
      tradingSymbol: z.string(),
      kind: z.enum(['future', 'call', 'put']),
      expiry: z.string().date(),
      strike: decimal,
      lastPrice: decimal,
      previousClose: decimal,
      change: decimal,
      dayOpen: decimal,
      dayHigh: decimal,
      dayLow: decimal,
      volume: z.number().nullable().optional(),
      openInterest: z.number().nullable().optional(),
      bid: decimal,
      ask: decimal,
      flags: z.array(flag),
      upperCircuit: decimal,
      lowerCircuit: decimal,
    }),
  ),
  missing: z.array(z.string()),
  priceUnit: z.literal('INR per index point'),
  provenance: provenanceSchema,
  warnings: z.array(z.string()),
});

export type ChainView = z.infer<typeof chainSchema>;
export type ChainLeg = z.infer<typeof legSchema>;
export type ExpiriesView = z.infer<typeof expiriesSchema>;
export type QuotesView = z.infer<typeof quotesSchema>;
export type Provenance = z.infer<typeof provenanceSchema>;
