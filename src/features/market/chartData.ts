import type { CandlestickData, UTCTimestamp } from 'lightweight-charts';
import type { Bar } from './types';

/**
 * Map backend bars (Decimal strings + ISO timestamps) to lightweight-charts
 * candlestick points. Invalid/unparseable bars are dropped — never fabricated
 * or interpolated, matching the no-fake-data rule. Output is sorted ascending
 * and de-duplicated by time (the library requires strictly increasing time).
 */
export function toCandles(bars: Bar[]): CandlestickData[] {
  const points: CandlestickData[] = [];
  for (const bar of bars) {
    const ms = Date.parse(bar.timestamp);
    const open = Number(bar.open);
    const high = Number(bar.high);
    const low = Number(bar.low);
    const close = Number(bar.close);
    if (Number.isNaN(ms) || [open, high, low, close].some((n) => Number.isNaN(n))) {
      continue;
    }
    points.push({
      time: Math.floor(ms / 1000) as UTCTimestamp,
      open,
      high,
      low,
      close,
    });
  }
  points.sort((a, b) => (a.time as number) - (b.time as number));
  // De-duplicate by time, keeping the last occurrence.
  const deduped: CandlestickData[] = [];
  for (const point of points) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.time === point.time) deduped[deduped.length - 1] = point;
    else deduped.push(point);
  }
  return deduped;
}
