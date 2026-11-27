import { z } from 'zod';
import { provenanceSchema } from '@/features/market/contracts';

const conditionSchema = z.object({ name: z.string(), met: z.boolean(), detail: z.string() });
const scenarioSchema = z.object({ label: z.string(), price: z.string(), rMultiple: z.string() });
const dollarPrice = z.string().regex(/^-?\d+(\.\d+)?$/);
const observationTime = z.string().datetime({ offset: true }).nullable();

const replayResultSchema = z.object({
  target: dollarPrice,
  outcome: z.enum([
    'waiting_for_open',
    'open',
    'skipped',
    'stop',
    'target',
    'time_exit',
    'ambiguous',
  ]),
  entryAt: observationTime,
  entryPrice: dollarPrice.nullable(),
  outcomeAt: observationTime,
  exitPrice: dollarPrice.nullable(),
  grossPerShare: dollarPrice.nullable(),
  reason: z.string(),
});

export type ReplayResult = z.infer<typeof replayResultSchema>;

export const tradePlanSchema = z.object({
  symbol: z.string(),
  timeframe: z.literal('1day'),
  status: z.enum(['waiting', 'triggered', 'invalidated', 'unavailable']),
  referenceAt: z.string().datetime({ offset: true }).nullable(),
  observationAt: z.string().datetime({ offset: true }).nullable(),
  entryLevel: dollarPrice,
  stopLevel: dollarPrice,
  targets: z.array(scenarioSchema.extend({ price: dollarPrice })),
  timeExitSessions: z.number().int().positive(),
  exampleExitDate: z.string().date().nullable(),
  reason: z.string(),
  provenance: provenanceSchema.nullable(),
  replay: z.array(replayResultSchema).optional(),
  sessionEntry: z
    .object({
      status: z.enum([
        'closed',
        'waiting',
        'in_range',
        'above_range',
        'invalidated',
        'unavailable',
      ]),
      reason: z.string(),
      maximumEntry: dollarPrice,
      observedClose: dollarPrice.nullable(),
      closedAt: observationTime,
      quoteCheck: z
        .object({
          status: z.enum(['in_range', 'below_range', 'above_range', 'unavailable']),
          reason: z.string(),
          observedAt: observationTime,
          bid: dollarPrice.nullable(),
          ask: dollarPrice.nullable(),
          spread: dollarPrice.nullable(),
        })
        .nullish(),
      provenance: provenanceSchema.nullable(),
    })
    .nullish(),
});

export const brokerCheckSchema = z.object({
  status: z.enum(['ready', 'credentials_required', 'access_unavailable', 'unavailable']),
  retrievedAt: observationTime,
  rows: z.array(
    z.object({
      symbol: z.string(),
      scanRank: z.number().int().positive(),
      status: z.enum(['tradable', 'restricted', 'not_found', 'ambiguous', 'unverified']),
      instrument: z
        .object({
          tradeStatus: z.string(),
          tradable: z.boolean(),
          fractional: z.boolean(),
          extendedHours: z.boolean(),
          extendedFractional: z.boolean(),
        })
        .nullable(),
    }),
  ),
});

export const spreadCheckSchema = z.object({
  marketOpen: z.boolean(),
  rows: z.array(
    z.object({
      symbol: z.string(),
      scanRank: z.number().int().positive(),
      averageTradedValue: dollarPrice.nullable(),
      spreadBps: dollarPrice.nullable(),
      observedAt: observationTime,
    }),
  ),
});

export const replayStudySchema = z.object({
  scannedSnapshots: z.number().int().nonnegative(),
  matches: z.array(
    z.object({
      symbol: z.string(),
      scanId: z.string(),
      scanAt: z.string().datetime({ offset: true }),
      status: z.enum(['closed', 'pending', 'unavailable', 'ambiguous', 'skipped']),
      reason: z.string(),
      replay: replayResultSchema.nullable(),
    }),
  ),
});

export const scanHistorySchema = z.array(
  z.object({
    id: z.string(),
    startedAt: z.string().datetime({ offset: true }),
    status: z.enum(['completed', 'failed']),
    matches: z.number().int().nonnegative(),
  }),
);

export const setupSchema = z.object({
  strategy: z.enum(['trend_pullback', 'breakout', 'confirmed_recovery']),
  strategyVersion: z.string(),
  conditionsMet: z.number(),
  conditionsTotal: z.number(),
  conditions: z.array(conditionSchema),
  referencePrice: z.string(),
  entryLevel: z.string(),
  entryTrigger: z.string(),
  invalidationLevel: z.string(),
  riskPerShare: z.string(),
  scenarioLevels: z.array(scenarioSchema),
  holdingHorizon: z.string(),
  estimatedCosts: z.string().nullable().optional(),
  missingInputs: z.array(z.string()),
  notes: z.array(z.string()),
});

export const symbolEvaluationSchema = z.object({
  symbol: z.string(),
  assetClass: z.enum(['stock', 'etf']),
  status: z.enum(['evaluated', 'excluded']),
  reasons: z.array(z.string()),
  passesLiquidity: z.boolean(),
  averageVolume: z.string().nullable().optional(),
  averageTradedValue: z.string().nullable().optional(),
  relativeVolume: z.string().nullable().optional(),
  instrumentReturnPercent: z.string().nullable().optional(),
  excessReturnPercentagePoints: z.string().nullable().optional(),
  setups: z.array(setupSchema),
  provenance: provenanceSchema.nullable().optional(),
  evaluatedAt: z.string().datetime({ offset: true }),
});

export const rankedSetupSchema = z.object({
  rank: z.number(),
  symbol: z.string(),
  assetClass: z.enum(['stock', 'etf']),
  excessReturnPercentagePoints: z.string().nullable().optional(),
  setup: setupSchema,
  provenance: provenanceSchema.nullable().optional(),
});

export const universeInfoSchema = z.object({
  configured: z.boolean(),
  version: z.string().nullable().optional(),
  asOf: z.string().nullable().optional(),
  source: z.string().nullable().optional(),
  stockCount: z.number(),
  etfCount: z.number(),
  error: z.string().nullable().optional(),
});

export const scanJobSchema = z.object({
  id: z.string(),
  status: z.enum(['running', 'completed', 'failed']),
  universe: universeInfoSchema,
  benchmark: z.string(),
  strategyVersion: z.string(),
  startedAt: z.string().datetime({ offset: true }),
  finishedAt: z.string().datetime({ offset: true }).nullable().optional(),
  total: z.number(),
  attempted: z.number(),
  evaluated: z.number(),
  excluded: z.number(),
  unavailable: z.number(),
  skippedBudget: z.number(),
  stoppedEarly: z.boolean(),
  shortlist: z.array(symbolEvaluationSchema),
  setups: z.array(rankedSetupSchema),
  warnings: z.array(z.string()),
  error: z.string().nullable().optional(),
});
