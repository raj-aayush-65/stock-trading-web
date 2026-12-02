import type { CandlestickData, UTCTimestamp } from 'lightweight-charts';
import type { HistoryView } from './history';

export function historyCandles(history: Pick<HistoryView, 'candles'>): CandlestickData[] | null {
  const candles: CandlestickData[] = [];
  let previous = -Infinity;
  for (const row of history.candles) {
    const time = Date.parse(row.time) / 1000;
    const [open, high, low, close] = [row.open, row.high, row.low, row.close].map(Number);
    if (
      !Number.isInteger(time) ||
      time <= previous ||
      ![open, high, low, close].every(Number.isFinite) ||
      low <= 0 ||
      high < Math.max(open, close) ||
      low > Math.min(open, close)
    ) {
      return null;
    }
    candles.push({ time: time as UTCTimestamp, open, high, low, close });
    previous = time;
  }
  return candles;
}
