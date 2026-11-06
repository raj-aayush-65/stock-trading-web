import { z } from 'zod';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest } from './apiClient';
import { tokenStore } from '@/features/auth/tokenStore';

function mockFetchOnce(status: number, body: unknown) {
  return vi.fn().mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('apiRequest', () => {
  it('returns parsed JSON on success', async () => {
    vi.stubGlobal('fetch', mockFetchOnce(200, { hello: 'world' }));
    const data = await apiRequest('/x', z.object({ hello: z.string() }), { auth: false });
    expect(data).toEqual({ hello: 'world' });
  });

  it('attaches the bearer token when authed', async () => {
    tokenStore.save({ accessToken: 'tok', refreshToken: 'r' });
    const fetchMock = mockFetchOnce(200, {});
    vi.stubGlobal('fetch', fetchMock);

    await apiRequest('/secure', z.unknown());

    const headers = fetchMock.mock.calls[0][1].headers as Record<string, string>;
    expect(headers.authorization).toBe('Bearer tok');
  });

  it('returns undefined for 204 responses', async () => {
    vi.stubGlobal('fetch', mockFetchOnce(204, null));
    const data = await apiRequest('/x', z.unknown(), { auth: false });
    expect(data).toBeUndefined();
  });

  it('throws ApiError carrying the error envelope', async () => {
    const envelope = {
      error: { code: 'bad', message: 'nope', fieldErrors: [{ field: 'email', message: 'x' }] },
    };
    vi.stubGlobal('fetch', mockFetchOnce(422, envelope));

    await expect(apiRequest('/x', z.unknown(), { auth: false })).rejects.toMatchObject({
      status: 422,
      body: envelope,
    });
  });

  it('throws a generic ApiError when the body is not an envelope', async () => {
    vi.stubGlobal('fetch', mockFetchOnce(500, 'boom'));
    const error = await apiRequest('/x', z.unknown(), { auth: false }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(500);
  });

  it('refreshes once on 401 then retries', async () => {
    tokenStore.save({ accessToken: 'old', refreshToken: 'r1' });
    const fetchMock = vi
      .fn()
      // first protected call -> 401
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) })
      // refresh call -> new tokens
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ accessToken: 'new', refreshToken: 'r2', tokenType: 'bearer' }),
      })
      // retried protected call -> 200
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) });
    vi.stubGlobal('fetch', fetchMock);

    const data = await apiRequest('/secure', z.object({ ok: z.boolean() }));
    expect(data).toEqual({ ok: true });
    expect(tokenStore.access).toBe('new');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('clears tokens when refresh fails', async () => {
    tokenStore.save({ accessToken: 'old', refreshToken: 'r1' });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/secure', z.unknown())).rejects.toBeInstanceOf(ApiError);
    expect(tokenStore.access).toBeNull();
  });
});

it('rejects malformed successful responses', async () => {
  vi.stubGlobal('fetch', mockFetchOnce(200, { count: 'wrong' }));
  await expect(apiRequest('/x', z.object({ count: z.number() }))).rejects.toThrow();
});

it('preserves credentials on a transient refresh outage', async () => {
  tokenStore.save({ accessToken: 'old', refreshToken: 'r1' });
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) }),
  );
  await expect(apiRequest('/x', z.unknown())).rejects.toMatchObject({ status: 503 });
  expect(tokenStore.refresh).toBe('r1');
});

it('aborts requests at the deadline', async () => {
  vi.useFakeTimers();
  vi.stubGlobal(
    'fetch',
    vi.fn(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options.signal.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        }),
    ),
  );
  try {
    const pending = expect(apiRequest('/x', z.unknown(), { timeoutMs: 20 })).rejects.toMatchObject({
      name: 'AbortError',
    });
    await vi.advanceTimersByTimeAsync(20);
    await pending;
  } finally {
    vi.useRealTimers();
  }
});

it('rejects malformed refresh tokens without persisting them', async () => {
  tokenStore.save({ accessToken: 'old', refreshToken: 'r1' });
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ accessToken: 123 }) }),
  );
  await expect(apiRequest('/x', z.unknown())).rejects.toThrow();
  expect(tokenStore.refresh).toBe('r1');
});
