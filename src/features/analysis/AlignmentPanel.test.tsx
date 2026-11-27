import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { AlignmentPanel } from './AlignmentPanel';
import { analysisApi } from './api';
import { alignmentSchema } from './alignmentContracts';

vi.mock('./api', () => ({ analysisApi: { alignment: vi.fn() } }));
const sample = alignmentSchema.parse({
  symbol: 'ABC',
  version: 'alignment-v1',
  status: 'aligned',
  evaluatedAt: '2026-11-13T18:00:00Z',
  frames: ['1day', '1h', '15min'].map((timeframe) => ({
    timeframe,
    status: 'aligned',
    maximumAgeHours: timeframe === '1day' ? 168 : 24,
    barsUsed: 60,
    analysisAsOf: '2026-11-13T16:00:00Z',
    close: '159',
    sma20: '149.50000000',
    sma50: '134.50000000',
    closeAboveSma20: true,
    sma20AboveSma50: true,
    provenance: {
      source: 'fixture',
      asOf: '2026-11-13T17:00:00Z',
      ingestedAt: '2026-11-13T18:00:00Z',
      feed: 'test',
      delayStatus: 'unknown',
      marketTimezone: 'America/New_York',
      warnings: [],
    },
    reasons: [],
    warnings: ['Newest candle omitted.'],
  })),
  reasons: [],
  warnings: ['Descriptive research only.'],
});
beforeEach(() => vi.resetAllMocks());

it('fetches only on click, shows loading, then every sourced window', async () => {
  let resolve!: (value: typeof sample) => void;
  vi.mocked(analysisApi.alignment).mockReturnValue(
    new Promise((done) => {
      resolve = done;
    }),
  );
  renderWithApp(<AlignmentPanel symbol="ABC" />);
  expect(analysisApi.alignment).not.toHaveBeenCalled();
  expect(screen.getByText(/Nothing is fetched until you request it/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Compare trends' }));
  expect(
    screen.queryByText('All three trends align with the research rule'),
  ).not.toBeInTheDocument();
  expect(analysisApi.alignment).toHaveBeenCalledOnce();
  expect(analysisApi.alignment).toHaveBeenCalledWith('ABC');
  resolve(sample);
  expect(
    await screen.findByText('All three trends align with the research rule'),
  ).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Daily' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Hourly' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '15-minute' })).toBeInTheDocument();
  expect(screen.getAllByText(/Closing price 159/)).toHaveLength(3);
  expect(screen.getAllByText('60 closing prices used')).toHaveLength(3);
  expect(screen.getByText('Descriptive research only.')).toBeInTheDocument();
});

it('withholds old success on refetch failure and supports explicit retry', async () => {
  vi.mocked(analysisApi.alignment)
    .mockResolvedValueOnce(sample)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue(sample);
  renderWithApp(<AlignmentPanel symbol="ABC" />);
  await userEvent.click(screen.getByRole('button', { name: 'Compare trends' }));
  await screen.findByText('All three trends align with the research rule');
  await userEvent.click(screen.getByRole('button', { name: 'Check again' }));
  expect(await screen.findByText(/The trend check could not be loaded/)).toBeInTheDocument();
  expect(
    screen.queryByText('All three trends align with the research rule'),
  ).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry check' }));
  expect(
    await screen.findByText('All three trends align with the research rule'),
  ).toBeInTheDocument();
});

it('renders unavailable and warmup frames with explicit missing values', async () => {
  const frames = sample.frames.map((frame, index) =>
    index === 0
      ? frame
      : {
          ...frame,
          status: index === 1 ? ('unavailable' as const) : ('warming_up' as const),
          analysisAsOf: null,
          close: null,
          sma20: null,
          sma50: null,
          closeAboveSma20: null,
          sma20AboveSma50: null,
          provenance: null,
          reasons: ['More usable history is required.'],
        },
  );
  vi.mocked(analysisApi.alignment).mockResolvedValue({
    ...sample,
    status: 'insufficient_data',
    frames,
    reasons: ['Overall comparison withheld.'],
  });
  renderWithApp(<AlignmentPanel symbol="ABC" />);
  await userEvent.click(screen.getByRole('button', { name: 'Compare trends' }));
  expect(await screen.findByText(/We could not compare all three trends/)).toBeInTheDocument();
  expect(screen.getByText('History unavailable')).toBeInTheDocument();
  expect(screen.getByText('More history needed')).toBeInTheDocument();
  expect(screen.getAllByText(/last price period used: unknown/)).toHaveLength(2);
  expect(screen.getAllByText(/Closing price 159/)).toHaveLength(1);
});

it('does not carry another symbol result into navigation or fetch automatically', async () => {
  vi.mocked(analysisApi.alignment).mockResolvedValue({ ...sample, status: 'mixed' });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <AlignmentPanel symbol="ABC" />
    </QueryClientProvider>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Compare trends' }));
  await screen.findByText('The three trends do not all align');
  view.rerender(
    <QueryClientProvider client={client}>
      <AlignmentPanel symbol="XYZ" />
    </QueryClientProvider>,
  );
  await waitFor(() =>
    expect(screen.queryByText('The three trends do not all align')).not.toBeInTheDocument(),
  );
  expect(analysisApi.alignment).toHaveBeenCalledTimes(1);
});

it('rejects malformed decimal evidence and duplicate/missing windows', () => {
  expect(alignmentSchema.safeParse({ ...sample, frames: [sample.frames[0]] }).success).toBe(false);
  expect(
    alignmentSchema.safeParse({ ...sample, frames: Array(3).fill(sample.frames[0]) }).success,
  ).toBe(false);
  expect(
    alignmentSchema.safeParse({
      ...sample,
      frames: sample.frames.map((frame) => ({ ...frame, sma20: 'NaN' })),
    }).success,
  ).toBe(false);
});
