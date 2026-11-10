import { env } from '@/config/env';
import { apiRequest, refreshSession } from '@/lib/apiClient';
import { tokenStore } from '@/features/auth/tokenStore';
import { noContentSchema } from '@/features/auth/contracts';
import { conversationDetailSchema, conversationListSchema } from './contracts';
import { SseParser } from './sse';
import type { ConversationDetail, ConversationSummary, StreamEvent } from './types';

export const chatApi = {
  listConversations(): Promise<{ conversations: ConversationSummary[] }> {
    return apiRequest('/api/v1/chat/conversations', conversationListSchema);
  },

  getConversation(id: string): Promise<ConversationDetail> {
    return apiRequest(
      `/api/v1/chat/conversations/${encodeURIComponent(id)}`,
      conversationDetailSchema,
    );
  },

  deleteConversation(id: string): Promise<void> {
    return apiRequest(`/api/v1/chat/conversations/${encodeURIComponent(id)}`, noContentSchema, {
      method: 'DELETE',
    });
  },

  /**
   * Send a message and stream the assistant reply as an async iterable of
   * events. Uses fetch directly (the shared apiClient buffers the whole body,
   * which is wrong for streaming). Injects the bearer token and, on a 401,
   * does one refresh-and-retry — the same contract as apiClient.
   */
  sendMessage(
    input: {
      conversationId?: string | null;
      content: string;
      attachLatestScan?: boolean;
      quoteSymbol?: string;
      includeDailyIndicators?: boolean;
      includeFilings?: boolean;
    },
    options: { signal?: AbortSignal } = {},
  ): AsyncIterable<StreamEvent> {
    return streamMessage(input, options);
  },
};

async function* streamMessage(
  input: {
    conversationId?: string | null;
    content: string;
    attachLatestScan?: boolean;
    quoteSymbol?: string;
    includeDailyIndicators?: boolean;
    includeFilings?: boolean;
  },
  options: { signal?: AbortSignal },
  retry = false,
): AsyncGenerator<StreamEvent> {
  const response = await fetch(`${env.apiBaseUrl}/api/v1/chat/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'text/event-stream',
      ...(tokenStore.access ? { authorization: `Bearer ${tokenStore.access}` } : {}),
    },
    body: JSON.stringify({ ...input, conversationId: input.conversationId ?? null }),
    signal: options.signal,
  });

  if (response.status === 401 && !retry && tokenStore.refresh) {
    const refreshed = await refreshSession();
    if (refreshed) {
      yield* streamMessage(input, options, true);
      return;
    }
  }

  if (!response.ok || !response.body) {
    yield {
      kind: 'error',
      code: 'request_failed',
      message: `Request failed (${response.status})`,
    };
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const parser = new SseParser();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      for (const event of parser.push(decoder.decode(value, { stream: true }))) {
        yield event;
      }
    }
    for (const event of parser.flush()) yield event;
  } finally {
    reader.releaseLock();
  }
}
