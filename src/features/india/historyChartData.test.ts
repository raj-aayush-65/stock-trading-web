import { historyCandles } from './historyChartData';
import type { HistoryView } from './history';

const row: HistoryView['candles'][number] = {
  time: '2026-11-16T04:00:00Z',
  open: '10',
  high: '12',
  low: '9',
  close: '11',
  volume: 1,
};

it('maps the returned candles without filling gaps', () => {
  const next = { ...row, time: '2026-11-16T04:15:00Z' };
  expect(historyCandles({ candles: [row, next] })).toEqual([
    { time: Date.parse(row.time) / 1000, open: 10, high: 12, low: 9, close: 11 },
    { time: Date.parse(next.time) / 1000, open: 10, high: 12, low: 9, close: 11 },
  ]);
});

it('rejects invalid numbers and non-increasing timestamps instead of changing data', () => {
  expect(historyCandles({ candles: [row, row] })).toBeNull();
  expect(historyCandles({ candles: [{ ...row, open: '1e999' }] })).toBeNull();
  expect(historyCandles({ candles: [{ ...row, low: '11' }] })).toBeNull();
});
