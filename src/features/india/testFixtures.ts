import { indiaSessionsSchema, type IndiaSessions } from './sessions';

/** Synthetic sessions response shared by India feature tests. */
export function sessionsBody(over: Partial<IndiaSessions['sessions'][number]> = {}): IndiaSessions {
  return indiaSessionsSchema.parse({
    schemaVersion: 'india-sessions-v1',
    checkedAt: '2026-12-01T04:30:00Z',
    indiaTime: '2026-12-01T10:00:00+05:30',
    persistence: 'disabled',
    warnings: [],
    sessions: [
      {
        exchange: 'NSE',
        state: 'open',
        sessionDate: '2026-12-01',
        reason: 'The sourced session window is open.',
        version: 'nse-fo-synthetic',
        sourceUrl: 'https://example.com/calendar',
        sourceAsOf: '2026-11-26T00:00:00Z',
        validUntil: '2026-12-26T00:00:00Z',
        calendarStatus: 'current',
        opens: '09:15:00',
        closes: '15:40:00',
        message: 'Trading is scheduled to be open. It closes at 15:40 IST.',
        closesAt: '2026-12-01T10:10:00Z',
        nextOpensAt: '2026-12-02T03:45:00Z',
        effectiveTo: '2026-12-31',
        basis: 'published_schedule',
        sources: [
          {
            label: 'Synthetic primary source',
            url: 'https://example.com/holidays',
            grade: 'primary',
            retrievedAt: '2026-11-26T00:00:00Z',
          },
        ],
        ...over,
      },
    ],
  });
}
