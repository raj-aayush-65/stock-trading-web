import { act, render, screen } from '@testing-library/react';
import { usSession } from './usSession';
import { UsSessionStatus } from './UsSessionStatus';

it.each([
  ['2026-11-26T15:00:00Z', 'holiday', '2026-11-27T09:00:00Z', 'premarket'],
  ['2026-11-27T22:00:00Z', 'closed', '2026-11-30T09:00:00Z', 'premarket'],
  ['2026-03-07T01:01:00Z', 'closed', '2026-03-09T08:00:00Z', 'premarket'],
  ['2026-10-31T00:01:00Z', 'closed', '2026-11-02T09:00:00Z', 'premarket'],
  ['2026-12-25T12:00:00Z', 'holiday', '2026-12-28T02:00:00Z', 'overnight'],
])('uses the scheduled reopening after %s', (now, state, next, nextSession) => {
  expect(usSession(Date.parse(now))).toEqual({ state, next: Date.parse(next), nextSession });
});

it('recognizes early and regular closes and stops at the calendar boundary', () => {
  expect(usSession(Date.parse('2026-11-27T14:30:00Z'))).toEqual({
    state: 'regular',
    next: Date.parse('2026-11-27T18:00:00Z'),
    earlyClose: true,
  });
  expect(usSession(Date.parse('2026-11-30T16:00:00Z'))).toEqual({
    state: 'regular',
    next: Date.parse('2026-11-30T21:00:00Z'),
    earlyClose: false,
  });
  expect(usSession(Date.parse('2028-12-31T16:00:00Z'))).toEqual({
    state: 'closed',
    next: null,
    nextSession: null,
  });
  expect(usSession(Date.parse('2029-01-01T16:00:00Z'))).toEqual({ state: 'unknown' });
});

it.each([
  ['2026-12-07T01:59:00Z', 'closed', '2026-12-07T02:00:00Z', 'overnight'],
  ['2026-12-08T01:00:00Z', 'pause', '2026-12-08T02:00:00Z', 'overnight'],
  ['2027-01-01T02:00:00Z', 'closed', '2027-01-04T02:00:00Z', 'overnight'],
  ['2027-03-15T00:59:00Z', 'closed', '2027-03-15T01:00:00Z', 'overnight'],
  ['2027-11-08T01:59:00Z', 'closed', '2027-11-08T02:00:00Z', 'overnight'],
])(
  'finds the next session across the overnight boundary at %s',
  (now, state, next, nextSession) => {
    expect(usSession(Date.parse(now))).toEqual({ state, next: Date.parse(next), nextSession });
  },
);

it.each([
  ['2026-12-07T02:00:00Z', 'overnight', '2026-12-07T09:00:00Z'],
  ['2026-12-07T09:00:00Z', 'premarket', '2026-12-07T14:30:00Z'],
  ['2026-12-07T21:00:00Z', 'afterhours', '2026-12-08T01:00:00Z'],
  ['2027-07-06T01:00:00Z', 'overnight', '2027-07-06T08:00:00Z'],
])('shows the current session at %s', (now, state, next) => {
  expect(usSession(Date.parse(now))).toEqual({ state, next: Date.parse(next), earlyClose: false });
});

it('shows India time and updates when an early close arrives', () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date('2026-11-27T17:59:00Z'));
    const view = render(<UsSessionStatus />);
    expect(screen.getByRole('status')).toHaveTextContent(/Closes early at.*11:30.*India time/i);
    expect(screen.getByRole('link', { name: 'Exchange calendar' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.getByRole('status')).toHaveTextContent(
      /After-hours trading.*Closes early at.*3:30/i,
    );
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
