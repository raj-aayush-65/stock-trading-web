import { ApiError } from '@/lib/apiClient';

/** Only render outbound filing links that actually point at SEC.gov over HTTPS. */
export function isSecUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'sec.gov' || parsed.hostname.endsWith('.sec.gov'))
    );
  } catch {
    return false;
  }
}

export type FilingsFailure = 'not_configured' | 'not_found' | 'unavailable';

/** Map a failed filings request to a distinct, honest UI state. */
export function classifyFilingsError(error: unknown): FilingsFailure {
  const code = error instanceof ApiError ? error.body?.error.code : undefined;
  if (code === 'sec_not_configured') return 'not_configured';
  if (code === 'sec_symbol_not_found') return 'not_found';
  return 'unavailable';
}
