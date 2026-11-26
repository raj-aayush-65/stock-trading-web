import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { indiaApi } from './api';
import { referenceMetadataSchema, type ReferenceMetadata } from './referenceMetadata';
import { ReferenceMetadataCard } from './ReferenceMetadataCard';

vi.mock('./api', () => ({ indiaApi: { referenceMetadata: vi.fn() } }));

const names = [
  'lotSizes',
  'settlement',
  'fees',
  'expiryInstants',
  'tickSize',
  'corporateActions',
] as const;

const body: ReferenceMetadata = {
  schemaVersion: 'india-reference-metadata-v1',
  checkedAt: '2026-11-17T06:00:00Z',
  documentStatus: 'missing',
  documentVersion: null,
  categories: names.map((name) => ({
    name,
    state: 'unavailable' as const,
    entries: 0,
    detail: 'No reference-metadata file is configured.',
  })),
  lotSizeCheck: null,
  expiryCheck: null,
  tickSizeUnit: 'unverified',
  warnings: ['Tick size units remain unverified.'],
};

const current: ReferenceMetadata = {
  ...body,
  documentStatus: 'current',
  documentVersion: 'synthetic-2',
  reviewNote: 'Synthetic review note.',
  validUntil: '2026-12-26T00:00:00Z',
  categories: [
    { name: 'fees', state: 'available', entries: 2, detail: 'Two charges.', grades: ['broker'] },
    {
      name: 'tickSize',
      state: 'partial',
      entries: 1,
      detail: 'Unit unconfirmed.',
      grades: ['unspecified'],
    },
  ],
  lotSizeCheck: {
    checked: 1,
    matched: 0,
    mismatched: 1,
    unchecked: 0,
    mismatches: [
      {
        tradingSymbol: 'NIFTY-Dec2026-FUT',
        catalogueLotSize: 75,
        sourcedLotSize: 65,
        contractMonth: '2026-12',
      },
    ],
  },
  expiryCheck: {
    distinctExpiries: 2,
    withSourcedInstant: 1,
    derivedFromCalendar: 1,
    withoutSourcedInstant: [],
    nonTradingExpiryDates: ['2026-12-25'],
  },
  tickCheck: [
    {
      instrument: 'option',
      rawValues: ['5'],
      exchangeTickInr: '0.05',
      reading: 'matches_paise',
      sourceUrl: 'https://example.com/tick',
    },
    {
      instrument: 'future',
      rawValues: [],
      exchangeTickInr: null,
      reading: 'no_rule',
      sourceUrl: null,
    },
  ],
  fees: [
    {
      code: 'brokerage',
      description: 'Brokerage per order',
      basis: 'per_order',
      side: 'both',
      instrument: 'both',
      unit: 'inr',
      rate: '20',
      appliesTo: [],
      grade: 'broker',
      sourceUrl: 'https://example.com/pricing',
      effectiveFrom: '2026-11-26',
    },
    {
      code: 'stt',
      description: 'STT on premium',
      basis: 'option_premium_turnover',
      side: 'sell',
      instrument: 'option',
      unit: 'fraction',
      rate: '0.0015',
      appliesTo: [],
      grade: 'secondary',
      sourceUrl: 'https://example.com/stt',
      effectiveFrom: '2026-04-01',
    },
  ],
  conflicts: [
    {
      topic: 'Synthetic conflict',
      detail: 'Two sources disagree.',
      sources: ['https://example.com/a'],
    },
  ],
};

beforeEach(() => vi.resetAllMocks());

it('shows a skeleton, then every category as missing when no file exists', async () => {
  vi.mocked(indiaApi.referenceMetadata).mockResolvedValue(body);
  renderWithApp(<ReferenceMetadataCard />);
  expect(screen.getByLabelText('Loading contract rules')).toBeInTheDocument();
  expect(await screen.findByText('No reference file is set up.')).toBeInTheDocument();
  expect(screen.getAllByText('Missing')).toHaveLength(6);
  expect(screen.getByText('Price step')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Technical details' }));
  expect(await screen.findByText('Tick size units remain unverified.')).toBeVisible();
});

it('shows grades, mismatches and holiday expiries up front, details behind a toggle', async () => {
  vi.mocked(indiaApi.referenceMetadata).mockResolvedValue(current);
  renderWithApp(<ReferenceMetadataCard />);
  expect(await screen.findByText(/Checked against linked sources/)).toBeInTheDocument();
  expect(screen.getAllByText('broker’s schedule')).not.toHaveLength(0);
  expect(screen.getByText(/Nothing was changed/)).toBeInTheDocument();
  expect(screen.getByText(/NIFTY-Dec2026-FUT: 75 vs 65/)).toBeInTheDocument();
  expect(screen.getByText(/market holidays in the calendar: 2026-12-25/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Technical details' }));
  expect(await screen.findByText('Synthetic review note.')).toBeVisible();
  expect(
    screen.getByText(/Options: provider value 5, exchange step ₹0.05\. Matches if read as paise\./),
  ).toBeVisible();
  expect(
    screen.getByText(/Futures: provider value —, exchange step ₹—\. No exchange rule recorded\./),
  ).toBeVisible();
  expect(screen.getByText(/Brokerage per order: ₹20/)).toBeVisible();
  expect(screen.getByText(/STT on premium: 0.0015 × value/)).toBeVisible();
  expect(screen.getByText('Two sources disagree.')).toBeVisible();
});

it('reports a failed request and retries', async () => {
  vi.mocked(indiaApi.referenceMetadata)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue(body);
  renderWithApp(<ReferenceMetadataCard />);
  expect(await screen.findByText(/could not load the contract rules/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('No reference file is set up.')).toBeInTheDocument();
});

it('validates the response contract', () => {
  expect(referenceMetadataSchema.parse(current)).toEqual(current);
  expect(referenceMetadataSchema.safeParse({ ...body, tickSizeUnit: 'paise' }).success).toBe(false);
  expect(referenceMetadataSchema.safeParse({ ...body, documentStatus: 'ok' }).success).toBe(false);
});
