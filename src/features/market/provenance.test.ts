import { describe, expect, it } from 'vitest';
import { freshnessView, hasQualityWarning, sourceLabel } from './provenance';
import type { Provenance } from './types';

function prov(partial: Partial<Provenance> = {}): Provenance {
  return {
    source: 'alpaca',
    asOf: '2026-11-07T15:00:00+00:00',
    ingestedAt: '2026-11-07T15:00:01+00:00',
    feed: 'iex',
    delayStatus: 'delayed',
    marketTimezone: 'America/New_York',
    coverage: null,
    warnings: [],
    ...partial,
  };
}

describe('freshnessView', () => {
  it('describes realtime feed capability without claiming the observation is live', () => {
    expect(freshnessView(prov({ delayStatus: 'realtime' }))).toEqual({
      label: 'Real-time feed',
      severity: 'info',
    });
  });

  it('maps delayed and eod to info', () => {
    expect(freshnessView(prov({ delayStatus: 'delayed' })).severity).toBe('info');
    expect(freshnessView(prov({ delayStatus: 'eod' })).label).toBe('End of day');
  });

  it('maps unknown to a warning', () => {
    expect(freshnessView(prov({ delayStatus: 'unknown' })).severity).toBe('warning');
  });
});

describe('sourceLabel', () => {
  it('combines source and feed when they differ', () => {
    expect(sourceLabel(prov({ source: 'alpaca', feed: 'iex' }))).toBe('alpaca · iex');
  });

  it('shows only source when feed equals source', () => {
    expect(sourceLabel(prov({ source: 'twelvedata', feed: 'twelvedata' }))).toBe('twelvedata');
  });
});

describe('hasQualityWarning', () => {
  it('is true when warnings present', () => {
    expect(hasQualityWarning(prov({ warnings: ['stale'] }))).toBe(true);
  });

  it('is true on partial coverage', () => {
    expect(hasQualityWarning(prov({ coverage: 'partial' }))).toBe(true);
  });

  it('is false when clean', () => {
    expect(hasQualityWarning(prov())).toBe(false);
  });
});
