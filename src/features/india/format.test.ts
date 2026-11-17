import { formatIndiaTimestamp, kindLabel, pageCount } from './format';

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
