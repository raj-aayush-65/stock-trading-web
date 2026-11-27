import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { ScannerScreen } from './ScannerScreen';
import { scannerApi } from './api';
import { scanJobSchema, tradePlanSchema } from './contracts';
import type { ScanJob } from './types';

vi.mock('./api', () => ({
  scannerApi: {
    universe: vi.fn(),
    latest: vi.fn(),
    startScan: vi.fn(),
    get: vi.fn(),
    history: vi.fn(),
    plan: vi.fn(),
  },
}));

const provenance = {
  source: 'fixture',
  feed: 'test',
  asOf: '2026-11-06T00:00:00Z',
  ingestedAt: '2026-11-07T00:00:00Z',
  delayStatus: 'delayed',
  marketTimezone: 'America/New_York',
  warnings: [],
};
const universe = {
  configured: true,
  version: 'v1',
  asOf: '2026-11-09',
  source: 'owner list',
  stockCount: 3,
  etfCount: 1,
};
const setup = {
  strategy: 'trend_pullback',
  strategyVersion: 'strategies-v1',
  conditionsMet: 6,
  conditionsTotal: 6,
  conditions: [{ name: 'close_above_sma50', met: true, detail: 'Close above SMA50.' }],
  referencePrice: '137.60',
  entryLevel: '139.80',
  entryTrigger: 'Wait for a later completed candle to close above 139.80.',
  invalidationLevel: '136.60',
  riskPerShare: '3.20',
  scenarioLevels: [{ label: '1R scenario level', price: '143.00', rMultiple: '1' }],
  holdingHorizon: 'About 3-4 trading days (planning assumption, not a forecast).',
  estimatedCosts: null,
  missingInputs: ['Broker fees, spread and slippage assumptions are not configured.'],
  notes: [],
};
function job(over: Record<string, unknown> = {}): ScanJob {
  return scanJobSchema.parse({
    id: 'j1',
    status: 'completed',
    universe,
    benchmark: 'SPY',
    strategyVersion: 'strategies-v1',
    startedAt: '2026-11-09T00:00:00Z',
    finishedAt: '2026-11-09T00:05:00Z',
    total: 4,
    attempted: 4,
    evaluated: 4,
    excluded: 0,
    unavailable: 0,
    skippedBudget: 0,
    stoppedEarly: false,
    shortlist: [
      {
        symbol: 'AAA',
        assetClass: 'stock',
        status: 'evaluated',
        reasons: [],
        passesLiquidity: true,
        excessReturnPercentagePoints: '4.2000',
        relativeVolume: '1.1000',
        setups: [setup],
        provenance,
        evaluatedAt: '2026-11-09T00:00:00Z',
      },
    ],
    setups: [
      {
        rank: 1,
        symbol: 'AAA',
        assetClass: 'stock',
        excessReturnPercentagePoints: '4.2000',
        setup,
        provenance,
      },
    ],
    warnings: ['Universe is a snapshot; survivorship bias applies.'],
    ...over,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(scannerApi.universe).mockResolvedValue(universe);
  vi.mocked(scannerApi.latest).mockResolvedValue(null);
});

it('explains an unconfigured universe and disables scanning', async () => {
  vi.mocked(scannerApi.universe).mockResolvedValue({
    configured: false,
    stockCount: 0,
    etfCount: 0,
  });
  renderWithApp(<ScannerScreen />);
  expect(await screen.findByText(/No scan universe is configured/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Run scan' })).toBeDisabled();
});

it('surfaces a server-reported universe error instead of the generic message', async () => {
  vi.mocked(scannerApi.universe).mockResolvedValue({
    configured: false,
    stockCount: 0,
    etfCount: 0,
    error: 'Universe file could not be read as JSON.',
  });
  renderWithApp(<ScannerScreen />);
  expect(await screen.findByText('Universe file could not be read as JSON.')).toBeInTheDocument();
});

it('starts a scan only on explicit click', async () => {
  vi.mocked(scannerApi.startScan).mockResolvedValue(job({ status: 'running' }));
  renderWithApp(<ScannerScreen />);
  const button = await screen.findByRole('button', { name: 'Run scan' });
  await waitFor(() => expect(button).toBeEnabled());
  expect(scannerApi.startScan).not.toHaveBeenCalled();
  await userEvent.click(button);
  await waitFor(() => expect(scannerApi.startScan).toHaveBeenCalledOnce());
});

it('shows determinate progress while a scan runs', async () => {
  vi.mocked(scannerApi.latest).mockResolvedValue(
    job({ status: 'running', attempted: 1, finishedAt: null }),
  );
  renderWithApp(<ScannerScreen />);
  expect(await screen.findByText('1 of 4 symbols processed')).toBeInTheDocument();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
});

it('presents setups with invalidation, scenarios, provenance and missing inputs', async () => {
  vi.mocked(scannerApi.latest).mockResolvedValue(job());
  renderWithApp(<ScannerScreen />);
  expect(await screen.findByText('Matches (1)')).toBeInTheDocument();
  expect(screen.getByText('$136.60')).toBeInTheDocument(); // invalidation
  expect(screen.getAllByText('Small dip after prices rose')).toHaveLength(2);
  expect(
    screen.getByText('The scan looks for a later trading day to end above $139.80.'),
  ).toBeInTheDocument();
  expect(screen.getByText(/Example price \$143\.00/)).toBeInTheDocument();
  expect(screen.queryByText(/completed candle/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'See the daily scan rules' }));
  expect(screen.getAllByText(/later trading day to end above/)).toHaveLength(2);
  expect(screen.queryByText(/completed candle/)).not.toBeInTheDocument();
  expect(screen.getByText(/leave out broker fees/)).toBeInTheDocument();
  expect(screen.getByText('Delayed')).toBeInTheDocument(); // freshness is shown, never "live"
  expect(screen.getByText(/survivorship bias/)).toBeInTheDocument();
  expect(screen.getByRole('table')).toBeInTheDocument(); // shortlist
});

it('opens the daily plan on demand and shows the entry status and hypothetical exits', async () => {
  vi.mocked(scannerApi.latest).mockResolvedValue(job());
  vi.mocked(scannerApi.plan)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(
      tradePlanSchema.parse({
        symbol: 'AAA',
        timeframe: '1day',
        status: 'triggered',
        referenceAt: '2026-11-25T05:00:00Z',
        observationAt: '2026-11-27T05:00:00Z',
        entryLevel: '139.80',
        stopLevel: '136.60',
        targets: [
          ...setup.scenarioLevels,
          { label: 'Second example', price: '146.20', rMultiple: '2' },
        ],
        timeExitSessions: 4,
        exampleExitDate: '2026-12-03',
        reason: 'A later daily price closed above the entry level.',
        sessionEntry: {
          status: 'above_range',
          reason: 'Wait for a new close in range.',
          maximumEntry: '140.60',
          observedClose: '141.00',
          closedAt: '2026-11-30T14:45:00Z',
          provenance: null,
        },
        provenance: null,
        replay: [
          {
            target: '143.00',
            outcome: 'stop',
            entryAt: '2026-11-30T05:00:00Z',
            entryPrice: '140.00',
            outcomeAt: '2026-12-01T05:00:00Z',
            exitPrice: '135.00',
            grossPerShare: '-5.00',
            reason: 'The price opened at or below the stop.',
          },
          {
            target: '146.20',
            outcome: 'ambiguous',
            entryAt: '2026-11-30T05:00:00Z',
            entryPrice: '140.00',
            outcomeAt: '2026-12-01T05:00:00Z',
            exitPrice: null,
            grossPerShare: null,
            reason: 'Both levels were touched.',
          },
        ],
      }),
    );
  renderWithApp(<ScannerScreen />);
  const check = await screen.findByRole('button', { name: 'Check entry and exit plan' });
  expect(scannerApi.plan).not.toHaveBeenCalled();
  await userEvent.click(check);
  expect(await screen.findByText(/Could not load the plan/)).toBeInTheDocument();
  await userEvent.click(check);
  expect(await screen.findByText('Entry condition met')).toBeInTheDocument();
  expect(screen.getByText('Wait for a new close in range.')).toBeInTheDocument();
  expect(screen.getByText(/Entry range above .*139\.80.*140\.60/)).toBeInTheDocument();
  expect(screen.getByText(/Planned stop.*136.60/)).toBeInTheDocument();
  expect(screen.getByText(/Example targets.*143.00/)).toBeInTheDocument();
  expect(screen.getByText(/fourth trading session.*2026-12-03/)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Historical replay' })).toBeInTheDocument();
  expect(screen.getByText(/Simulated exit \$135\.00/)).toBeInTheDocument();
  expect(screen.getByText(/Gross result -\$5\.00 per share/)).toBeInTheDocument();
  expect(screen.getByText(/Exit order unknown/)).toBeInTheDocument();
  expect(screen.getAllByText(/Gross result/)).toHaveLength(1);
  expect(scannerApi.plan).toHaveBeenCalledWith('j1', 1);
});

it.each([
  ['breakout', 'Price rose above a recent high', /stay above \$139\.80/],
  ['confirmed_recovery', 'Price starting to bounce back', /end above \$139\.80/],
])('explains the %s rule in everyday words', async (strategy, label, watch) => {
  const result = job();
  result.setups[0].setup.strategy = strategy as 'breakout' | 'confirmed_recovery';
  vi.mocked(scannerApi.latest).mockResolvedValue(result);
  renderWithApp(<ScannerScreen />);
  expect(await screen.findByText(label)).toBeInTheDocument();
  expect(screen.getByText(watch)).toBeInTheDocument();
});

it('treats no qualifying setups as a valid result without loosening rules', async () => {
  vi.mocked(scannerApi.latest).mockResolvedValue(job({ setups: [], shortlist: [] }));
  renderWithApp(<ScannerScreen />);
  expect(await screen.findByText('Nothing met every rule')).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('reports partial coverage counts and failed scans', async () => {
  vi.mocked(scannerApi.latest).mockResolvedValue(
    job({
      status: 'failed',
      error: 'Benchmark SPY data unavailable: down',
      setups: [],
      shortlist: [],
      evaluated: 2,
      excluded: 1,
      unavailable: 1,
      skippedBudget: 0,
    }),
  );
  renderWithApp(<ScannerScreen />);
  expect(await screen.findByText('Benchmark SPY data unavailable: down')).toBeInTheDocument();
  expect(screen.getByText(/2 evaluated · 1 excluded · 1 unavailable/)).toBeInTheDocument();
});

it('shows the dated universe and recovers from a universe request failure', async () => {
  vi.mocked(scannerApi.universe).mockRejectedValueOnce(new Error('offline'));
  renderWithApp(<ScannerScreen />);
  expect(
    await screen.findByText('Could not load the list to scan. Please try again.'),
  ).toBeInTheDocument();
  expect(screen.queryByText(/No scan universe is configured/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText(/As of 2026-11-09/)).toBeInTheDocument();
});

it('blocks starting another scan when latest status cannot be loaded', async () => {
  vi.mocked(scannerApi.latest).mockRejectedValueOnce(new Error('offline'));
  renderWithApp(<ScannerScreen />);
  expect(await screen.findByText(/Could not load the latest scan/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Run scan' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Run scan' })).toBeEnabled());
});

it('opens a saved scan and returns to the latest scanner results', async () => {
  vi.mocked(scannerApi.history).mockResolvedValue([
    { id: 'older', startedAt: '2026-11-08T15:00:00Z', status: 'failed', matches: 0 },
  ]);
  vi.mocked(scannerApi.get).mockResolvedValue(
    job({
      id: 'older',
      status: 'failed',
      error: 'Historical provider error.',
      shortlist: [],
      setups: [],
    }),
  );
  renderWithApp(<ScannerScreen />);
  expect(scannerApi.history).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Show saved scans' }));
  await userEvent.click(await screen.findByRole('button', { name: /ET · Failed/ }));
  expect(await screen.findByText('Historical provider error.')).toBeInTheDocument();
  expect(scannerApi.get).toHaveBeenCalledWith('older');
  await userEvent.click(screen.getByRole('button', { name: 'Return to latest scan' }));
  expect(screen.queryByText('Historical provider error.')).toBeNull();
});
