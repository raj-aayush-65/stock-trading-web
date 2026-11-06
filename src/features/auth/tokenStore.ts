import type { AuthTokens } from './types';

/**
 * Token persistence for the web client.
 *
 * Trade-off: localStorage is readable by JS (XSS risk) but is the pragmatic
 * choice for a SPA talking to a separate API host. The backend uses short-lived
 * access tokens + rotating refresh tokens to limit the blast radius. If we later
 * co-host or add a BFF, move refresh tokens to httpOnly cookies.
 */
const ACCESS_KEY = 'st.accessToken';
const REFRESH_KEY = 'st.refreshToken';

export const tokenStore = {
  get access(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  },
  save(tokens: Pick<AuthTokens, 'accessToken' | 'refreshToken'>): void {
    localStorage.setItem(ACCESS_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  },
  clear(): void {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
} as const;
