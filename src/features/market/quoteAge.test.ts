import { quoteAge } from './quoteAge';

const now = Date.parse('2026-11-27T15:00:00Z');

it.each([
  ['2026-11-27T14:59:50Z', '10 seconds ago'],
  ['2026-11-27T14:45:00Z', '15 minutes ago'],
  ['2026-11-27T13:00:00Z', '2 hours ago'],
  ['2026-11-25T13:00:00Z', '2 days ago'],
  ['2026-11-27T15:00:01Z', null],
  ['invalid', null],
  [null, null],
])('reports the age of %s', (source, expected) => {
  expect(quoteAge(source, now)).toBe(expected);
});
