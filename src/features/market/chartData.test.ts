import { describe, expect, it } from 'vitest';
import { toCandles } from './chartData';
import type { Bar } from './types';

function bar(partial: Partial<Bar>): Bar {
  return {
    timestamp: '2026-11-05T00:00:00+00:00',
    open: '1',
    high: '2',
    low: '0.5',
    close: '1.5',
    volume: 100,
    ...partial,
  };
}

describe('toCandles', () => {
  it('maps bars to candlestick points with epoch-second time', () => {
    const points = toCandles([bar({ timestamp: '2026-11-05T00:00:00+00:00' })]);
    expect(points).toHaveLength(1);
    expect(points[0]).toMatchObject({ open: 1, high: 2, low: 0.5, close: 1.5 });
    expect(points[0].time).toBe(Math.floor(Date.parse('2026-11-05T00:00:00+00:00') / 1000));
  });

  it('drops bars with invalid timestamps or prices (never fabricates)', () => {
    const points = toCandles([
      bar({ timestamp: 'not-a-date' }),
      bar({ open: 'NaN' }),
      bar({ timestamp: '2026-11-06T00:00:00+00:00' }),
    ]);
    expect(points).toHaveLength(1);
  });

  it('sorts ascending by time', () => {
    const points = toCandles([
      bar({ timestamp: '2026-11-07T00:00:00+00:00' }),
      bar({ timestamp: '2026-11-05T00:00:00+00:00' }),
      bar({ timestamp: '2026-11-06T00:00:00+00:00' }),
    ]);
    const times = points.map((p) => p.time as number);
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it('de-duplicates by time keeping the last value', () => {
    const points = toCandles([
      bar({ timestamp: '2026-11-05T00:00:00+00:00', close: '1.5' }),
      bar({ timestamp: '2026-11-05T00:00:00+00:00', close: '9.9' }),
    ]);
    expect(points).toHaveLength(1);
    expect(points[0].close).toBe(9.9);
  });
});
