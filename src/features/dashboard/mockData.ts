/**
 * SAMPLE data for the post-login dashboard. This is obviously-fake placeholder
 * content to exercise the UI (skeletons, lists, layout) — it is NOT live market
 * data and must always be labeled as sample. Real market data arrives later via
 * provider adapters.
 */

export interface MockTicker {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
}

const SAMPLE: MockTicker[] = [
  { symbol: 'SNDG', name: 'Sample Nologic DG', price: 182.34, changePct: 1.24 },
  { symbol: 'ACME', name: 'Acme Placeholder Co', price: 64.1, changePct: -0.86 },
  { symbol: 'DEMO', name: 'Demo Industries', price: 405.77, changePct: 0.42 },
  { symbol: 'TEST', name: 'Testware Holdings', price: 23.9, changePct: -2.11 },
  { symbol: 'MOCK', name: 'Mock Markets Inc', price: 118.56, changePct: 3.05 },
];

/** Simulates a slow fetch so the skeleton loader is visible. */
export function fetchMockWatchlist(): Promise<MockTicker[]> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(SAMPLE), 900);
  });
}
