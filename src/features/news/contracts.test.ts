import { filingsResponseSchema, newsResponseSchema } from './contracts';

const filings = {
  symbol: 'AAPL',
  cik: '0000320193',
  filings: [
    {
      accessionNumber: '0000320193-26-000001',
      filingDate: '2026-11-01T00:00:00Z',
      reportDate: null,
      form: '8-K',
      description: 'Current report',
      documentUrl: 'https://www.sec.gov/Archives/edgar/data/320193/1/a.htm',
      source: 'SEC EDGAR',
    },
  ],
  retrievedAt: '2026-11-09T00:00:00Z',
  source: 'SEC EDGAR',
  warnings: [],
};

it('accepts a well-formed filings payload', () => {
  expect(filingsResponseSchema.safeParse(filings).success).toBe(true);
});

it('rejects malformed filings payloads instead of rendering them', () => {
  const badUrl = { ...filings, filings: [{ ...filings.filings[0], documentUrl: 'not a url' }] };
  expect(filingsResponseSchema.safeParse(badUrl).success).toBe(false);
  expect(filingsResponseSchema.safeParse({ ...filings, retrievedAt: 'yesterday' }).success).toBe(
    false,
  );
});

it('accepts the explicit unconfigured news state', () => {
  const parsed = newsResponseSchema.safeParse({
    symbol: 'AAPL',
    items: [],
    retrievedAt: '2026-11-09T00:00:00Z',
    provider: 'none',
    configured: false,
    warnings: ['No news provider is configured.'],
  });
  expect(parsed.success).toBe(true);
});
