import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { ApiError } from '@/lib/apiClient';
import { indiaApi } from './api';
import { OptionChainPanel } from './OptionChainPanel';
import { futureContractId } from './priceFormat';
import { chainSchema, expiriesSchema, quotesSchema, type ChainView } from './prices';

vi.mock('./api', () => ({ indiaApi: { expiries: vi.fn(), chain: vi.fn(), quotes: vi.fn() } }));

const provenance = {
  provider: 'indstocks',
  endpoint: 'https://api.indstocks.com/market/option-chain',
  receivedAt: new Date().toISOString(),
  sourceTime: null,
  sourceTimeNote: 'The provider response has no exchange timestamp.',
  delayStatus: 'unknown',
  sessionAtReceipt: 'open',
  freshForSeconds: 60,
  cached: false,
};

const leg = {
  securityId: '5001',
  tradingSymbol: 'NIFTY-Dec2026-26000-CE',
  contractId: 'NSE:NIFTY:call:2026-12-29:26000',
  lastPrice: '167.9',
  previousClose: '150',
  change: '17.9',
  oi: 1608490,
  previousOi: 1606988,
  oiChange: 1502,
  volume: 9079330,
  bid: '166.05',
  bidQty: 195,
  ask: '167.5',
  askQty: 130,
  spread: '1.45',
  flags: [],
  ivPercent: '10.5',
  greeks: { delta: '0.56', gamma: '0.0011', theta: '-10.04', vega: '13.39' },
};

function chain(over: Partial<ChainView> = {}): ChainView {
  return chainSchema.parse({
    schemaVersion: 'india-chain-v1',
    underlying: 'NSE:NIFTY',
    underlyingLastPrice: '26021.35',
    expiry: '2026-12-29',
    strikeCount: 10,
    rows: [
      {
        strike: '26000',
        call: leg,
        put: { ...leg, securityId: '9', contractId: null, oiChange: -40, flags: ['crossed'] },
      },
      { strike: '26050', call: { ...leg, flags: ['no_quote'], bid: null, ask: null }, put: null },
    ],
    lotSize: 65,
    priceUnit: 'INR per index point',
    ivUnit: 'percent',
    greeksSource: 'provider',
    greeksNote: 'Greeks are supplied by the provider.',
    oiNote: 'OI as reported.',
    provenance,
    warnings: ['1 chain contracts are not in the loaded contract list.'],
    ...over,
  });
}

const expiries = expiriesSchema.parse({
  schemaVersion: 'india-expiries-v1',
  underlying: 'NSE:NIFTY',
  expiries: [
    { expiry: '2026-12-08', hasFuture: false, optionCount: 0 },
    { expiry: '2026-12-15', hasFuture: false, optionCount: 100 },
    { expiry: '2026-12-29', hasFuture: true, optionCount: 200 },
  ],
  catalogueStatus: 'complete',
  catalogueRetrievedAt: '2026-12-01T04:00:00Z',
});

const quotes = quotesSchema.parse({
  schemaVersion: 'india-quotes-v1',
  items: [
    {
      contractId: 'NSE:NIFTY:future:2026-12-29:FUT',
      tradingSymbol: 'NIFTY-Dec2026-FUT',
      kind: 'future',
      expiry: '2026-12-29',
      lastPrice: '26110.5',
      bid: '26110',
      ask: '26111.1',
      flags: [],
    },
  ],
  missing: [],
  priceUnit: 'INR per index point',
  provenance,
  warnings: [],
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(indiaApi.expiries).mockResolvedValue(expiries);
  vi.mocked(indiaApi.chain).mockResolvedValue(chain());
  vi.mocked(indiaApi.quotes).mockResolvedValue(quotes);
});

it('builds the future contract id from the shared id convention', () => {
  expect(futureContractId('NSE:NIFTY', '2026-12-29')).toBe('NSE:NIFTY:future:2026-12-29:FUT');
});

it('explains options and offers past-price research before the option table', async () => {
  renderWithApp(<OptionChainPanel />);
  const table = await screen.findByRole('table', { name: 'NIFTY option prices' });
  const history = screen.getByRole('button', { name: 'Look at past prices' });
  expect(history.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'New to options? Start here' }));
  expect(screen.getByText(/a call \(CE\).*expected rise/i)).toBeVisible();
  expect(screen.getByText(/last price is a past trade/i)).toBeVisible();
  expect(screen.getByText(/not guaranteed fills/i)).toBeVisible();
  await userEvent.click(
    screen.getByRole('button', { name: 'What do the option table indicators mean?' }),
  );
  expect(screen.getByText(/neither shows direction by itself/i)).toBeVisible();
  expect(screen.getByText(/not a success score/i)).toBeVisible();
});

