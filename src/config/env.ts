/**
 * Typed access to Vite environment variables.
 * Only variables prefixed with VITE_ are exposed to the client bundle.
 * Never put secrets here — anything referenced ends up in the browser.
 */
export const env = {
  apiBaseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  appEnv: import.meta.env.VITE_APP_ENV ?? 'development',
} as const;
