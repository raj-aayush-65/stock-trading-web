import {
  chunkEventSchema,
  contextEventSchema,
  doneEventSchema,
  errorEventSchema,
} from './contracts';
import type { StreamEvent } from './types';

/**
 * Incremental Server-Sent-Events parser for the chat stream.
 *
 * SSE frames are separated by a blank line; each frame has `event:` and `data:`
 * lines. This parser is a pure transform over text fragments so it can be unit
 * tested without a network: feed it fragments via `push`, and it returns the
 * fully-parsed events contained in what it has seen so far. Call `flush` at the
 * end to drain a trailing frame that was not newline-terminated.
 */
export class SseParser {
  private buffer = '';

  push(fragment: string): StreamEvent[] {
    this.buffer += fragment;
    const events: StreamEvent[] = [];
    let sep = this.buffer.indexOf('\n\n');
    while (sep !== -1) {
      const frame = this.buffer.slice(0, sep);
      this.buffer = this.buffer.slice(sep + 2);
      const parsed = parseFrame(frame);
      if (parsed) events.push(parsed);
      sep = this.buffer.indexOf('\n\n');
    }
    return events;
  }

  flush(): StreamEvent[] {
    const remaining = this.buffer.trim();
    this.buffer = '';
    if (!remaining) return [];
    const parsed = parseFrame(remaining);
    return parsed ? [parsed] : [];
  }
}

function parseFrame(frame: string): StreamEvent | null {
  let event = 'message';
  const dataLines: string[] = [];
  for (const rawLine of frame.split('\n')) {
    const line = rawLine.replace(/\r$/, '');
    if (line.startsWith('event:')) event = line.slice('event:'.length).trim();
    else if (line.startsWith('data:')) dataLines.push(line.slice('data:'.length).trim());
  }
  if (dataLines.length === 0) return null;

  let json: unknown;
  try {
    json = JSON.parse(dataLines.join('\n'));
  } catch {
    return null;
  }
  return toEvent(event, json);
}

function toEvent(event: string, json: unknown): StreamEvent | null {
  if (event === 'context') {
    const r = contextEventSchema.safeParse(json);
    return r.success ? { kind: 'context', content: r.data.content } : null;
  }
  if (event === 'chunk') {
    const r = chunkEventSchema.safeParse(json);
    return r.success ? { kind: 'chunk', text: r.data.text } : null;
  }
  if (event === 'done') {
    const r = doneEventSchema.safeParse(json);
    return r.success
      ? { kind: 'done', conversationId: r.data.conversationId, provider: r.data.provider ?? null }
      : null;
  }
  if (event === 'error') {
    const r = errorEventSchema.safeParse(json);
    return r.success ? { kind: 'error', code: r.data.code, message: r.data.message } : null;
  }
  return null;
}
