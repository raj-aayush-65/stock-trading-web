const ago = new Intl.RelativeTimeFormat('en', { numeric: 'always' });

export function quoteAge(asOf: string | null, now: number): string | null {
  const observed = asOf === null ? NaN : Date.parse(asOf);
  if (!Number.isFinite(observed) || observed > now) return null;
  const minutes = Math.floor((now - observed) / 60_000);
  if (minutes < 1) return ago.format(-Math.floor((now - observed) / 1_000), 'second');
  if (minutes < 60) return ago.format(-minutes, 'minute');
  if (minutes < 1_440) return ago.format(-Math.floor(minutes / 60), 'hour');
  return ago.format(-Math.floor(minutes / 1_440), 'day');
}
