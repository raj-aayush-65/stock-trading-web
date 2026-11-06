import { env } from '@/config/env';
import { tokenStore } from '@/features/auth/tokenStore';
import type { z } from 'zod';
import { authTokensSchema } from '@/features/auth/contracts';
import { type ApiErrorResponse, isApiErrorResponse } from './apiError';

/** Thrown for any non-2xx response, carrying the parsed error envelope. */
export class ApiError extends Error {
  readonly status: number;
  readonly body?: ApiErrorResponse;

  constructor(status: number, message: string, body?: ApiErrorResponse) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

interface RequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  method?: string;
  body?: unknown;
  /** Attach the access token. Default true; set false for auth endpoints. */
  auth?: boolean;
  /** Internal: prevents infinite refresh recursion. */
  _retry?: boolean;
}

// Single in-flight refresh shared by all concurrent 401s.
let refreshPromise: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const refreshToken = tokenStore.refresh;
  if (!refreshToken) return false;
  const res = await boundedFetch(`${env.apiBaseUrl}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (res.status === 401 || res.status === 403) {
    tokenStore.clear();
    return false;
  }
  if (!res.ok) throw await parseError(res);
  const tokens = authTokensSchema.parse(await res.json());
  tokenStore.save(tokens);
  return true;
}

async function parseError(res: Pick<Response, 'status' | 'json'>): Promise<ApiError> {
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    body = undefined;
  }
  if (isApiErrorResponse(body)) {
    return new ApiError(res.status, body.error.message, body);
  }
  return new ApiError(res.status, `Request failed (${res.status})`);
}

export async function apiRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, auth = true, _retry = false } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (auth && tokenStore.access) headers.authorization = `Bearer ${tokenStore.access}`;

  const res = await boundedFetch(
    `${env.apiBaseUrl}${path}`,
    {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: options.signal,
    },
    options.timeoutMs,
  );

  // Transparent refresh on a single 401, then retry once.
  if (res.status === 401 && auth && !_retry && tokenStore.refresh) {
    refreshPromise ??= doRefresh().finally(() => {
      refreshPromise = null;
    });
    const refreshed = await refreshPromise;
    if (refreshed) {
      return apiRequest<T>(path, schema, { ...options, _retry: true });
    }
  }

  if (!res.ok) throw await parseError(res);
  return schema.parse(res.status === 204 ? undefined : await res.json());
}

async function boundedFetch(
  url: string,
  init: RequestInit,
  timeoutMs = 30000,
): Promise<Pick<Response, 'status' | 'ok' | 'json'>> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);
  init.signal?.addEventListener('abort', abort, { once: true });
  if (init.signal?.aborted) abort();
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const body: unknown =
      response.status === 204 ? undefined : await response.json().catch(() => undefined);
    // Consume once, while the abort deadline is active; preserve the response interface.
    return { ok: response.ok, status: response.status, json: async () => body };
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener('abort', abort);
  }
}

export async function refreshSession(): Promise<boolean> {
  refreshPromise ??= doRefresh().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}
