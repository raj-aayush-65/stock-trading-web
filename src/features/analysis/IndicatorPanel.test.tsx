import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { IndicatorPanel } from './IndicatorPanel';
import { analysisApi } from './api';
import { analysisSchema } from './contracts';
vi.mock('./api', () => ({ analysisApi: { get: vi.fn() } }));
const sample = analysisSchema.parse({
  symbol: 'ABC',
  timeframe: '1day',
  version: 'indicators-v1',
  status: 'available',
  barsUsed: 59,
  analysisAsOf: '2026-01-01T00:00:00Z',
  indicators: [{ name: 'rsi14', value: '50.00000000', requiredBars: 15 }],
  warnings: ['Newest candle omitted.'],
  provenance: {
    source: 'fixture',
    asOf: '2026-01-02T00:00:00Z',
    ingestedAt: '2026-01-02T12:00:00Z',
    feed: 'test',
    delayStatus: 'unknown',
    marketTimezone: 'America/New_York',
    warnings: [],
  },
});
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <IndicatorPanel symbol="ABC" timeframe="1day" />
    </QueryClientProvider>,
  );
}
beforeEach(() => vi.resetAllMocks());
it('shows a loading state before rendering sourced values', async () => {
  let resolve!: (data: typeof sample) => void;
  vi.mocked(analysisApi.get).mockReturnValue(
    new Promise((done) => {
      resolve = done;
    }),
  );
  setup();
  expect(screen.queryByText('50.00000000')).not.toBeInTheDocument();
  resolve(sample);
  expect(await screen.findByText('50.00000000')).toBeInTheDocument();
  expect(screen.getByText(/59 bars used/)).toBeInTheDocument();
  expect(screen.getByText('Newest candle omitted.')).toBeInTheDocument();
  expect(analysisApi.get).toHaveBeenCalledWith('ABC', '1day');
});
it('renders warm-up and unknown observation time explicitly', async () => {
  vi.mocked(analysisApi.get).mockResolvedValue({
    ...sample,
    status: 'insufficient_history',
    barsUsed: 2,
    analysisAsOf: null,
    indicators: [{ name: 'rsi14', value: null, requiredBars: 15 }],
  });
  setup();
  expect(await screen.findByText('Needs 15 bars')).toBeInTheDocument();
  expect(screen.getByText(/Last included candle starts at price time unknown/)).toBeInTheDocument();
});
it('shows blocked results without values', async () => {
  vi.mocked(analysisApi.get).mockResolvedValue({ ...sample, status: 'blocked', indicators: [] });
  setup();
  expect(await screen.findByText(/We could not use these prices/)).toBeInTheDocument();
  expect(screen.queryByText('50.00000000')).not.toBeInTheDocument();
});
it('retries errors rather than rendering old data as current', async () => {
  vi.mocked(analysisApi.get).mockRejectedValueOnce(new Error()).mockResolvedValue(sample);
  setup();
  await userEvent.click(await screen.findByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('50.00000000')).toBeInTheDocument();
});
it('rejects malformed runtime indicator values', () => {
  expect(
    analysisSchema.safeParse({
      ...sample,
      indicators: [{ name: 'rsi14', value: 'NaN', requiredBars: 15 }],
    }).success,
  ).toBe(false);
  expect(analysisSchema.safeParse({ ...sample, status: 'buy' }).success).toBe(false);
});
