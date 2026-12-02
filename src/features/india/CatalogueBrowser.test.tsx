import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderWithApp } from '@/test/renderWithApp';
import { indiaApi } from './api';
import { indiaCatalogueSchema, indiaProviderSchema } from './contracts';
import type { IndiaCatalogue, IndiaProvider } from './contracts';
import { CatalogueBrowser } from './CatalogueBrowser';
import { sessionsBody } from './testFixtures';

vi.mock('./useCatalogueRefresh', () => ({ useCatalogueRefresh: () => null }));

vi.mock('./api', () => ({
  indiaApi: {
    provider: vi.fn(),
    catalogue: vi.fn(),
    refresh: vi.fn(),
    refreshStatus: vi.fn(),
    refreshEvents: vi.fn(),
    sessions: vi.fn(),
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
      strike: '25000.00',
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

const coverage = {
  schemaVersion: 'india-coverage-v1',
  state: 'partial',
  loadedContracts: 3548,
  rejectedRows: 3,
  truncated: false,
  scopeMissing: [],
  summary: 'We loaded 3548 contracts. We could not read 3 futures, so the list is incomplete.',
  reasons: [
    {
      code: 'future_with_unknown_option_type',
      count: 3,
      meaning: 'A future has a value in the option-type column that is not recorded.',
      action: 'See the raw value in technical details.',
    },
  ],
  acceptedByKind: { future: 0, call: 1774, put: 1774 },
  rejectedByKind: { future: 3 },
  missingKinds: ['future'],
  excludedExpiredRows: 0,
  futureFieldValues: [
    { column: 'OPTION_TYPE', rawValue: 'XX', rows: 3, treatment: 'rejected_unknown' },
    { column: 'STRIKE_PRICE', rawValue: '', rows: 3, treatment: 'empty' },
  ],
};

function provider(over: Record<string, unknown> = {}): IndiaProvider {
  return indiaProviderSchema.parse({ ...providerBody, ...over });
}

function catalogue(over: Record<string, unknown> = {}): IndiaCatalogue {
  return indiaCatalogueSchema.parse({ ...catalogueBody, ...over });
}

async function openTechnical() {
  await userEvent.click(screen.getByRole('button', { name: 'Technical details' }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(indiaApi.provider).mockResolvedValue(provider());
  vi.mocked(indiaApi.catalogue).mockResolvedValue(catalogue());
  vi.mocked(indiaApi.refresh).mockResolvedValue(catalogue());
  vi.mocked(indiaApi.sessions).mockResolvedValue(sessionsBody());
});

it('shows loading skeletons before the contract table', async () => {
  vi.mocked(indiaApi.catalogue).mockImplementation(
    () => new Promise((resolve) => setTimeout(() => resolve(catalogue()), 20)),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(screen.getByLabelText('Loading contract catalogue')).toBeInTheDocument();
  expect(await screen.findByText('NIFTY26NOV25000CE')).toBeInTheDocument();
});

it('shows configuration guidance when neither token nor saved list is available', async () => {
  vi.mocked(indiaApi.provider).mockResolvedValue(
    provider({ configured: false, status: 'not_configured' }),
  );
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ status: 'unavailable', items: [], total: 0 }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('Connect the read-only data provider')).toBeInTheDocument();
  expect(
    screen.getByText('Add an INDstocks token in Profile to download data.'),
  ).toBeInTheDocument();
});

it('reads a saved list even when a provider token is no longer set', async () => {
  vi.mocked(indiaApi.provider).mockResolvedValue(
    provider({ configured: false, status: 'not_configured' }),
  );
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({
      nonDurable: false,
      status: 'stale',
      storage: { state: 'saved', savedAt: '2026-11-17T06:00:00Z' },
    }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(screen.getByText('Saved reference list (not a paper account)')).toBeInTheDocument();
  expect(screen.getByText(/Saved successfully\. Last updated 17 Nov 2026/)).toBeInTheDocument();
});

it('renders contracts with grouped strikes, lot, raw price step and plain labels', async () => {
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(screen.getByText('25,000')).toBeInTheDocument();
  expect(screen.getByText('75')).toBeInTheDocument();
  expect(screen.getByText('0.05')).toBeInTheDocument();
  expect(screen.getByText('Listed')).toBeInTheDocument();
  expect(screen.getByText('Tradability not checked')).toBeInTheDocument();
  expect(
    screen.getByRole('columnheader', { name: 'Price step (as received)' }),
  ).toBeInTheDocument();
  expect(
    screen.getAllByText('This list is saved only until the server restarts.'),
  ).not.toHaveLength(0);
  await userEvent.click(screen.getByRole('button', { name: 'What these columns mean' }));
  expect(await screen.findByText(/rupees or paise/)).toBeVisible();
});

it('keeps provider internals collapsed until the user opens technical details', async () => {
  renderWithApp(<CatalogueBrowser />);
  await screen.findByRole('table');
  expect(screen.queryByText('Documentation is not account entitlement.')).not.toBeInTheDocument();
  await openTechnical();
  expect(await screen.findByText('Documentation is not account entitlement.')).toBeVisible();
  expect(screen.getByText('api.indstocks.com')).toBeVisible();
  expect(screen.getByText('abc123')).toBeVisible();
});

it('separates server, provider access, schedule, price freshness and saved data', async () => {
  renderWithApp(<CatalogueBrowser />);
  await screen.findByRole('table');
  expect(screen.getByText(/Our server is answering/)).toBeInTheDocument();
  expect(screen.getByText(/A token is set\. We have not used it yet/)).toBeInTheDocument();
  expect(await screen.findByText(/Trading is scheduled to be open/)).toBeInTheDocument();
  expect(screen.getByText(/This list has no prices/)).toBeInTheDocument();
  expect(screen.getByText('Nothing has been saved yet.')).toBeInTheDocument();
});

it('reports per-capability results from real request outcomes', async () => {
  vi.mocked(indiaApi.provider).mockResolvedValue(
    provider({
      checks: [
        {
          name: 'instrument_master',
          state: 'failed',
          checkedAt: '2026-11-17T06:00:00Z',
          message: 'Provider returned 503.',
        },
        { name: 'option_chain', state: 'not_checked' },
      ],
    }),
  );
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ status: 'stale', staleReason: 'Provider down; showing the last good copy.' }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(
    await screen.findByText(/Contract list: failed at .*Provider returned 503\./),
  ).toBeInTheDocument();
  expect(screen.getByText('Option-chain prices: not checked yet.')).toBeInTheDocument();
  expect(await screen.findByText('Out of date')).toBeInTheDocument();
  expect(screen.getByText('Provider down; showing the last good copy.')).toBeInTheDocument();
});

it('shows a successful contract-list check without implying price access', async () => {
  vi.mocked(indiaApi.provider).mockResolvedValue(
    provider({
      checks: [
        { name: 'instrument_master', state: 'ok', checkedAt: '2026-11-17T06:00:00Z' },
        { name: 'option_chain', state: 'not_checked' },
      ],
    }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText(/Contract list: worked at 17 Nov 2026/)).toBeInTheDocument();
  expect(screen.getByText('Option-chain prices: not checked yet.')).toBeInTheDocument();
});

it.each([
  ['schema_unavailable', /database tables are missing/],
  ['write_failed', /Saving failed/],
  ['budget_reached', /storage limit was reached/],
  ['disabled', /saved only until the server restarts/],
])('explains storage state %s in plain words', async (state, text) => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(catalogue({ storage: { state } }));
  renderWithApp(<CatalogueBrowser />);
  expect((await screen.findAllByText(text)).length).toBeGreaterThan(0);
});

it('reports an unreachable server separately from provider access', async () => {
  vi.mocked(indiaApi.catalogue).mockRejectedValue(new Error('offline'));
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText(/Our server did not answer/)).toBeInTheDocument();
});

it('reports unknown hours when the schedule cannot be checked', async () => {
  vi.mocked(indiaApi.sessions).mockRejectedValue(new Error('offline'));
  renderWithApp(<CatalogueBrowser />);
  expect(
    await screen.findByText("We could not check today's hours. Please check again."),
  ).toBeInTheDocument();
});

it('offers only filters the NIFTY scope supports and hides expired contracts', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ scope: ['NSE:NIFTY'], countsByKind: { future: 0, call: 1, put: 1 } }),
  );
  renderWithApp(<CatalogueBrowser />);
  await screen.findByRole('table');
  expect(screen.getByText(/Contract list scope: NSE:NIFTY/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'NSE' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'BSE' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Futures' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Calls' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Include expired' })).not.toBeInTheDocument();
  expect(screen.getByText('Expired contracts are not part of this list.')).toBeInTheDocument();
});

it('selects and refreshes a BSE underlying without presenting NIFTY prices as its own', async () => {
  const user = userEvent.setup();
  renderWithApp(<CatalogueBrowser />);
  await screen.findByRole('table');
  const input = screen.getByRole('textbox', { name: 'Exchange and underlying' });
  await user.clear(input);
  await user.type(input, 'bse:sensex');
  await user.click(screen.getByRole('button', { name: 'Choose contract list' }));
  await waitFor(() =>
    expect(indiaApi.catalogue).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'BSE:SENSEX' }),
    ),
  );
  await user.click(screen.getByRole('button', { name: 'Refresh list' }));
  await waitFor(() => expect(indiaApi.refresh).toHaveBeenCalledWith('BSE:SENSEX'));
  expect(screen.getByText(/the price panel still shows NIFTY only/)).toBeInTheDocument();
});

