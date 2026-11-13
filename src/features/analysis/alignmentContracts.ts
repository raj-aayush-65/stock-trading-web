import { z } from 'zod';
import { provenanceSchema } from '@/features/market/contracts';

const decimal = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/)
  .nullable();
export const alignmentSchema = z.object({
  symbol: z.string(),
  version: z.literal('alignment-v1'),
  status: z.enum(['aligned', 'mixed', 'insufficient_data']),
  evaluatedAt: z.string().datetime({ offset: true }),
  frames: z
    .array(
      z.object({
        timeframe: z.enum(['1day', '1h', '15min']),
        status: z.enum(['aligned', 'not_aligned', 'unavailable', 'blocked', 'warming_up']),
        maximumAgeHours: z.number().int().positive(),
        barsUsed: z.number().int().nonnegative(),
        analysisAsOf: z.string().datetime({ offset: true }).nullable(),
        close: decimal,
        sma20: decimal,
        sma50: decimal,
        closeAboveSma20: z.boolean().nullable(),
        sma20AboveSma50: z.boolean().nullable(),
        provenance: provenanceSchema.nullable(),
        reasons: z.array(z.string()),
        warnings: z.array(z.string()),
      }),
    )
    .length(3)
    .refine((frames) => new Set(frames.map((frame) => frame.timeframe)).size === 3),
  reasons: z.array(z.string()),
  warnings: z.array(z.string()),
});
