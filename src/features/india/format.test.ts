import { formatIndiaTimestamp, formatStrike, kindLabel, pageCount, trimDecimal } from './format';

it('removes needless zeroes without rounding or float conversion', () => {
  expect(trimDecimal('24500.00')).toBe('24500');
  expect(trimDecimal('24512.50')).toBe('24512.5');
  expect(trimDecimal('0.05')).toBe('0.05');
  expect(trimDecimal('5')).toBe('5');
  expect(trimDecimal('100')).toBe('100');
  expect(trimDecimal('1e5')).toBe('1e5');
});

it('formats strikes with Indian grouping and keeps real decimals', () => {
  expect(formatStrike('24500.00')).toBe('24,500');
  expect(formatStrike('2450000')).toBe('24,50,000');
  expect(formatStrike('24512.50')).toBe('24,512.5');
  expect(formatStrike('-5.0')).toBe('-5');
  expect(formatStrike(null)).toBe('—');
  expect(formatStrike(undefined)).toBe('—');
  expect(formatStrike('n/a')).toBe('n/a');
});

it('formats UTC instants as IST without shifting twice', () => {
  expect(formatIndiaTimestamp('2026-11-17T06:00:00Z')).toContain('17 Nov 2026');
  expect(formatIndiaTimestamp('2026-11-17T06:00:00Z')).toContain('11:30');
  expect(formatIndiaTimestamp('2026-11-17T06:00:00Z')).toContain('IST');
  expect(formatIndiaTimestamp(null)).toBe('—');
  expect(formatIndiaTimestamp('not-a-date')).toBe('—');
});

it('computes bounded pagination counts', () => {
  expect(pageCount(0, 25)).toBe(1);
  expect(pageCount(25, 25)).toBe(1);
  expect(pageCount(26, 25)).toBe(2);
  expect(pageCount(5, 0)).toBe(1);
});

it('labels derivative kinds without implying direction', () => {
  expect(kindLabel('future')).toBe('Future');
  expect(kindLabel('call')).toBe('Call');
  expect(kindLabel('put')).toBe('Put');
});