it('updates the original scope when selection changes during a refresh request', async () => {
  let resolveRefresh: (value: IndiaCatalogue) => void = () => {
    throw new Error('Refresh was not started');
  };
  vi.mocked(indiaApi.refresh).mockImplementation(
    () => new Promise((resolve) => (resolveRefresh = resolve)),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const updateCache = vi.spyOn(client, 'setQueriesData');
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={client}>
      <CatalogueBrowser />
    </QueryClientProvider>,
  );
  await screen.findByRole('table');
  await user.click(screen.getByRole('button', { name: 'Refresh list' }));
  const input = screen.getByRole('textbox', { name: 'Exchange and underlying' });
  await user.clear(input);
  await user.type(input, 'BSE:SENSEX');
  await user.click(screen.getByRole('button', { name: 'Choose contract list' }));
  await act(async () => resolveRefresh(catalogue({ isRefreshing: true })));
  await waitFor(() =>
    expect(updateCache).toHaveBeenCalledWith(
      { queryKey: ['india-catalogue', undefined] },
      expect.any(Function),
    ),
  );
});

it('explains the incomplete list from counts, with codes only in technical details', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(catalogue({ status: 'partial', coverage }));
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('Why the list is incomplete')).toBeInTheDocument();
  expect(screen.getByText(/We could not read 3 futures/)).toBeInTheDocument();
  expect(screen.getByText(/3 rows: A future has a value/)).toBeInTheDocument();
  expect(screen.getByText(/What you can do: See the raw value/)).toBeInTheDocument();
  expect(screen.queryByText(/future_with_unknown_option_type/)).not.toBeInTheDocument();
  await openTechnical();
  expect(
    await screen.findByText(/Reason code: future_with_unknown_option_type \(3\)/),
  ).toBeVisible();
  expect(
    screen.getByText(/OPTION_TYPE = 'XX': 3 rows, rejected: not a recorded placeholder/),
  ).toBeVisible();
  expect(screen.getByText(/STRIKE_PRICE = \(empty\): 3 rows, accepted \(empty\)/)).toBeVisible();
});