it('loads the first expiry with options, shows prices, flags and freshness', async () => {
  const onFreshness = vi.fn();
  renderWithApp(<OptionChainPanel onFreshness={onFreshness} />);
  expect(screen.getByLabelText('Loading option prices')).toBeInTheDocument();
  expect(await screen.findByText('NIFTY last traded: ₹26,021.35')).toBeInTheDocument();
  expect(indiaApi.chain).toHaveBeenCalledWith('2026-12-15', 10);
  expect(screen.getByText('Lot size: 65 units')).toBeInTheDocument();
  expect(
    await screen.findByText(/Future 2026-12-29: last ₹26,110.5 · bid ₹26,110 · ask ₹26,111.1/),
  ).toBeInTheDocument();
  expect(indiaApi.quotes).toHaveBeenCalledWith(['NSE:NIFTY:future:2026-12-29:FUT']);
  const table = screen.getByRole('table', { name: 'NIFTY option prices' });
  expect(within(table).getByText('26,000')).toBeInTheDocument();
  expect(within(table).getByText('nearest')).toBeInTheDocument();
  expect(within(table).getByText('Bid above ask')).toBeInTheDocument();
  expect(within(table).getByText('Not in list')).toBeInTheDocument();
  expect(within(table).getByText('No bid/ask')).toBeInTheDocument();
  expect(within(table).getAllByText('+1,502').length).toBeGreaterThan(0);
  expect(within(table).getByText('-40')).toBeInTheDocument();
  expect(within(table).getAllByText('—').length).toBeGreaterThan(0);
  expect(screen.getByText(/not a price you can trade at/)).toBeInTheDocument();
  expect(screen.getByText(/not in the loaded contract list/)).toBeInTheDocument();
  await waitFor(() =>
    expect(onFreshness).toHaveBeenLastCalledWith(expect.objectContaining({ state: 'fresh' })),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Technical details' }));
  expect(await screen.findByText(/served from short cache: no/)).toBeVisible();
  expect(screen.getByText('Greeks are supplied by the provider.')).toBeVisible();
});

it('changes expiry and strike range through the typed API', async () => {
  renderWithApp(<OptionChainPanel />);
  await screen.findByText('NIFTY last traded: ₹26,021.35');
  await userEvent.click(screen.getByRole('button', { name: '±5' }));
  await waitFor(() => expect(indiaApi.chain).toHaveBeenLastCalledWith('2026-12-15', 5));
  await userEvent.click(screen.getByRole('combobox', { name: 'Expiry' }));
  await userEvent.click(await screen.findByRole('option', { name: '2026-12-29' }));
  await waitFor(() => expect(indiaApi.chain).toHaveBeenLastCalledWith('2026-12-29', 5));
  await userEvent.click(screen.getByRole('button', { name: 'Refresh prices' }));
  await waitFor(() => expect(vi.mocked(indiaApi.chain).mock.calls.length).toBeGreaterThan(2));
});

it('shows old prices and missing underlying honestly', async () => {
  vi.mocked(indiaApi.chain).mockResolvedValue(
    chain({
      underlyingLastPrice: null,
      lotSize: null,
      rows: [],
      warnings: [],
      provenance: { ...chain().provenance, sessionAtReceipt: 'closed' },
    }),
  );
  renderWithApp(<OptionChainPanel />);
  expect(await screen.findByText('NIFTY last traded: ₹—')).toBeInTheDocument();
  expect(screen.getByText(/These prices are old/)).toBeInTheDocument();
  expect(screen.getByText('The provider sent no strikes')).toBeInTheDocument();
  expect(screen.queryByText(/Lot size:/)).not.toBeInTheDocument();
});

it('explains a missing provider token without inventing prices', async () => {
  vi.mocked(indiaApi.chain).mockRejectedValue(
    new ApiError(503, 'x', {
      error: { code: 'india_provider_not_configured', message: 'No token.', fieldErrors: [] },
    }),
  );
  renderWithApp(<OptionChainPanel />);
  expect(await screen.findByText('Prices need the data provider')).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('shows the server message for other failures and retries', async () => {
  vi.mocked(indiaApi.chain)
    .mockRejectedValueOnce(
      new ApiError(503, 'x', {
        error: {
          code: 'india_prices_unavailable',
          message: 'Provider rate limit.',
          fieldErrors: [],
        },
      }),
    )
    .mockResolvedValue(chain());
  vi.mocked(indiaApi.quotes).mockRejectedValue(new Error('quote down'));
  renderWithApp(<OptionChainPanel />);
  expect(await screen.findByText('Provider rate limit.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('NIFTY last traded: ₹26,021.35')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Technical details' }));
  expect(await screen.findByText(/Future price unavailable:/)).toBeVisible();
});

it('handles empty and failed expiry lists', async () => {
  vi.mocked(indiaApi.expiries).mockResolvedValueOnce({ ...expiries, expiries: [] });
  const { unmount } = renderWithApp(<OptionChainPanel />);
  expect(await screen.findByText('No expiries to show yet')).toBeInTheDocument();
  unmount();
  vi.mocked(indiaApi.expiries).mockRejectedValueOnce(new Error('offline'));
  renderWithApp(<OptionChainPanel />);
  expect(
    await screen.findByText('We could not load option prices. Please try again.'),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('NIFTY last traded: ₹26,021.35')).toBeInTheDocument();
});
