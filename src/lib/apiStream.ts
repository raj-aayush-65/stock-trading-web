import type { z } from 'zod';
import { env } from '@/config/env';
import { tokenStore } from '@/features/auth/tokenStore';
import { ApiError, refreshSession } from './apiClient';
import { SseFrames } from './sseFrames';

/** Authenticated SSE GET; callers own reconnect policy, never URL credentials. */
export async function* apiStream<T>(
  path: string,
  schema: z.ZodType<T>,
  signal: AbortSignal,
  retried = false,
  event = 'status',
): AsyncGenerator<T> {
  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    signal,
    headers: {
      accept: 'text/event-stream',
      ...(tokenStore.access ? { authorization: `Bearer ${tokenStore.access}` } : {}),
    },
  });
  if (response.status === 401 && !retried && tokenStore.refresh && (await refreshSession())) {
    await response.body?.cancel();
    yield* apiStream(path, schema, signal, true, event);
    return;
  }
  if (!response.ok || !response.body) throw new ApiError(response.status, 'Stream unavailable');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const frames = new SseFrames();
  function parse(frame: string): T[] {
    const lines = frame.split('\n');
    if (!lines.some((line) => line.trim() === `event: ${event}`)) return [];
    const data = lines
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .join('\n');
    return [schema.parse(JSON.parse(data))];
  }
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      for (const frame of frames.push(decoder.decode(value, { stream: true }))) yield* parse(frame);
    }
    for (const frame of frames.push(decoder.decode())) yield* parse(frame);
    for (const frame of frames.flush()) yield* parse(frame);
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
