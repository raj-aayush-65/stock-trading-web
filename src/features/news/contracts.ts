import { z } from 'zod';

const filingSchema = z.object({
  accessionNumber: z.string(),
  filingDate: z.string().datetime({ offset: true }).nullable().optional(),
  reportDate: z.string().nullable().optional(),
  form: z.string(),
  description: z.string(),
  reportsResults: z.boolean().optional(),
  documentUrl: z.string().url(),
  source: z.string(),
});

export const filingsResponseSchema = z.object({
  symbol: z.string(),
  cik: z.string().nullable().optional(),
  filings: z.array(filingSchema),
  retrievedAt: z.string().datetime({ offset: true }),
  source: z.string(),
  warnings: z.array(z.string()),
});

export const newsResponseSchema = z.object({
  symbol: z.string(),
  items: z.array(
    z.object({
      headline: z.string(),
      source: z.string(),
      publishedAt: z.string().datetime({ offset: true }).nullable().optional(),
      url: z.string().nullable().optional(),
      summary: z.string().nullable().optional(),
    }),
  ),
  retrievedAt: z.string().datetime({ offset: true }),
  provider: z.string(),
  configured: z.boolean(),
  warnings: z.array(z.string()),
});
