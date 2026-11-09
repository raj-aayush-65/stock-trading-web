import { act, renderHook } from '@testing-library/react';
import { useChat } from './useChat';
import { chatApi } from './api';
vi.mock('./api', () => ({ chatApi: { getConversation: vi.fn(), sendMessage: vi.fn() } }));
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
const detail = (id: string) => ({ id, title: id, createdAt: '', updatedAt: '', messages: [] });
beforeEach(() => vi.resetAllMocks());
it('ignores an older history response after a newer selection', async () => {
  const old = deferred<ReturnType<typeof detail>>();
  vi.mocked(chatApi.getConversation)
    .mockReturnValueOnce(old.promise)
    .mockResolvedValueOnce(detail('new'));
  const { result } = renderHook(useChat);
  let first!: Promise<void>;
  act(() => {
    first = result.current.loadConversation('old');
  });
  expect(result.current.loading).toBe(true);
  await act(async () => {
    await result.current.loadConversation('new');
  });
  await act(async () => {
    old.resolve(detail('old'));
    await first;
  });
  expect(result.current.conversationId).toBe('new');
});
it('shows a history error and allows retry', async () => {
  vi.mocked(chatApi.getConversation)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(detail('ok'));
  const { result } = renderHook(useChat);
  await act(async () => {
    await result.current.loadConversation('bad');
  });
  expect(result.current.error?.code).toBe('history_error');
  expect(result.current.loading).toBe(false);
  await act(async () => {
    await result.current.loadConversation('ok');
  });
  expect(result.current.error).toBeNull();
});
it('prevents duplicate sends and discards late stream events after reset', async () => {
  const gate = deferred<void>();
  vi.mocked(chatApi.sendMessage).mockReturnValue(
    (async function* () {
      await gate.promise;
      yield { kind: 'chunk' as const, text: 'old reply' };
    })(),
  );
  const { result } = renderHook(useChat);
  let first!: Promise<string | undefined>;
  act(() => {
    first = result.current.send('first');
    void result.current.send('duplicate');
  });
  expect(chatApi.sendMessage).toHaveBeenCalledTimes(1);
  act(() => result.current.reset());
  await act(async () => {
    gate.resolve();
    await first;
  });
  expect(result.current.messages).toEqual([]);
  expect(result.current.error).toBeNull();
});
it('marks partial replies as stopped after a network failure', async () => {
  vi.mocked(chatApi.sendMessage).mockReturnValue(
    (async function* () {
      yield { kind: 'chunk' as const, text: 'partial' };
      throw new Error();
    })(),
  );
  const { result } = renderHook(useChat);
  await act(async () => {
    await result.current.send('hello');
  });
  expect(result.current.messages[1]).toMatchObject({ content: 'partial', streaming: false });
  expect(result.current.error?.code).toBe('network_error');
});
it('does not send while loading history and ignores completion after unmount', async () => {
  const gate = deferred<ReturnType<typeof detail>>();
  vi.mocked(chatApi.getConversation).mockReturnValue(gate.promise);
  const { result, unmount } = renderHook(useChat);
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.loadConversation('old');
    void result.current.send('blocked');
  });
  expect(chatApi.sendMessage).not.toHaveBeenCalled();
  unmount();
  await act(async () => {
    gate.resolve(detail('old'));
    await pending;
  });
});
