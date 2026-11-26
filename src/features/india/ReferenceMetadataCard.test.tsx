import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { indiaApi } from './api';
import { referenceMetadataSchema, type ReferenceMetadata } from './referenceMetadata';
import { ReferenceMetadataCard } from './ReferenceMetadataCard';

vi.mock('./api', () => ({ indiaApi: { referenceMetadata: vi.fn() } }));

const unavailable = (name: ReferenceMetadata['categories'][number]['name']) => ({
  name,
  state: 'unavailable' as const,
  entries: 0,
  detail: 'No reference-metadata file is configured.',
});

const body: ReferenceMetadata = {
  schemaVersion: 'india-reference-metadata-v1',
  checkedAt: '2026-11-17T06:00:00Z',
  documentStatus: 'missing',
  documentVersion: null,
  categories: (
    ['lotSizes', 'settlement', 'fees', 'expiryInstants', 'corporateActions'] as const
  ).map(unavailable),
  lotSizeCheck: null,
  expiryCheck: null,
  tickSizeUnit: 'unverified',
  warnings: ['Tick size units remain unverified.'],
};

beforeEach(() => vi.resetAllMocks());

it('shows a skeleton, then every category as unavailable when no file exists', async () => {
  vi.mocked(indiaApi.referenceMetadata).mockResolvedValue(body);
  renderWithApp(<ReferenceMetadataCard />);
  expect(screen.getByLabelText('Loading reference checks')).toBeInTheDocument();
  expect(await screen.findByText('No reference file is configured.')).toBeInTheDocument();
  expect(screen.getAllByText('Unavailable')).toHaveLength(5);
  expect(screen.getByText('Exact expiry time')).toBeInTheDocument();
  expect(screen.getByText('Tick size units remain unverified.')).toBeInTheDocument();
});

it('lists lot-size mismatches without changing anything', async () => {
  vi.mocked(indiaApi.referenceMetadata).mockResolvedValue({
    ...body,
    documentStatus: 'current',
    documentVersion: 'synthetic-1',
    lotSizeCheck: {
      checked: 1,
      matched: 0,
      mismatched: 1,
      unchecked: 0,
      mismatches: [
        {
          tradingSymbol: 'NIFTY-Nov2026-FUT',
          catalogueLotSize: 75,
          sourcedLotSize: 65,
          contractMonth: '2026-11',
        },
      ],
    },
  });
  renderWithApp(<ReferenceMetadataCard />);
  expect(await screen.findByText(/The reference file is reviewed and current/)).toBeInTheDocument();
  expect(screen.getByText(/Nothing was changed/)).toBeInTheDocument();
  expect(screen.getByText(/NIFTY-Nov2026-FUT: 75 vs 65/)).toBeInTheDocument();
});

it('reports a failed request and retries', async () => {
  vi.mocked(indiaApi.referenceMetadata)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue(body);
  renderWithApp(<ReferenceMetadataCard />);
  expect(await screen.findByText('Reference checks could not be loaded.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('No reference file is configured.')).toBeInTheDocument();
});

it('validates the response contract', () => {
  expect(referenceMetadataSchema.parse(body)).toEqual(body);
  expect(referenceMetadataSchema.safeParse({ ...body, tickSizeUnit: 'paise' }).success).toBe(false);
  expect(referenceMetadataSchema.safeParse({ ...body, documentStatus: 'ok' }).success).toBe(false);
});
