// NYSE Arca equity sessions. Keep the bounded schedule in sync with
// https://www.nyse.com/trade/hours-calendars
export const NYSE_SCHEDULE_URL = 'https://www.nyse.com/trade/hours-calendars';
export const ARCA_EXTENDED_HOURS_URL = 'https://www.nyse.com/trade/equities/extended-hours-trading';
const OVERNIGHT_LAUNCH_DAY = '2026-12-06';
const FIRST_DAY = '2026-01-01';
const LAST_DAY = '2028-12-31';
const holidays = new Set([
  '2026-01-01',
  '2026-01-19',
  '2026-02-16',
  '2026-04-03',
  '2026-05-25',
  '2026-06-19',
  '2026-07-03',
  '2026-09-07',
  '2026-11-26',
  '2026-12-25',
  '2027-01-01',
  '2027-01-18',
  '2027-02-15',
  '2027-03-26',
  '2027-05-31',
  '2027-06-18',
  '2027-07-05',
  '2027-09-06',
  '2027-11-25',
  '2027-12-24',
  '2028-01-17',
  '2028-02-21',
  '2028-04-14',
  '2028-05-29',
  '2028-06-19',
  '2028-07-04',
  '2028-09-04',
  '2028-11-23',
  '2028-12-25',
]);
const earlyCloses = new Set(['2026-11-27', '2026-12-24', '2027-11-26', '2028-07-03', '2028-11-24']);
const easternDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' });
const easternHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/New_York',
  hour: '2-digit',
  hourCycle: 'h23',
});
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

type OpenState = 'overnight' | 'premarket' | 'regular' | 'afterhours';
type ClosedState = 'closed' | 'holiday' | 'pause';
type Session =
  | { state: OpenState; next: number; earlyClose: boolean }
  | { state: ClosedState; next: number | null; nextSession: OpenState | null }
  | { state: 'unknown' };

interface TradingWindow {
  state: OpenState;
  start: number;
  end: number;
  earlyClose: boolean;
}

// Noon UTC falls on the same Eastern date and uses the offset of that day's sessions.
function easternTime(day: number, hour: number): number {
  const offset = 12 - Number(easternHour.format(day + 12 * HOUR_MS));
  return day + (hour + offset) * HOUR_MS;
}

function sessionsForTradingDay(day: number, earlyClose: boolean): TradingWindow[] {
  const premarket = easternTime(day, 4);
  const regularOpen = easternTime(day, 9.5);
  const regularClose = easternTime(day, earlyClose ? 13 : 16);
  const lateClose = easternTime(day, earlyClose ? 17 : 20);
  const windows: TradingWindow[] = [
    { state: 'premarket', start: premarket, end: regularOpen, earlyClose: false },
    { state: 'regular', start: regularOpen, end: regularClose, earlyClose },
    { state: 'afterhours', start: regularClose, end: lateClose, earlyClose },
  ];
  const eve = day - DAY_MS;
  if (new Date(eve).toISOString().slice(0, 10) >= OVERNIGHT_LAUNCH_DAY) {
    windows.unshift({
      state: 'overnight',
      start: easternTime(eve, 21),
      end: premarket,
      earlyClose: false,
    });
  }
  return windows;
}

export function usSession(now: number): Session {
  const today = easternDate.format(now);
  if (today < FIRST_DAY || today > LAST_DAY) return { state: 'unknown' };
  const first = Date.parse(today);
  const closedState = holidays.has(today) ? 'holiday' : 'closed';

  for (let day = first; ; day += DAY_MS) {
    const date = new Date(day);
    const key = date.toISOString().slice(0, 10);
    if (key > LAST_DAY) return { state: closedState, next: null, nextSession: null };
    const weekday = date.getUTCDay();
    if (weekday === 0 || weekday === 6 || holidays.has(key)) continue;

    for (const window of sessionsForTradingDay(day, earlyCloses.has(key))) {
      if (now < window.start) {
        const pause =
          window.state === 'overnight' &&
          day === first + DAY_MS &&
          weekday !== 1 &&
          closedState !== 'holiday' &&
          !earlyCloses.has(today) &&
          now >= easternTime(first, 20);
        return {
          state: pause ? 'pause' : closedState,
          next: window.start,
          nextSession: window.state,
        };
      }
      if (now < window.end) {
        return { state: window.state, next: window.end, earlyClose: window.earlyClose };
      }
    }
  }
}
