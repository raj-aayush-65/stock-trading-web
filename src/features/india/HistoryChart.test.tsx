import { render, screen } from '@testing-library/react';
import { HistoryChart } from './HistoryChart';
import { historySchema } from './history';
import { smcAnalysisSchema } from './smc';

const chart = vi.hoisted(() => ({
  setData: vi.fn(),
  createPriceLine: vi.fn(),
  fitContent: vi.fn(),
  applyOptions: vi.fn(),
  remove: vi.fn(),
}));
vi.mock('lightweight-charts', () => ({
  CandlestickSeries: 'candlesticks',
  createChart: () => ({
    addSeries: () => ({ setData: chart.setData, createPriceLine: chart.createPriceLine }),
    timeScale: () => ({ fitContent: chart.fitContent }),
    applyOptions: chart.applyOptions,
    remove: chart.remove,
  }),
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
  interval: '5minute',
  requestedStart: '2026-11-16T00:00:00Z',
  requestedEnd: '2026-11-17T00:00:00Z',
  candles: [
    { time: '2026-11-16T04:00:00Z', open: '10', high: '12', low: '9', close: '11', volume: 1 },
  ],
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

const analysis = smcAnalysisSchema.parse({
  schemaVersion: 'india-smc-v1',
  smcVersion: 'india-smc-v1',
  candleCount: 1,
  interval: '5minute',
  setups: [
    {
      setupType: 'bullish_continuation',
      smcVersion: 'india-smc-v1',
      htfBias: 'bullish',
      bosLevel: '10',
      bosCandleIndex: 0,
      displacementAtr: '1',
      atr: '1',
      idmLevel: '9',
      idmCandleIndex: 0,
      obZone: { candleIndex: 0, low: '9', high: '10', mid: '9.5', kind: 'bullish' },
      entryNote: '',
      entryReference: '10',
      stopLevel: '9',
      stopNote: '',
      targetLevel: '12',
      targetNote: '',
      riskPoints: '1',
      rewardPoints: '2',
      plannedR: '2',
      gates: [],
      warnings: [],
      confluenceScore: {
        candlestickPatterns: [],
        chartPatterns: [],
        confirmingCount: 0,
        conflictingCount: 0,
        neutralCount: 0,
        scoreLabel: 'none',
        summary: '',
        confluenceNote: '',
      },
      disclaimer: '',
      sebiNote: '',
    },
  ],
  noTradeReasons: [],
  gatesSummary: [],
  atr: '1',
  warnings: [],
});

beforeEach(() => vi.clearAllMocks());

it('draws returned futures candles and labelled historical setup references', () => {
  const { unmount } = render(<HistoryChart history={history} analysis={analysis} />);
  expect(screen.getByRole('img', { name: /SYNTHETIC FUTURE/ })).toBeInTheDocument();
  expect(screen.getByText(/history is partial/i)).toBeInTheDocument();
  expect(chart.setData).toHaveBeenCalledWith([
    expect.objectContaining({ open: 10, high: 12, low: 9, close: 11 }),
  ]);
  expect(chart.createPriceLine).toHaveBeenCalledTimes(3);
  expect(chart.createPriceLine).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Stop reference', price: 9 }),
  );
  unmount();
  expect(chart.remove).toHaveBeenCalled();
});

it('does not draw futures setup lines on option candles or invalid levels', () => {
  const option = { ...history, contract: { ...history.contract, kind: 'call' as const } };
  const { rerender } = render(<HistoryChart history={option} analysis={analysis} />);
  expect(chart.createPriceLine).not.toHaveBeenCalled();
  const invalid = { ...analysis, setups: [{ ...analysis.setups[0], entryReference: 'NaN' }] };
  rerender(<HistoryChart history={history} analysis={invalid} />);
  expect(screen.getByText(/setup levels are invalid/i)).toBeInTheDocument();
  expect(chart.createPriceLine).not.toHaveBeenCalled();
});

it('reports empty or unsafe history instead of drawing a chart', () => {
  const { rerender } = render(
    <HistoryChart history={{ ...history, candles: [] }} analysis={null} />,
  );
  expect(screen.getByText(/no historical candles/i)).toBeInTheDocument();
  rerender(
    <HistoryChart
      history={{ ...history, candles: [history.candles[0], history.candles[0]] }}
      analysis={null}
    />,
  );
  expect(screen.getByText(/cannot be displayed safely/i)).toBeInTheDocument();
  expect(chart.setData).not.toHaveBeenCalled();
});
