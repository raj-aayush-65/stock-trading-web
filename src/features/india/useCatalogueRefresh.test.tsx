import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useCatalogueRefresh } from './useCatalogueRefresh';
import { indiaApi } from './api';
import type { RefreshState } from './refresh';

vi.mock('./api', () => ({ indiaApi: { refreshEvents: vi.fn(), refreshStatus: vi.fn() } }));
const done: RefreshState = {
  phase: 'complete',
  jobId: 'synthetic',
  startedAt: null,
  finishedAt: null,
  message: null,
};
beforeEach(() => vi.resetAllMocks());
function setup(running: boolean, scope?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return {
    ...renderHook(() => useCatalogueRefresh(running, null, scope), { wrapper }),
    invalidate,
  };
}
it('observes refresh progress for the selected underlying', async () => {
  vi.mocked(indiaApi.refreshEvents).mockImplementation(async function* () {
    yield done;
  });
  const { result } = setup(true, 'BSE:SENSEX');
  await waitFor(() => expect(result.current?.phase).toBe('complete'));
  expect(indiaApi.refreshEvents).toHaveBeenCalledWith(expect.any(AbortSignal), 'BSE:SENSEX');
});
it('does not show an earlier underlying refresh after the selection changes', async () => {
  vi.mocked(indiaApi.refreshEvents).mockImplementation(async function* () {
    yield done;
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result, rerender } = renderHook(
    ({ scope, running }) => useCatalogueRefresh(running, null, scope),
    { wrapper, initialProps: { scope: 'NSE:BANKNIFTY', running: true } },
  );
  await waitFor(() => expect(result.current?.phase).toBe('complete'));
  rerender({ scope: 'BSE:SENSEX', running: false });
  expect(result.current).toBeNull();
});
it('uses SSE completion to invalidate the catalogue once without status polling', async () => {
  vi.mocked(indiaApi.refreshEvents).mockImplementation(async function* () {
    yield { ...done, phase: 'validating' };
    yield done;
  });
  const { result, invalidate } = setup(true);
  await waitFor(() => expect(result.current?.phase).toBe('complete'));
  expect(invalidate).toHaveBeenCalledTimes(1);
  expect(indiaApi.refreshStatus).not.toHaveBeenCalled();
});
it('falls back to small status requests on stream failure and stops at terminal status', async () => {
  vi.mocked(indiaApi.refreshEvents).mockImplementation(() => {
    throw new Error('offline');
  });
  vi.mocked(indiaApi.refreshStatus).mockResolvedValue({
    ...done,
    phase: 'failed',
    message: 'Try later',
  });
  const { result, invalidate } = setup(true);
  await waitFor(() => expect(result.current?.phase).toBe('failed'));
  expect(indiaApi.refreshStatus).toHaveBeenCalledTimes(1);
  expect(invalidate).toHaveBeenCalledTimes(1);
});
it('does not connect while idle', () => {
  setup(false);
  expect(indiaApi.refreshEvents).not.toHaveBeenCalled();
  expect(indiaApi.refreshStatus).not.toHaveBeenCalled();
});
it('aborts observation on unmount without invoking a job cancellation endpoint', async () => {
  let seen: AbortSignal | undefined;
  vi.mocked(indiaApi.refreshEvents).mockImplementation(async function* (signal) {
    seen = signal;
    yield { ...done, phase: 'downloading' };
    await new Promise<void>((resolve) =>
      signal.addEventListener('abort', () => resolve(), { once: true }),
    );
  });
  const { unmount } = setup(true);
  await waitFor(() => expect(seen).toBeDefined());
  unmount();
  expect(seen?.aborted).toBe(true);
});