it('admits when an incomplete list has no recorded reason', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(catalogue({ status: 'partial' }));
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText(/did not say why/)).toBeInTheDocument();
});

it('notes rejected rows without reasons and lists missing scope', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({
      status: 'partial',
      missingSegments: ['NSE:NIFTY'],
      coverage: { ...coverage, rejectedRows: 2, reasons: [], futureFieldValues: [] },
    }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText(/did not record a reason/)).toBeInTheDocument();
  expect(screen.getByText('Nothing loaded for: NSE:NIFTY.')).toBeInTheDocument();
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
  expect(await screen.findByText('The contract list is not available')).toBeInTheDocument();
  expect(screen.getByText('Access token was rejected.')).toBeInTheDocument();
});

it('recovers from a request failure on explicit retry', async () => {
  vi.mocked(indiaApi.catalogue).mockRejectedValueOnce(new Error('offline'));
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findByText('We could not load the contract list')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('NIFTY26NOV25000CE')).toBeInTheDocument();
});

it('applies exchange and kind filters through the typed API for a broad list', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(catalogue({ scope: [] }));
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
  await userEvent.click(screen.getByRole('button', { name: 'Include expired' }));
  await waitFor(() =>
    expect(indiaApi.catalogue).toHaveBeenLastCalledWith(
      expect.objectContaining({ includeExpired: true }),
    ),
  );
});

it('paginates without forcing a daily pick', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ total: 30, page: 1, pageSize: 25, items: catalogueBody.items }),
  );
  renderWithApp(<CatalogueBrowser />);
  const next = await screen.findByRole('button', { name: 'Next' });
  await userEvent.click(next);
  await waitFor(() =>
    expect(indiaApi.catalogue).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
  await waitFor(() =>
    expect(indiaApi.catalogue).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 })),
  );
});

it('distinguishes a wholly rejected master from an empty search', async () => {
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
  expect(await screen.findByText(/could not read any contracts/)).toBeInTheDocument();
  expect(screen.queryByText('No contracts match')).not.toBeInTheDocument();
  await openTechnical();
  expect(await screen.findByText(/EXPIRY_DATE value: 'bad-date'/)).toBeInTheDocument();
});

it('disables refresh while a background refresh runs', async () => {
  vi.mocked(indiaApi.catalogue).mockResolvedValue(
    catalogue({ status: 'unavailable', isRefreshing: true, items: [], total: 0 }),
  );
  renderWithApp(<CatalogueBrowser />);
  expect(await screen.findAllByText('Refreshing\u2026')).not.toHaveLength(0);
  expect(screen.getByRole('button', { name: 'Loading…' })).toBeDisabled();
  expect(screen.getByText('Loading the contract list')).toBeInTheDocument();
  expect(indiaApi.catalogue).toHaveBeenCalledTimes(1);
});

it('refresh button triggers POST and preserves current results', async () => {
  vi.mocked(indiaApi.refresh).mockResolvedValue(
    catalogue({ status: 'unavailable', isRefreshing: true, items: [], total: 0 }),
  );
  renderWithApp(<CatalogueBrowser />);
  await screen.findByText('NIFTY26NOV25000CE');
  await userEvent.click(screen.getByRole('button', { name: 'Refresh list' }));
  expect(await screen.findByText('NIFTY26NOV25000CE')).toBeInTheDocument();
  expect(indiaApi.refresh).toHaveBeenCalledTimes(1);
});
