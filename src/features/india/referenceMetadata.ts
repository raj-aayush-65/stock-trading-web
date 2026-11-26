import { z } from 'zod';

export const referenceMetadataSchema = z.object({
  schemaVersion: z.literal('india-reference-metadata-v1'),
  checkedAt: z.string().datetime({ offset: true }),
  documentStatus: z.enum(['missing', 'invalid', 'unverified', 'stale', 'current']),
  documentVersion: z.string().nullable(),
  categories: z.array(
    z.object({
      name: z.enum(['lotSizes', 'settlement', 'fees', 'expiryInstants', 'corporateActions']),
      state: z.enum(['available', 'partial', 'unavailable', 'stale', 'unverified']),
      entries: z.number(),
      detail: z.string(),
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
      withoutSourcedInstant: z.array(z.string()),
    })
    .nullable(),
  tickSizeUnit: z.literal('unverified'),
  warnings: z.array(z.string()),
});

export type ReferenceMetadata = z.infer<typeof referenceMetadataSchema>;
