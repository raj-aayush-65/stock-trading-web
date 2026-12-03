import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { HistoryPanel } from './HistoryPanel';
import { historySchema, saveHistory } from './history';
import { indiaApi } from './api';
import type { ChainView } from './prices';

vi.mock('./api', () => ({ indiaApi: { history: vi.fn(), historyContracts: vi.fn() } }));
vi.mock('./HistoryChart', () => ({ HistoryChart: () => <div>Historical chart</div> }));
const contract = {
  contractId: 'C1',
  tradingSymbol: 'NIFTY Call',
  expiry: '2026-11-17',
  kind: 'call' as const,
  strike: '26000',
};
const time = '2026-11-16T04:00:00Z';
const result = historySchema.parse({
  schemaVersion: 'india-history-v1',
  contract,
  interval: '5minute',
  requestedStart: time,
  requestedEnd: '2026-11-17T00:00:00Z',
  candles: [{ time, open: '10', high: '12', low: '9', close: '11', volume: 20 }],
  windows: [],
  status: 'partial',
  duplicateRows: 0,
  rejectedRows: 1,
  conflictingTimestamps: 0,
  observedGaps: 1,
  completeness: 'unverified',
  persisted: false,
  provider: 'indstocks',
  timestampUnit: 'epoch_seconds_UTC',
  priceUnit: 'INR per index point',
  contentHash: 'abc123',
  warnings: ['Some data is missing.'],
});
const chain = { rows: [{ call: contract }] } as unknown as ChainView;
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(indiaApi.history).mockResolvedValue(result);
  vi.mocked(indiaApi.historyContracts).mockResolvedValue({
    items: [contract],
    page: 1,
    total: 101,
    sourceUrl: 'https://example.com',
    retrievedAt: time,
  });
});

async function chooseAndLoad() {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Look at past prices' }));
  await user.click(screen.getByRole('combobox', { name: 'Contract to study' }));
  await user.click(screen.getByRole('option', { name: 'NIFTY Call' }));
  fireEvent.change(screen.getByLabelText('Start on this day (IST)'), {
    target: { value: '2026-11-16' },
  });
  fireEvent.change(screen.getByLabelText('Stop before this day (IST)'), {
    target: { value: '2026-11-17' },
  });
  await user.click(screen.getByRole('button', { name: 'Load past prices' }));
}

it('loads only on request and shows coverage with the requested dates', async () => {
  renderWithApp(<HistoryPanel chain={chain} />);
  expect(indiaApi.history).not.toHaveBeenCalled();
  await chooseAndLoad();
  expect(await screen.findByText(/1 price summaries received/)).toBeInTheDocument();
  expect(screen.getByText('Some data is missing.')).toBeInTheDocument();
  expect(screen.getByText(/unavailable for option-premium candles/i)).toBeVisible();
  expect(screen.getByRole('button', { name: /run smc analysis/i })).toBeDisabled();
  expect(screen.queryByRole('table', { name: 'Past price summaries' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'View price data and download' }));
  expect(screen.getByRole('table', { name: 'Past price summaries' })).toBeInTheDocument();
  expect(indiaApi.history).toHaveBeenCalledWith(
    expect.objectContaining({
      start: '2026-11-16T00:00:00+05:30',
      end: '2026-11-17T00:00:00+05:30',
    }),
    expect.any(AbortSignal),
  );
});

it('offers the displayed current future for historical study', async () => {
  const future = {
    contractId: 'NSE:NIFTY:future:2026-12-29:FUT',
    tradingSymbol: 'SYNTHETIC FUTURE',
    kind: 'future' as const,
    expiry: '2026-12-29',
    flags: [],
  };
  renderWithApp(<HistoryPanel chain={chain} future={future} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Look at past prices' }));
  await user.click(screen.getByRole('combobox', { name: 'Contract to study' }));
  await user.click(screen.getByRole('option', { name: 'SYNTHETIC FUTURE' }));
  fireEvent.change(screen.getByLabelText('Start on this day (IST)'), {
    target: { value: '2026-11-16' },
  });
  fireEvent.change(screen.getByLabelText('Stop before this day (IST)'), {
    target: { value: '2026-11-17' },
  });
  await user.click(screen.getByRole('button', { name: 'Load past prices' }));
  await waitFor(() =>
    expect(indiaApi.history).toHaveBeenCalledWith(
      expect.objectContaining({ contractId: future.contractId }),
      expect.any(AbortSignal),
    ),
  );
});

it('searches expired contracts and pages explicitly', async () => {
  renderWithApp(<HistoryPanel />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Look at past prices' }));
  expect(screen.getByText(/No contracts to choose yet/)).toBeInTheDocument();
  await user.click(screen.getByRole('combobox', { name: 'Contract list' }));
  await user.click(screen.getByRole('option', { name: 'Contracts that have expired' }));
  fireEvent.change(screen.getByLabelText('Past expiry date'), { target: { value: '2026-11-17' } });
  await user.click(screen.getByRole('button', { name: 'Find old contracts' }));
  await screen.findByText('Page 1. 101 contracts found.');
  await user.click(screen.getByRole('button', { name: 'Next contracts' }));
  await waitFor(() => expect(indiaApi.historyContracts).toHaveBeenCalledWith('2026-11-17', 2));
  await screen.findByText('Page 2. 101 contracts found.');
  await user.click(screen.getByRole('button', { name: 'Previous contracts' }));
  expect(indiaApi.history).not.toHaveBeenCalled();
});

it('shows errors rather than stale success', async () => {
  vi.mocked(indiaApi.history).mockRejectedValue(new Error('Choose a smaller date range.'));
  renderWithApp(<HistoryPanel chain={chain} />);
  await chooseAndLoad();
  expect(await screen.findByText('Choose a smaller date range.')).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('cancels a pending request and aborts on unmount', async () => {
  let signal: AbortSignal | undefined;
  vi.mocked(indiaApi.history).mockImplementation((_, observed) => {
    signal = observed;
    return new Promise(() => {});
  });
  const { unmount } = renderWithApp(<HistoryPanel chain={chain} />);
  await chooseAndLoad();
  await userEvent.click(screen.getByRole('button', { name: 'Cancel history request' }));
  expect(signal?.aborted).toBe(true);
  unmount();
});

it('exports the complete received dataset and revokes the object URL', () => {
  vi.useFakeTimers();
  const create = vi.fn(() => 'blob:synthetic');
  const revoke = vi.fn();
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = create;
      static revokeObjectURL = revoke;
    },
  );
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  saveHistory(result);
  expect(create).toHaveBeenCalledWith(expect.any(Blob));
  expect(click).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(1000);
  expect(revoke).toHaveBeenCalledWith('blob:synthetic');
  click.mockRestore();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
