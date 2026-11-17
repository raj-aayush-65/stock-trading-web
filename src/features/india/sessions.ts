import { z } from 'zod';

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
    }),
  ),
});

export type IndiaSessions = z.infer<typeof indiaSessionsSchema>;
