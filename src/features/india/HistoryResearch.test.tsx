import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HistoryResearch } from './HistoryResearch';
import { historySchema } from './history';
import * as smc from './smc';
import type { SmcAnalysis } from './smc';

vi.mock('./HistoryChart', () => ({
  HistoryChart: ({
    history,
    analysis,
  }: {
    history: { candles: { close: string }[] };
    analysis: SmcAnalysis | null;
  }) => (
    <div>
      Chart: {history.candles.length} candles, last close {history.candles.at(-1)?.close},{' '}
      {analysis ? 'analysis shown' : 'analysis cleared'}
    </div>
  ),
}));

const history = historySchema.parse({
  schemaVersion: 'india-history-v1',
  contract: {
    contractId: 'NSE:NIFTY:future:2026-12-29:FUT',
    tradingSymbol: 'SYNTHETIC FUTURE',
    expiry: '2026-12-29',
    kind: 'future',
    strike: null,
  },
  interval: '1minute',
  requestedStart: '2026-11-16T00:00:00Z',
  requestedEnd: '2026-11-17T00:00:00Z',
  candles: Array.from({ length: 503 }, (_, index) => ({
    time: new Date(Date.parse('2026-11-16T04:00:00Z') + index * 60000).toISOString(),
    open: String(100 + index),
    high: String(102 + index),
    low: String(99 + index),
    close: String(101 + index),
    volume: 1,
  })),
  windows: [],
  status: 'partial',
  duplicateRows: 0,
  rejectedRows: 1,
  conflictingTimestamps: 0,
  observedGaps: 0,
  completeness: 'unverified',
  persisted: false,
  provider: 'indstocks',
  timestampUnit: 'epoch_seconds_UTC',
  priceUnit: 'INR per index point',
  contentHash: 'synthetic',
  warnings: [],
});

const response: SmcAnalysis = {
  schemaVersion: 'india-smc-v1',
  smcVersion: 'india-smc-v2',
  candleCount: 31,
  interval: '1minute',
  setups: [],
  noTradeReasons: [],
  gatesSummary: [],
  atr: null,
  warnings: [],
};

function renderResearch() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HistoryResearch history={history} />
    </QueryClientProvider>,
  );
}

async function runAnalysis() {
  fireEvent.click(screen.getByRole('button', { name: /SMC setup analysis/i }));
  fireEvent.click(await screen.findByRole('button', { name: /run smc analysis/i }));
}

afterEach(() => vi.restoreAllMocks());

it('uses the same bounded historical prefix for the chart and analysis', async () => {
  const spy = vi.spyOn(smc, 'runSmcAnalysis').mockResolvedValue(response);
  renderResearch();
  expect(screen.getByText(/Chart: 500 candles, last close 603/)).toBeInTheDocument();
  await runAnalysis();
  await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
  expect(spy.mock.calls[0][0].candles).toHaveLength(500);
  expect(spy.mock.calls[0][0].candles[0].close).toBe('104');
  await waitFor(() => expect(screen.getByText(/analysis shown/)).toBeInTheDocument());
  fireEvent.change(screen.getByRole('slider', { name: /historical preview point/i }), {
    target: { value: '31' },
  });
  expect(screen.getByText(/Chart: 31 candles, last close 131/)).toBeInTheDocument();
  expect(screen.getByText(/analysis cleared/)).toBeInTheDocument();
  expect(screen.getByText(/later candles are not analysed/i)).toBeInTheDocument();
  await runAnalysis();
  await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
  expect(spy.mock.calls[1][0].candles).toHaveLength(31);
  expect(spy.mock.calls[1][0].candles.at(-1)?.close).toBe('131');
  await waitFor(() => expect(screen.getByText(/analysis shown/)).toBeInTheDocument());
  fireEvent.change(screen.getByRole('slider', { name: /historical preview point/i }), {
    target: { value: '30' },
  });
  expect(screen.getByText(/analysis cleared/)).toBeInTheDocument();
});

it('ignores a delayed analysis after changing away and back to the same candle', async () => {
  let resolve!: (value: SmcAnalysis) => void;
  vi.spyOn(smc, 'runSmcAnalysis').mockReturnValue(
    new Promise((done) => {
      resolve = done;
    }),
  );
  renderResearch();
  await runAnalysis();
  const slider = screen.getByRole('slider', { name: /historical preview point/i });
  fireEvent.change(slider, { target: { value: '502' } });
  fireEvent.change(slider, { target: { value: '503' } });
  await act(async () => resolve(response));
  expect(screen.getByText(/analysis cleared/)).toBeInTheDocument();
});

it('blocks analysis when candle timestamps are not ordered', () => {
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <HistoryResearch
        history={{ ...history, candles: [history.candles[0], history.candles[0]] }}
      />
    </QueryClientProvider>,
  );
  expect(
    screen.getByText(/SMC analysis is unavailable for invalid or unordered candles/i),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /SMC setup analysis/i })).not.toBeInTheDocument();
});
