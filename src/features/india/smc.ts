/**
 * SMC analysis contracts and API client.
 *
 * All Decimal fields arrive as strings from the backend.
 * No win rate or guarantee is stated. Index-point risk does not equal
 * option-premium risk; model the contract before sizing.
 */

import { z } from 'zod';
import { apiRequest } from '@/lib/apiClient';

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const gateSchema = z.object({
  name: z.string(),
  passed: z.boolean(),
  detail: z.string(),
});

const obZoneSchema = z.object({
  candleIndex: z.number(),
  low: z.string(),
  high: z.string(),
  mid: z.string(),
  kind: z.enum(['bullish', 'bearish']),
});

const candlestickPatternSchema = z.object({
  name: z.string(),
  direction: z.enum(['bullish', 'bearish', 'neutral']),
  candleIndex: z.number(),
  detail: z.string(),
});

const chartPatternSchema = z.object({
  name: z.string(),
  direction: z.enum(['bullish', 'bearish', 'neutral']),
  detail: z.string(),
  level: z.string(),
});

const confluenceScoreSchema = z.object({
  candlestickPatterns: z.array(candlestickPatternSchema),
  chartPatterns: z.array(chartPatternSchema),
  confirmingCount: z.number(),
  conflictingCount: z.number(),
  neutralCount: z.number(),
  scoreLabel: z.enum(['none', 'weak', 'moderate', 'strong']),
  summary: z.string(),
  confluenceNote: z.string(),
});

const smcSetupSchema = z.object({
  setupType: z.enum([
    'bullish_continuation',
    'bearish_continuation',
    'bullish_reversal',
    'bearish_reversal',
  ]),
  smcVersion: z.string(),
  htfBias: z.enum(['bullish', 'bearish']),

  bosLevel: z.string(),
  bosCandleIndex: z.number(),
  displacementAtr: z.string(),
  atr: z.string(),

  idmLevel: z.string(),
  idmCandleIndex: z.number(),

  obZone: obZoneSchema,

  entryNote: z.string(),
  entryReference: z.string(),

  stopLevel: z.string(),
  stopNote: z.string(),

  targetLevel: z.string(),
  targetNote: z.string(),

  riskPoints: z.string(),
  rewardPoints: z.string(),
  plannedR: z.string(),

  gates: z.array(gateSchema),
  warnings: z.array(z.string()),
  confluenceScore: confluenceScoreSchema,
  disclaimer: z.string(),
  sebiNote: z.string(),
});

export const smcAnalysisSchema = z.object({
  schemaVersion: z.literal('india-smc-v1'),
  smcVersion: z.string(),
  candleCount: z.number(),
  interval: z.string(),
  setups: z.array(smcSetupSchema),
  noTradeReasons: z.array(z.string()),
  gatesSummary: z.array(gateSchema),
  atr: z.string().nullable(),
  warnings: z.array(z.string()),
});

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SmcGate = z.infer<typeof gateSchema>;
export type SmcObZone = z.infer<typeof obZoneSchema>;
export type SmcCandlestickPattern = z.infer<typeof candlestickPatternSchema>;
export type SmcChartPattern = z.infer<typeof chartPatternSchema>;
export type SmcConfluenceScore = z.infer<typeof confluenceScoreSchema>;
export type SmcSetup = z.infer<typeof smcSetupSchema>;
export type SmcAnalysis = z.infer<typeof smcAnalysisSchema>;

// ---------------------------------------------------------------------------
// Request shape (must match CandleIn / SmcRequest on the backend)
// ---------------------------------------------------------------------------

export interface SmcCandleIn {
  index: number;
  open: string;
  high: string;
  low: string;
  close: string;
}

export interface SmcRequest {
  candles: SmcCandleIn[];
  interval: '1minute' | '5minute' | '15minute' | '60minute' | '1day';
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

export function runSmcAnalysis(request: SmcRequest): Promise<SmcAnalysis> {
  return apiRequest('/api/v1/india/fo/smc/analyse', smcAnalysisSchema, {
    method: 'POST',
    body: request,
  });
}
