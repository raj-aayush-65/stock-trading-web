import { z } from 'zod';

const sourceSchema = z.object({
  label: z.string(),
  url: z.string().url(),
  grade: z.enum(['primary', 'secondary']),
  retrievedAt: z.string().datetime({ offset: true }),
});

export const indiaSessionsSchema = z.object({
  schemaVersion: z.literal('india-sessions-v1'),
  checkedAt: z.string().datetime({ offset: true }),
  indiaTime: z.string().datetime({ offset: true }),
  persistence: z.enum(['disabled', 'available', 'unavailable']),
  warnings: z.array(z.string()),
  sessions: z.array(
    z.object({
      exchange: z.enum(['NSE', 'BSE']),
      state: z.enum(['open', 'closed', 'holiday', 'interruption', 'unknown']),
      sessionDate: z.string().date(),
      reason: z.string(),
      version: z.string().nullable(),
      sourceUrl: z.string().url().nullable(),
      sourceAsOf: z.string().datetime({ offset: true }).nullable(),
      validUntil: z.string().datetime({ offset: true }).nullable(),
      calendarStatus: z.enum(['current', 'stale', 'unverified']).nullable(),
      opens: z.string().nullable(),
      closes: z.string().nullable(),
      message: z.string().nullable().optional(),
      closesAt: z.string().datetime({ offset: true }).nullable().optional(),
      nextOpensAt: z.string().datetime({ offset: true }).nullable().optional(),
      effectiveTo: z.string().date().nullable().optional(),
      basis: z.literal('published_schedule').optional(),
      sources: z.array(sourceSchema).optional(),
    }),
  ),
});

export type IndiaSessions = z.infer<typeof indiaSessionsSchema>;
export type IndiaSession = IndiaSessions['sessions'][number];
