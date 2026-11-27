import { z } from 'zod';
import { provenanceSchema } from '@/features/market/contracts';
const numeric = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/)
  .nullable();
const bound = (max: number, min = 0) =>
  z
    .string()
    .regex(/^\d+$/, 'Enter a whole number.')
    .refine(
      (value) => Number(value) >= min && Number(value) <= max,
      `Enter a value from ${min} to ${max}.`,
    );
export const screenInputSchema = z.object({
  benchmark: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z0-9.-]+$/, 'Use a stock or ETF symbol.'),
  minimumAverageVolume: bound(10000000000),
  minimumAverageTradedValue: bound(1000000000000),
  maximumAgeHours: bound(720, 1),
});
export type ScreenInput = z.infer<typeof screenInputSchema>;
export const screenInputForSymbol = (symbol: string, message: string) =>
  screenInputSchema.refine(({ benchmark }) => benchmark.toUpperCase() !== symbol.toUpperCase(), {
    path: ['benchmark'],
    message,
  });
export const screenResponseSchema = z.object({
  symbol: z.string(),
  benchmark: z.string(),
  version: z.string(),
  status: z.enum(['passes_filters', 'fails_filters', 'insufficient_data']),
  filters: z.object({
    minimumAverageVolume: z.number(),
    minimumAverageTradedValue: z.number(),
    maximumAgeHours: z.number(),
  }),
  evaluatedAt: z.string().datetime({ offset: true }),
  windowStart: z.string().datetime({ offset: true }).nullable(),
  windowEnd: z.string().datetime({ offset: true }).nullable(),
  instrumentReturnPercent: numeric,
  benchmarkReturnPercent: numeric,
  excessReturnPercentagePoints: numeric,
  averageVolume: numeric,
  averageTradedValue: numeric,
  relativeVolume: numeric,
  reasons: z.array(z.string()),
  warnings: z.array(z.string()),
  provenance: provenanceSchema,
  benchmarkProvenance: provenanceSchema.nullable(),
});
export type ScreenResult = z.infer<typeof screenResponseSchema>;
