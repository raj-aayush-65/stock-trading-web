import { useEffect, useState } from 'react';

/** Update time labels on the minute without making any data requests. */
export function useMarketClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timeout = window.setTimeout(() => setNow(Date.now()), 60_000 - (now % 60_000));
    return () => window.clearTimeout(timeout);
  }, [now]);
  return now;
}
