import type { Provenance } from './types';

/** How to present a feed's freshness — drives the badge color + label. */
export interface FreshnessView {
  label: string;
  /** Maps to the UI severity (info for delayed/eod, success for realtime). */
  severity: 'success' | 'info' | 'warning';
}

/**
 * Turn a provenance delay status into a user-facing freshness badge. We never
 * label delayed/EOD data as live — that distinction is the whole point of the
 * provenance envelope.
 */
export function freshnessView(p: Provenance): FreshnessView {
  switch (p.delayStatus) {
    case 'realtime':
      return { label: 'Real-time feed', severity: 'info' };
    case 'delayed':
      return { label: 'Delayed', severity: 'info' };
    case 'eod':
      return { label: 'End of day', severity: 'info' };
    default:
      return { label: 'Unknown freshness', severity: 'warning' };
  }
}

/** A concise "source · feed" attribution string. */
export function sourceLabel(p: Provenance): string {
  return p.feed && p.feed !== p.source ? `${p.source} · ${p.feed}` : p.source;
}

/** Whether the payload reported any data-quality warnings or partial coverage. */
export function hasQualityWarning(p: Provenance): boolean {
  return p.warnings.length > 0 || (p.coverage ?? '') === 'partial';
}
