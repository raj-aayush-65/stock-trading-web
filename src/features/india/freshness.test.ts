import { priceFreshness } from './freshness';
import type { Provenance } from './prices';

const base: Provenance = {
  provider: 'indstocks',
  endpoint: 'e',
  receivedAt: '2026-12-01T04:30:00Z',
  sourceTime: null,
  sourceTimeNote: 'n',
  delayStatus: 'unknown',
  sessionAtReceipt: 'open',
  freshForSeconds: 60,
  cached: false,
};
const received = Date.parse(base.receivedAt);

it('is fresh only while the market was scheduled open and within the window', () => {
  expect(priceFreshness(undefined, received)).toEqual({ state: 'none' });
  expect(priceFreshness(base, received + 30_000).state).toBe('fresh');
  expect(priceFreshness(base, received + 61_000).state).toBe('old');
  expect(priceFreshness({ ...base, sessionAtReceipt: 'closed' }, received).state).toBe('old');
  expect(priceFreshness({ ...base, sessionAtReceipt: 'holiday' }, received).state).toBe('old');
  expect(priceFreshness({ ...base, sessionAtReceipt: 'unknown' }, received).state).toBe('unknown');
  expect(priceFreshness({ ...base, receivedAt: 'bad' }, received).state).toBe('unknown');
});
