import { z } from 'zod';
import { apiStream } from './apiStream';
import { tokenStore } from '@/features/auth/tokenStore';
import { SseFrames } from './sseFrames';

afterEach(() => {
  vi.unstubAllGlobals();
  tokenStore.clear();
});

function response(parts: string[]) {
  return new Response(
    new ReadableStream({
      start(controller) {
        for (const part of parts) controller.enqueue(new TextEncoder().encode(part));
        controller.close();
      },
    }),
    { headers: { 'content-type': 'text/event-stream' } },
  );
}
async function collect() {
  const values: { phase: string }[] = [];
  for await (const value of apiStream(
    '/progress',
    z.object({ phase: z.string() }),
    new AbortController().signal,
  ))
    values.push(value);
  return values;
}
it('decodes fragmented status events, ignores heartbeats and sends auth only in headers', async () => {
  tokenStore.save({ accessToken: 'synthetic', refreshToken: 'refresh' });
  const fetcher = vi
    .fn()
    .mockResolvedValue(
      response([': heartbeat\n\nevent: sta', 'tus\ndata: {"phase":"complete"}\n\n']),
    );
  vi.stubGlobal('fetch', fetcher);
  expect(await collect()).toEqual([{ phase: 'complete' }]);
  expect(fetcher.mock.calls[0]![0]).not.toContain('synthetic');
  expect(fetcher.mock.calls[0]![1].headers.authorization).toBe('Bearer synthetic');
});
it('refreshes auth once then resumes the stream', async () => {
  tokenStore.save({ accessToken: 'old', refreshToken: 'refresh' });
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response('', { status: 401 }))
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ accessToken: 'new', refreshToken: 'r2', tokenType: 'bearer' })),
    )
    .mockResolvedValueOnce(response(['event: status\ndata: {"phase":"complete"}']));
  vi.stubGlobal('fetch', fetcher);
  expect(await collect()).toHaveLength(1);
  expect(fetcher).toHaveBeenCalledTimes(3);
});
it('rejects malformed status data and transport failures', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(response(['event: status\ndata: {"phase":4}\n\n']))
      .mockResolvedValueOnce(new Response('', { status: 503 })),
  );
  await expect(collect()).rejects.toThrow();
  await expect(collect()).rejects.toMatchObject({ status: 503 });
});
it('bounds framing memory and handles CRLF split across chunks', () => {
  const frames = new SseFrames();
  expect(frames.push('event: status\r')).toEqual([]);
  expect(frames.push('\ndata: {}\r\n\r\n')).toEqual(['event: status\ndata: {}']);
  expect(frames.flush()).toEqual([]);
  expect(() => frames.push('x'.repeat(65537))).toThrow('too large');
  expect(() => new SseFrames().push('x'.repeat(65537) + '\n\n')).toThrow('too large');
});
