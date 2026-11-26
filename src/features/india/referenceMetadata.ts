import { z } from 'zod';

const categoryName = z.enum([
  'lotSizes',
  'settlement',
  'fees',
  'expiryInstants',
  'tickSize',
  'corporateActions',
]);

export const referenceMetadataSchema = z.object({
  schemaVersion: z.literal('india-reference-metadata-v1'),
  checkedAt: z.string().datetime({ offset: true }),
  documentStatus: z.enum(['missing', 'invalid', 'unverified', 'stale', 'current']),
  documentVersion: z.string().nullable(),
  reviewNote: z.string().nullable().optional(),
  validUntil: z.string().datetime({ offset: true }).nullable().optional(),
  categories: z.array(
    z.object({
      name: categoryName,
      state: z.enum(['available', 'partial', 'unavailable', 'stale', 'unverified']),
      entries: z.number(),
      detail: z.string(),
      grades: z.array(z.string()).optional(),
    }),
  ),
  lotSizeCheck: z
    .object({
      checked: z.number(),
      matched: z.number(),
      mismatched: z.number(),
      unchecked: z.number(),
      mismatches: z.array(
        z.object({
          tradingSymbol: z.string(),
          catalogueLotSize: z.number(),
          sourcedLotSize: z.number(),
          contractMonth: z.string(),
        }),
      ),
    })
    .nullable(),
  expiryCheck: z
    .object({
      distinctExpiries: z.number(),
      withSourcedInstant: z.number(),
      derivedFromCalendar: z.number().optional(),
      withoutSourcedInstant: z.array(z.string()),
      nonTradingExpiryDates: z.array(z.string()).optional(),
    })
    .nullable(),
  tickCheck: z
    .array(
      z.object({
        instrument: z.enum(['future', 'option']),
        rawValues: z.array(z.string()),
        exchangeTickInr: z.string().nullable(),
        reading: z.enum(['matches_rupees', 'matches_paise', 'matches_neither', 'no_rule']),
        sourceUrl: z.string().nullable(),
      }),
    )
    .optional(),
  tickSizeUnit: z.literal('unverified'),
  fees: z
    .array(
      z.object({
        code: z.string(),
        description: z.string(),
        basis: z.string(),
        side: z.string(),
        instrument: z.string(),
        unit: z.string(),
        rate: z.string(),
        appliesTo: z.array(z.string()),
        grade: z.string(),
        sourceUrl: z.string(),
        effectiveFrom: z.string(),
      }),
    )
    .optional(),
  conflicts: z
    .array(z.object({ topic: z.string(), detail: z.string(), sources: z.array(z.string()) }))
    .optional(),
  warnings: z.array(z.string()),
});

export type ReferenceMetadata = z.infer<typeof referenceMetadataSchema>;
