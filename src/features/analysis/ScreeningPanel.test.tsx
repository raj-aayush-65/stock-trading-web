import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ScreeningPanel } from './ScreeningPanel';
import { screeningApi } from './screeningApi';
import { screenInputSchema, screenResponseSchema } from './screeningContracts';
vi.mock('./screeningApi', () => ({ screeningApi: { get: vi.fn() } }));
const provenance = {
  source: 'fixture',
  feed: 'test',
  asOf: '2026-01-02T00:00:00Z',
  ingestedAt: '2026-01-03T00:00:00Z',
  delayStatus: 'unknown',
  marketTimezone: 'America/New_York',
  warnings: [],
};
const fixture = screenResponseSchema.parse({
  symbol: 'ABC',
  benchmark: 'SPY',
  version: 'screening-v1',
  status: 'passes_filters',
  filters: {
    minimumAverageVolume: 100000,
    minimumAverageTradedValue: 1000000,
    maximumAgeHours: 168,
  },
  evaluatedAt: '2026-01-03T00:00:00Z',
  windowStart: '2026-01-01T00:00:00Z',
  windowEnd: '2026-01-02T00:00:00Z',
  instrumentReturnPercent: '10',
  benchmarkReturnPercent: '5',
  excessReturnPercentagePoints: '5',
  averageVolume: '100000',
  averageTradedValue: '2000000',
  relativeVolume: '2',
  reasons: [],
  warnings: ['Descriptive only.'],
  provenance,
  benchmarkProvenance: provenance,
});
beforeEach(() => vi.resetAllMocks());
it('fetches only on explicit submission and shows applied filters and provenance', async () => {
  vi.mocked(screeningApi.get).mockResolvedValue(fixture);
  render(<ScreeningPanel symbol="ABC" />);
  expect(screeningApi.get).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Check these rules' }));
  expect(await screen.findByText(/This stock or ETF meets the rules/)).toBeInTheDocument();
  expect(screen.getByText(/Minimum daily averages/)).toBeInTheDocument();
  expect(screen.getByText('Descriptive only.')).toBeInTheDocument();
  expect(screeningApi.get).toHaveBeenCalledWith('ABC', {
    benchmark: 'SPY',
    minimumAverageVolume: '100000',
    minimumAverageTradedValue: '1000000',
    maximumAgeHours: '168',
  });
});
it('uses a different default for SPY and rejects a case-insensitive self comparison', async () => {
  render(<ScreeningPanel symbol="SPY" />);
  const comparison = screen.getByRole('textbox', { name: 'Comparison symbol' });
  expect(comparison).toHaveValue('QQQ');
  await userEvent.clear(comparison);
  await userEvent.type(comparison, 'spy');
  await userEvent.click(screen.getByRole('button', { name: 'Check these rules' }));
  expect(await screen.findByText('Choose a symbol other than SPY.')).toBeInTheDocument();
  expect(screeningApi.get).not.toHaveBeenCalled();
});
it('displays explicit failure reasons and missing values', async () => {
  vi.mocked(screeningApi.get).mockResolvedValue({
    ...fixture,
    status: 'insufficient_data',
    benchmarkProvenance: null,
    windowStart: null,
    windowEnd: null,
    relativeVolume: null,
    reasons: ['Benchmark unavailable.'],
  });
  render(<ScreeningPanel symbol="ABC" />);
  await userEvent.click(screen.getByRole('button', { name: 'Check these rules' }));
  expect(await screen.findByText('Benchmark unavailable.')).toBeInTheDocument();
  expect(screen.getByText('Unavailable')).toBeInTheDocument();
});
it('shows loading and allows retry after errors', async () => {
  let reject!: (error: Error) => void;
  vi.mocked(screeningApi.get)
    .mockReturnValueOnce(
      new Promise((_, fail) => {
        reject = fail;
      }),
    )
    .mockResolvedValue({ ...fixture, status: 'fails_filters' });
  render(<ScreeningPanel symbol="ABC" />);
  await userEvent.click(screen.getByRole('button', { name: 'Check these rules' }));
  expect(screen.getByRole('button')).toBeDisabled();
  reject(new Error('offline'));
  expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Check these rules' }));
  expect(
    await screen.findByText('This stock or ETF misses at least one rule.'),
  ).toBeInTheDocument();
});
it('validates bounded filter inputs and result values', () => {
  const valid = {
    benchmark: 'SPY',
    minimumAverageVolume: '0',
    minimumAverageTradedValue: '0',
    maximumAgeHours: '168',
  };
  expect(screenInputSchema.safeParse(valid).success).toBe(true);
  for (const change of [
    { benchmark: 'bad!' },
    { minimumAverageVolume: '-1' },
    { maximumAgeHours: '0' },
    { maximumAgeHours: '721' },
    { minimumAverageTradedValue: 'NaN' },
  ])
    expect(screenInputSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  expect(screenResponseSchema.safeParse({ ...fixture, relativeVolume: 'Infinity' }).success).toBe(
    false,
  );
});
