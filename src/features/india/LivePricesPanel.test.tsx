import { act, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { LivePricesPanel } from './LivePricesPanel';
import { indiaApi } from './api';
import { useLivePrices } from './useLivePrices';
import { livePriceSchema, tickAge, type LivePriceEvent, type LiveTick } from './livePrices';
import type { ChainView } from './prices';

vi.mock('./api', () => ({ indiaApi: { livePrices: vi.fn() } }));
const tick: LiveTick = {
  type: 'tick',
  contractId: 'C1',
  lastPrice: '12.5',
  sourceTime: new Date().toISOString(),
  receivedAt: new Date().toISOString(),
  delayStatus: 'unknown',
  provider: 'indstocks',
  dropped: 2,
};
beforeEach(() => vi.resetAllMocks());

it('validates frames and distinguishes missing, old and recent price times', () => {
  expect(livePriceSchema.parse(tick)).toEqual(tick);
  expect(() => livePriceSchema.parse({ ...tick, lastPrice: 'NaN' })).toThrow();
  expect(tickAge(undefined, Date.now())).toContain('Waiting');
  expect(tickAge(tick, Date.now())).toContain('delay is not confirmed');
  expect(tickAge({ ...tick, sourceTime: null }, Date.now())).toContain('missing');
  expect(tickAge(tick, Date.now() + 60_000)).toContain('old');
  expect(tickAge({ ...tick, sourceTime: '2020-01-01T00:00:00Z' }, Date.now())).toContain(
    'cannot be checked',
  );
});

it('starts only on request and cancels observation when stopped', async () => {
  let signal: AbortSignal | undefined;
  vi.mocked(indiaApi.livePrices).mockImplementation(async function* (_, observed) {
    signal = observed;
    yield tick;
    await new Promise<void>((resolve) =>
      observed.addEventListener('abort', () => resolve(), { once: true }),
    );
  });
  const chain = {
    rows: [{ call: { contractId: 'C1', tradingSymbol: 'NIFTY Call' } }],
  } as unknown as ChainView;
  renderWithApp(<LivePricesPanel chain={chain} />);
  expect(indiaApi.livePrices).not.toHaveBeenCalled();
  const user = userEvent.setup();
  await user.click(screen.getByLabelText('NIFTY Call'));
  await user.click(screen.getByRole('button', { name: 'Start price updates' }));
  expect(await screen.findByText('NIFTY Call: 12.5')).toBeInTheDocument();
  expect(screen.getByText(/Some updates were skipped/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Stop price updates' }));
  expect(signal?.aborted).toBe(true);
});

it('handles heartbeat, status and ended frames without an automatic reconnect loop', async () => {
  vi.mocked(indiaApi.livePrices).mockImplementation(async function* () {
    yield { type: 'heartbeat' };
    yield {
      type: 'status',
      state: 'connecting',
      message: 'Connecting',
      dropped: 0,
      at: tick.receivedAt,
    };
    yield { ...tick, contractId: 'unwatched' };
    yield { type: 'ended', reason: 'session_expired' };
  });
  const { result } = renderHook(() => useLivePrices(['C1'], true));
  await waitFor(() => expect(result.current.message).toContain('session ended'));
  expect(result.current.ticks).toEqual({});
  expect(indiaApi.livePrices).toHaveBeenCalledTimes(1);
});

it.each(['failed', 'rejected'] as const)('preserves terminal %s reasons', async (state) => {
  vi.mocked(indiaApi.livePrices).mockImplementation(async function* () {
    yield { type: 'status', state, message: 'Try later', dropped: 0, at: tick.receivedAt };
  });
  const { result } = renderHook(() => useLivePrices(['C1'], true));
  await waitFor(() => expect(result.current.message).toBe('Try later'));
});

it('reports network errors and unexpected EOF', async () => {
  vi.mocked(indiaApi.livePrices).mockImplementation(() => {
    throw new Error('offline');
  });
  const { result, unmount } = renderHook(() => useLivePrices(['C1'], true));
  await waitFor(() => expect(result.current.message).toContain('could not get'));
  unmount();
  vi.mocked(indiaApi.livePrices).mockImplementation(async function* () {
    yield { type: 'heartbeat' };
  });
  const next = renderHook(() => useLivePrices(['C1'], true));
  await waitFor(() => expect(next.result.current.message).toContain('stopped'));
});

it('ages prices and aborts a silent stream after the watchdog deadline', async () => {
  vi.useFakeTimers();
  let signal: AbortSignal | undefined;
  vi.mocked(indiaApi.livePrices).mockImplementation(
    async function* (_, observed): AsyncGenerator<LivePriceEvent> {
      signal = observed;
      yield tick;
      await new Promise<void>((resolve) =>
        observed.addEventListener('abort', () => resolve(), { once: true }),
      );
    },
  );
  const { result, unmount } = renderHook(() => useLivePrices(['C1'], true));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(46_000);
  });
  expect(signal?.aborted).toBe(true);
  expect(tickAge(result.current.ticks.C1, result.current.now)).toContain('old');
  unmount();
  vi.useRealTimers();
});
