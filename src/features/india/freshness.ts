import type { PriceFreshness } from './StatusStrip';
import type { Provenance } from './prices';

/**
 * How fresh a price snapshot is, from when our server received it and the
 * published session at that moment. The provider sends no exchange timestamp,
 * so a "fresh" snapshot still has an unknown delay.
 */
export function priceFreshness(provenance: Provenance | undefined, nowMs: number): PriceFreshness {
  if (!provenance) return { state: 'none' };
  const received = Date.parse(provenance.receivedAt);
  if (Number.isNaN(received)) return { state: 'unknown' };
  if (provenance.sessionAtReceipt === 'unknown') {
    return { state: 'unknown', receivedAt: provenance.receivedAt };
  }
  if (provenance.sessionAtReceipt !== 'open') {
    return { state: 'old', receivedAt: provenance.receivedAt };
  }
  const ageMs = nowMs - received;
  return {
    state: ageMs > provenance.freshForSeconds * 1000 ? 'old' : 'fresh',
    receivedAt: provenance.receivedAt,
  };
}
