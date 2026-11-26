import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { indiaApi } from './api';
import { indiaCatalogueSchema, indiaProviderSchema } from './contracts';
import type { IndiaCatalogue, IndiaProvider } from './contracts';
import { CatalogueBrowser } from './CatalogueBrowser';

vi.mock('./useCatalogueRefresh', () => ({ useCatalogueRefresh: () => null }));

vi.mock('./api', () => ({
  indiaApi: {
    provider: vi.fn(),
    catalogue: vi.fn(),
    refresh: vi.fn(),
    refreshStatus: vi.fn(),
    refreshEvents: vi.fn(),
  },
}));

const providerBody = {
  schemaVersion: 'india-provider-v1',
  provider: 'indstocks',
  host: 'api.indstocks.com',
  readOnly: true,
  configured: true,
  status: 'configured_unverified',
  accountEntitlement: 'unverified',
  dataRights: 'unverified',
  tokenLifecycle: 'Dashboard token, documented 24-hour life.',
  capabilities: [
    {
      name: 'instrument_master',
      status: 'documented',
      detail: 'Sourced CSV master.',
      sourceUrl: 'https://api-docs.indstocks.com/instruments/',
    },
  ],
  requestsPerSecond: 5,
  requestsPerDay: 100000,
  notes: ['Dated snapshot.'],
  checkedAt: '2026-11-17T06:00:00Z',
  warnings: ['Documentation is not account entitlement.'],
};

const catalogueBody = {
  schemaVersion: 'india-catalogue-v1',
  status: 'complete',
  provider: 'indstocks',
  version: 'abc123',
  retrievedAt: '2026-11-17T06:00:00Z',
  sourceUrl: 'https://api.indstocks.com/market/instruments?source=fno',
  refreshAfter: '2026-11-17T06:05:00Z',
  nonDurable: true,
  isRefreshing: false,
  accountEntitlement: 'unverified',
  countsByExchange: { NSE: 1, BSE: 0 },
  countsByKind: { future: 0, call: 1, put: 0 },
  missingSegments: [],
  page: 1,
  pageSize: 25,
  total: 1,
  includeExpired: false,
  items: [
    {
      contractId: 'NSE:NIFTY:call:2026-11-19:25000',
      exchange: 'NSE',
      underlyingId: 'NIFTY',
      underlyingKind: 'index',
      kind: 'call',
      expiryDate: '2026-11-19',
      strike: '25000',
      lotSize: 75,
      tickSize: '0.05',
      multiplier: '1',
      currency: 'INR',
      settlement: 'unknown',
      provider: 'indstocks',
      providerInstrumentId: '102',
      tradingSymbol: 'NIFTY26NOV25000CE',
      sourceUrl: 'https://api-docs.indstocks.com/instruments/',
      retrievedAt: '2026-11-17T06:00:00Z',
      lifecycle: 'active',
      tradability: 'unverified',
      notes: [],
    },
  ],
  underlyings: [],
  quarantined: [],
  warnings: ['Contract metadata is not proof of tradability.'],
};

function provider(over: Record<string, unknown> = {}): IndiaProvider {
  return indiaProviderSchema.parse({ ...providerBody, ...over });
}

function catalogue(over: Record<string, unknown> = {}): IndiaCatalogue {
  return indiaCatalogueSchema.parse({ ...catalogueBody, ...over });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(indiaApi.provider).mockResolvedValue(provider());
  vi.mocked(indiaApi.catalogue).mockResolvedValue(catalogue());
  vi.mocked(indiaApi.refresh).mockResolvedValue(catalogue());
});

it('shows loading skeletons before the contract table', async () => {
  vi.mocked(indiaApi.catalogue).mockImplementation(
    () => new Promise((resolve) => setTimeout(() => resolve(catalogue()), 20)),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(screen.getByLabelText('Loading contract catalogue')).toBeInTheDocument();
  expect(await screen.findByText('NIFTY26NOV25000CE')).toBeInTheDocument();
});

it('shows configuration guidance when neither token nor saved catalogue is available', async () => {
  vi.mocked(indiaApi.provider).mockResolvedValue(
    provider({ configured: false, status: 'not_configured' }),
  );
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ status: 'unavailable', items: [], total: 0 }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('Connect the read-only provider')).toBeInTheDocument();
  expect(screen.getByText('Access token missing')).toBeInTheDocument();
  expect(indiaApi.catalogue).toHaveBeenCalled();
});

it('reads a saved snapshot even when a provider token is no longer configured', async () => {
  vi.mocked(indiaApi.provider).mockResolvedValue(
    provider({ configured: false, status: 'not_configured' }),
  );
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ nonDurable: false, status: 'stale' }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(screen.getByText('Saved reference snapshot; not a paper account')).toBeInTheDocument();
});

