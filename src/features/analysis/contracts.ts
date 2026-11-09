import { z } from 'zod';
import { provenanceSchema } from '@/features/market/contracts';

export const analysisSchema = z.object({
  symbol: z.string(),
  timeframe: z.string(),
  version: z.string(),
  status: z.enum(['available', 'insufficient_history', 'blocked']),
  barsUsed: z.number().int().nonnegative(),
  analysisAsOf: z.string().datetime({ offset: true }).nullable(),
  indicators: z.array(
    z.object({
      name: z.enum([
        'sma20',
        'sma50',
        'ema20',
        'rsi14',
        'atr14',
        'macd',
        'macdSignal',
        'macdHistogram',
        'bollingerMiddle',
        'bollingerUpper',
        'bollingerLower',
      ]),
      value: z
        .string()
        .regex(/^-?\d+(\.\d+)?$/)
        .nullable(),
      requiredBars: z.number().int().positive(),
    }),
  ),
  warnings: z.array(z.string()),
  provenance: provenanceSchema,
});
