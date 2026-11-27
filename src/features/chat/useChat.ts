import { useCallback, useEffect, useRef, useState } from 'react';
import { chatApi } from './api';
import type { MessagePublic } from './types';

/** A locally-rendered message. Assistant streaming text builds up in `content`. */
export interface ChatMessageView {
  id: string;
  role: MessagePublic['role'];
  content: string;
  provider?: string | null;
  /** True while the assistant reply is still streaming. */
  streaming?: boolean;
}

interface UseChatState {
  messages: ChatMessageView[];
  conversationId: string | null;
  sending: boolean;
  loading: boolean;
  error: { code: string; message: string } | null;
}

let localId = 0;
const nextId = () => `local-${++localId}`;

/**
 * Minimal chat state machine for a single conversation: append the user
 * message, stream the assistant reply, and surface a provider/error outcome.
 * Deliberately simple — no global cache; conversation history is loaded via
 * `loadConversation`.
 */
export function useChat() {
  const [state, setState] = useState<UseChatState>({
    messages: [],
    conversationId: null,
    sending: false,
    loading: false,
    error: null,
  });
  const abortRef = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const busy = useRef(false);

  useEffect(
    () => () => {
      generation.current += 1;
      abortRef.current?.abort();
    },
    [],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    generation.current += 1;
    busy.current = false;
    setState({ messages: [], conversationId: null, sending: false, loading: false, error: null });
  }, []);

  const loadConversation = useCallback(async (id: string) => {
    abortRef.current?.abort();
    const request = ++generation.current;
    busy.current = true;
    setState({ messages: [], conversationId: null, sending: false, loading: true, error: null });
    try {
      const detail = await chatApi.getConversation(id);
      if (request !== generation.current) return;
      setState({
        conversationId: detail.id,
        sending: false,
        loading: false,
        error: null,
        messages: detail.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          provider: m.provider,
        })),
      });
    } catch {
      if (request !== generation.current) return;
      setState((prev) => ({
        ...prev,
        loading: false,
        error: { code: 'history_error', message: 'Unable to load this conversation.' },
      }));
    } finally {
      if (request === generation.current) busy.current = false;
    }
  }, []);

  const send = useCallback(
    async (
      content: string,
      attachLatestScan = false,
      quoteSymbol?: string,
      includeDailyIndicators = false,
      includeFilings = false,
    ) => {
      const trimmed = content.trim();
      if (!trimmed || busy.current) return;
      busy.current = true;
      const request = ++generation.current;

      const assistantId = nextId();
      const userId = nextId();
      const controller = new AbortController();
      abortRef.current = controller;

      setState((prev) => ({
        ...prev,
        sending: true,
        error: null,
        messages: [
          ...prev.messages,
          { id: userId, role: 'user', content: trimmed },
          { id: assistantId, role: 'assistant', content: '', streaming: true },
        ],
      }));

      let errored: { code: string; message: string } | null = null;
      let completedId: string | undefined;
      try {
        for await (const event of chatApi.sendMessage(
          {
            conversationId: state.conversationId,
            content: trimmed,
            ...(attachLatestScan ? { attachLatestScan: true } : {}),
            ...(quoteSymbol ? { quoteSymbol } : {}),
            ...(quoteSymbol && includeDailyIndicators ? { includeDailyIndicators: true } : {}),
            ...(quoteSymbol && includeFilings ? { includeFilings: true } : {}),
          },
          { signal: controller.signal },
        )) {
          if (request !== generation.current) return;
          if (event.kind === 'context') {
            setState((prev) => ({
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === userId ? { ...m, content: event.content } : m,
              ),
            }));
          } else if (event.kind === 'chunk') {
            setState((prev) => ({
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + event.text } : m,
              ),
            }));
          } else if (event.kind === 'done') {
            completedId = event.conversationId;
            setState((prev) => ({
              ...prev,
              conversationId: event.conversationId,
              messages: prev.messages.map((m) =>
                m.id === assistantId ? { ...m, streaming: false, provider: event.provider } : m,
              ),
            }));
          } else {
            errored = { code: event.code, message: event.message };
          }
        }
      } catch {
        errored = { code: 'network_error', message: 'Connection interrupted.' };
      }

      if (request !== generation.current) return;
      if (!completedId && !errored) {
        errored = { code: 'network_error', message: 'Connection interrupted.' };
      }
      busy.current = false;
      setState((prev) => ({
        ...prev,
        sending: false,
        error: errored,
        // Drop the empty assistant placeholder if the turn failed before any text.
        messages: prev.messages
          .filter((m) => !(errored && m.id === assistantId && m.content === ''))
          .map((m) => (m.id === assistantId ? { ...m, streaming: false } : m)),
      }));
      return completedId;
    },
    [state.conversationId],
  );

  return {
    messages: state.messages,
    conversationId: state.conversationId,
    sending: state.sending,
    loading: state.loading,
    error: state.error,
    send,
    reset,
    loadConversation,
  };
}