it('renders sourced contracts with lot, tick, lifecycle and unverified tradability', async () => {
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(screen.getByText('NIFTY26NOV25000CE')).toBeInTheDocument();
  expect(screen.getByText('25,000')).toBeInTheDocument();
  expect(screen.getByText('75')).toBeInTheDocument();
  expect(screen.getByText('0.05')).toBeInTheDocument();
  expect(screen.getByText('Active listing')).toBeInTheDocument();
  expect(screen.getAllByText('Tradability unverified').length).toBeGreaterThan(0);
  expect(screen.getByText(/In-memory snapshot/)).toBeInTheDocument();
  expect(
    screen.getByRole('columnheader', { name: /Tick size \(provider unit unverified\)/ }),
  ).toBeInTheDocument();
});

it('keeps provider internals collapsed until the user opens technical details', async () => {
  renderWithApp(<CatalogueBrowser />);
  await screen.findByRole('table');
  expect(screen.queryByText('Documentation is not account entitlement.')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Technical details' }));
  expect(await screen.findByText('Documentation is not account entitlement.')).toBeVisible();
  expect(screen.getByText('api.indstocks.com')).toBeVisible();
  expect(screen.getByText('abc123')).toBeVisible();
});

it('separates server connection, provider access and market-data freshness', async () => {
  renderWithApp(<CatalogueBrowser />);
  await screen.findByRole('table');
  expect(screen.getByText('Server connection')).toBeInTheDocument();
  expect(screen.getByText('Connected')).toBeInTheDocument();
  expect(screen.getByText('Token set, access unverified')).toBeInTheDocument();
  expect(screen.getByText('Reference data only')).toBeInTheDocument();
  expect(screen.getByText(/There are no live prices here/)).toBeInTheDocument();
});

it('reports an unreachable server separately from provider access', async () => {
  vi.mocked(indiaApi.catalogue).mockRejectedValue(new Error('offline'));
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('Not reachable')).toBeInTheDocument();
});

it('shows a failed provider refresh and a stale contract list in the status strip', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({
      status: 'stale',
      staleReason: 'Provider down.',
      refreshState: {
        phase: 'failed',
        jobId: 'j1',
        startedAt: null,
        finishedAt: null,
        message: 'Provider returned 503.',
      },
    }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('Last refresh failed')).toBeInTheDocument();
  expect(screen.getByText('Provider returned 503.')).toBeInTheDocument();
  expect(screen.getByText('Contract list is out of date')).toBeInTheDocument();
});

it('offers only filters the NIFTY scope can satisfy and disables expired contracts', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({
      scope: ['NSE:NIFTY'],
      countsByKind: { future: 0, call: 1, put: 1 },
    }),
  );
  renderWithApp(<CatalogueBrowser />);
  await screen.findByRole('table');
  expect(screen.getByText(/Scope: NSE:NIFTY futures and options only/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'NSE' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'BSE' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Futures' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Calls' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Include expired' })).toBeDisabled();
  expect(screen.getByText('Expired contracts are not loaded in this scope.')).toBeInTheDocument();
});

it('explains partial coverage with counted reasons and actions', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({
      status: 'partial',
      coverage: {
        schemaVersion: 'india-coverage-v1',
        state: 'partial',
        loadedContracts: 3548,
        rejectedRows: 12,
        truncated: false,
        scopeMissing: [],
        summary: '3548 contracts passed validation. 12 provider rows were rejected.',
        reasons: [
          {
            code: 'invalid_expiry_date',
            count: 12,
            meaning: 'The expiry date could not be read.',
            action: 'Compare the raw value.',
          },
        ],
      },
    }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('Why coverage is partial')).toBeInTheDocument();
  expect(screen.getByText(/12 provider rows were rejected/)).toBeInTheDocument();
  expect(screen.getByText(/12 rows: The expiry date could not be read/)).toBeInTheDocument();
  expect(screen.getByText(/What to do: Compare the raw value/)).toBeInTheDocument();
});

it('admits when a partial catalogue has no recorded reason', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(catalogue({ status: 'partial' }));
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText(/did not report why/)).toBeInTheDocument();
});

it('notes when rejected rows have no recorded reasons and lists missing scope', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({
      status: 'partial',
      missingSegments: ['NSE:NIFTY'],
      coverage: {
        schemaVersion: 'india-coverage-v1',
        state: 'partial',
        loadedContracts: 1,
        rejectedRows: 2,
        truncated: false,
        scopeMissing: [],
        summary: 'x',
        reasons: [],
      },
    }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText(/did not record a reason/)).toBeInTheDocument();
  expect(screen.getByText('No contracts were loaded for: NSE:NIFTY.')).toBeInTheDocument();
});

