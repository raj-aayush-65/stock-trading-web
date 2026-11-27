import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useChat } from './useChat';
import type { StreamEvent } from './types';

// vi.hoisted so these mock fns exist before the hoisted vi.mock factory runs.
const { sendMessage, getConversation } = vi.hoisted(() => ({
  sendMessage: vi.fn(),
  getConversation: vi.fn(),
}));

vi.mock('./api', () => ({
  chatApi: {
    sendMessage: (...args: unknown[]) => sendMessage(...args),
    getConversation: (...args: unknown[]) => getConversation(...args),
  },
}));

/** Build an async iterable from a fixed list of events. */
function stream(events: StreamEvent[]): AsyncIterable<StreamEvent> {
  return {
    async *[Symbol.asyncIterator]() {
      for (const e of events) yield e;
    },
  };
}

describe('useChat', () => {
  beforeEach(() => {
    sendMessage.mockReset();
    getConversation.mockReset();
  });

  it('appends user + assistant messages and streams text', async () => {
    sendMessage.mockReturnValue(
      stream([
        { kind: 'chunk', text: 'Hello ' },
        { kind: 'chunk', text: 'world' },
        { kind: 'done', conversationId: 'c1', provider: 'groq' },
      ]),
    );
    const { result } = renderHook(() => useChat());

    await act(async () => {
      await result.current.send('Analyze AAPL');
    });

    expect(result.current.messages.map((m) => m.role)).toEqual(['user', 'assistant']);
    expect(result.current.messages[0].content).toBe('Analyze AAPL');
    expect(result.current.messages[1].content).toBe('Hello world');
    expect(result.current.messages[1].provider).toBe('groq');
    expect(result.current.conversationId).toBe('c1');
    expect(result.current.sending).toBe(false);
  });

  it('ignores empty/whitespace input', async () => {
    const { result } = renderHook(() => useChat());
    await act(async () => {
      await result.current.send('   ');
    });
    expect(result.current.messages).toHaveLength(0);
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('requests evidence explicitly and replaces only the current user message', async () => {
    sendMessage.mockReturnValue(
      stream([
        { kind: 'context', content: 'Explain with evidence' },
        { kind: 'chunk', text: 'Answer' },
        { kind: 'done', conversationId: 'c1', provider: 'groq' },
      ]),
    );
    const { result } = renderHook(() => useChat());
    await act(async () => {
      await result.current.send('Explain', true);
    });
    expect(sendMessage).toHaveBeenCalledWith(
      { conversationId: null, content: 'Explain', attachLatestScan: true },
      expect.anything(),
    );
    expect(result.current.messages.map((m) => m.content)).toEqual([
      'Explain with evidence',
      'Answer',
    ]);
  });

  it('surfaces a provider error and drops the empty assistant placeholder', async () => {
    sendMessage.mockReturnValue(
      stream([{ kind: 'error', code: 'no_ai_provider', message: 'nope' }]),
    );
    const { result } = renderHook(() => useChat());

    await act(async () => {
      await result.current.send('hi');
    });

    expect(result.current.error).toEqual({ code: 'no_ai_provider', message: 'nope' });
    // user message stays; empty assistant placeholder removed.
    expect(result.current.messages.map((m) => m.role)).toEqual(['user']);
  });

  it('reuses the conversation id on a second turn', async () => {
    sendMessage
      .mockReturnValueOnce(
        stream([
          { kind: 'chunk', text: 'one' },
          { kind: 'done', conversationId: 'c1', provider: 'groq' },
        ]),
      )
      .mockReturnValueOnce(
        stream([
          { kind: 'chunk', text: 'two' },
          { kind: 'done', conversationId: 'c1', provider: 'groq' },
        ]),
      );
    const { result } = renderHook(() => useChat());

    await act(async () => {
      await result.current.send('first');
    });
    await act(async () => {
      await result.current.send('second');
    });

    expect(sendMessage).toHaveBeenLastCalledWith(
      { conversationId: 'c1', content: 'second' },
      expect.objectContaining({ signal: expect.anything() }),
    );
  });

  it('loads an existing conversation', async () => {
    getConversation.mockResolvedValue({
      id: 'c9',
      title: 'Prior',
      createdAt: '2026-11-07T00:00:00+00:00',
      updatedAt: '2026-11-07T00:00:00+00:00',
      messages: [
        {
          id: 'm1',
          role: 'user',
          content: 'hey',
          provider: null,
          createdAt: '2026-11-07T00:00:00+00:00',
        },
      ],
    });
    const { result } = renderHook(() => useChat());
    await act(async () => {
      await result.current.loadConversation('c9');
    });
    expect(result.current.conversationId).toBe('c9');
    expect(result.current.messages).toHaveLength(1);
  });

  it('reports a stream that closes without a final event and keeps the visible text', async () => {
    sendMessage.mockReturnValue(stream([{ kind: 'chunk', text: 'Partial answer' }]));
    const { result } = renderHook(() => useChat());
    await act(async () => {
      await result.current.send('Explain this stock');
    });
    expect(result.current.error?.code).toBe('network_error');
    expect(result.current.messages.at(-1)).toMatchObject({
      content: 'Partial answer',
      streaming: false,
    });
  });

  it('reset clears state', async () => {
    sendMessage.mockReturnValue(stream([{ kind: 'done', conversationId: 'c1', provider: null }]));
    const { result } = renderHook(() => useChat());
    await act(async () => {
      await result.current.send('hi');
    });
    act(() => {
      result.current.reset();
    });
    await waitFor(() => expect(result.current.messages).toHaveLength(0));
    expect(result.current.conversationId).toBeNull();
  });
});
