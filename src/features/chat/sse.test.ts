import { describe, expect, it } from 'vitest';
import { SseParser } from './sse';

describe('SseParser', () => {
  it('validates attached context frames', () => {
    const parser = new SseParser();
    expect(parser.push('event: context\ndata: {"content":"snapshot"}\n\n')).toEqual([
      { kind: 'context', content: 'snapshot' },
    ]);
    expect(parser.push('event: context\ndata: {"content":42}\n\n')).toEqual([]);
  });
  it('parses complete chunk frames', () => {
    const parser = new SseParser();
    const events = parser.push(
      'event: chunk\ndata: {"text":"Hel"}\n\nevent: chunk\ndata: {"text":"lo"}\n\n',
    );
    expect(events).toEqual([
      { kind: 'chunk', text: 'Hel' },
      { kind: 'chunk', text: 'lo' },
    ]);
  });

  it('reassembles a frame split across two fragments', () => {
    const parser = new SseParser();
    expect(parser.push('event: chunk\ndata: {"te')).toEqual([]);
    expect(parser.push('xt":"hi"}\n\n')).toEqual([{ kind: 'chunk', text: 'hi' }]);
  });

  it('parses a done frame with provider', () => {
    const parser = new SseParser();
    const events = parser.push('event: done\ndata: {"conversationId":"c1","provider":"groq"}\n\n');
    expect(events).toEqual([{ kind: 'done', conversationId: 'c1', provider: 'groq' }]);
  });

  it('treats a null/missing provider as null', () => {
    const parser = new SseParser();
    const events = parser.push('event: done\ndata: {"conversationId":"c1","provider":null}\n\n');
    expect(events).toEqual([{ kind: 'done', conversationId: 'c1', provider: null }]);
  });

  it('parses an error frame', () => {
    const parser = new SseParser();
    const events = parser.push(
      'event: error\ndata: {"code":"no_ai_provider","message":"nope"}\n\n',
    );
    expect(events).toEqual([{ kind: 'error', code: 'no_ai_provider', message: 'nope' }]);
  });

  it('ignores malformed json and unknown events', () => {
    const parser = new SseParser();
    expect(parser.push('event: chunk\ndata: not-json\n\n')).toEqual([]);
    expect(parser.push('event: mystery\ndata: {"text":"x"}\n\n')).toEqual([]);
  });

  it('ignores frames without data lines', () => {
    const parser = new SseParser();
    expect(parser.push('event: ping\n\n')).toEqual([]);
  });

  it('tolerates CRLF line endings', () => {
    const parser = new SseParser();
    const events = parser.push('event: chunk\r\ndata: {"text":"hi"}\r\n\n');
    expect(events).toEqual([{ kind: 'chunk', text: 'hi' }]);
  });

  it('flush drains a trailing frame without a blank-line terminator', () => {
    const parser = new SseParser();
    expect(parser.push('event: chunk\ndata: {"text":"end"}')).toEqual([]);
    expect(parser.flush()).toEqual([{ kind: 'chunk', text: 'end' }]);
  });

  it('flush returns nothing when the buffer is empty', () => {
    const parser = new SseParser();
    expect(parser.flush()).toEqual([]);
  });
});