it('marks a last-good snapshot stale instead of presenting it as fresh', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ status: 'stale', staleReason: 'Provider down; showing the last good copy.' }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('Stale snapshot')).toBeInTheDocument();
  expect(screen.getByText('Provider down; showing the last good copy.')).toBeInTheDocument();
});

it('treats an empty result as valid and explains it', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(catalogue({ items: [], total: 0 }));
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('No contracts match')).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('reports provider unavailability without inventing contracts', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({
      status: 'unavailable',
      unavailableReason: 'Access token was rejected.',
      items: [],
      total: 0,
      version: 'unavailable',
    }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('Catalogue unavailable')).toBeInTheDocument();
  expect(screen.getByText('Access token was rejected.')).toBeInTheDocument();
});

it('recovers from a request failure on explicit retry', async () => {
  vi.mocked(indiaApi.catalogue).mockRejectedValueOnce(new Error('offline'));
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('Could not load the contract catalogue')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('NIFTY26NOV25000CE')).toBeInTheDocument();
});

it('applies exchange and kind filters through the typed API', async () => {
  renderWithApp(<CatalogueBrowser />);
  await screen.findByText('NIFTY26NOV25000CE');
  await userEvent.click(screen.getByRole('button', { name: 'NSE' }));
  await waitFor(() =>
    expect(indiaApi.catalogue).toHaveBeenLastCalledWith(
      expect.objectContaining({ exchange: 'NSE' }),
    ),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Calls' }));
  await waitFor(() =>
    expect(indiaApi.catalogue).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'call' })),
  );
});

it('paginates without forcing a daily pick', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ total: 30, page: 1, pageSize: 25, items: catalogueBody.items }),
  );
  renderWithApp(<CatalogueBrowser />);
  const next = await screen.findByRole('button', { name: 'Next' });
  expect(next).toBeEnabled();
  await userEvent.click(next);
  await waitFor(() =>
    expect(indiaApi.catalogue).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })),
  );
});

it('distinguishes a wholly rejected legacy master from an empty search and shows raw expiry diagnostics', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({
      status: 'partial',
      items: [],
      total: 0,
      countsByExchange: {},
      quarantined: [
        {
          rowNumber: 2,
          tradingSymbol: 'TEST',
          reason: 'invalid_expiry_date',
          detail: "EXPIRY_DATE value: 'bad-date'.",
        },
      ],
    }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText(/all contracts were rejected/)).toBeInTheDocument();
  expect(screen.queryByText('No contracts match')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Technical details' }));
  expect(await screen.findByText(/EXPIRY_DATE value: 'bad-date'/)).toBeInTheDocument();
});

it('shows refreshing badge and disables refresh button while isRefreshing is true', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ status: 'unavailable', isRefreshing: true, items: [], total: 0 }),
  );
  renderWithApp(<CatalogueBrowser />);
  // Badge names the operation; the shared loading button uses the loading label.
  expect(await screen.findAllByText('Refreshing\u2026')).not.toHaveLength(0);
  expect(screen.getByRole('button', { name: 'Loading…' })).toBeDisabled();
});

it('shows loading info alert while unavailable and refreshing', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ status: 'unavailable', isRefreshing: true, items: [], total: 0 }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('Loading contract catalogue')).toBeInTheDocument();
});

it('shows the initial background state without polling catalogue pages', async () => {
  vi.mocked(indiaApi.catalogue)
    .mockResolvedValueOnce(
      catalogue({ status: 'unavailable', isRefreshing: true, items: [], total: 0 }),
    )
    .mockResolvedValue(catalogue());
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findAllByText('Refreshing\u2026')).not.toHaveLength(0);
  expect(indiaApi.catalogue).toHaveBeenCalledTimes(1);
});

it('refresh button triggers POST and preserves current filtered results', async () => {
  vi.mocked(indiaApi.refresh).mockResolvedValue(
    catalogue({ status: 'unavailable', isRefreshing: true, items: [], total: 0 }),
  );
  vi.mocked(indiaApi.catalogue).mockResolvedValue(catalogue());
  renderWithApp(<CatalogueBrowser />);
  await screen.findByText('NIFTY26NOV25000CE');
  await userEvent.click(screen.getByRole('button', { name: 'Refresh catalogue' }));
  expect(await screen.findByText('NIFTY26NOV25000CE')).toBeInTheDocument();
  expect(indiaApi.refresh).toHaveBeenCalledTimes(1);
});
