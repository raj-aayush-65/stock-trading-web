import { useEffect, useState } from 'react';
import { indiaApi } from './api';
import type { LiveTick } from './livePrices';

export function useLivePrices(ids: string[], enabled: boolean) {
  const key = [...new Set(ids)].sort().join(',');
  const [ticks, setTicks] = useState<Record<string, LiveTick>>({});
  const [message, setMessage] = useState('Price updates are paused.');
  const [dropped, setDropped] = useState(0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setTicks({});
    setDropped(0);
    if (!enabled || !key) {
      setMessage('Choose a contract, then start price updates.');
      return;
    }
    const ids = key.split(',');
    const controller = new AbortController();
    let disposed = false;
    let terminal = false;
    let watchdog = setTimeout(() => controller.abort(), 45_000);
    const clock = setInterval(() => setNow(Date.now()), 5_000);
    setMessage('Connecting to price updates…');
    void (async () => {
      try {
        for await (const event of indiaApi.livePrices(ids, controller.signal)) {
          if (disposed) break;
          clearTimeout(watchdog);
          watchdog = setTimeout(() => controller.abort(), 45_000);
          if (event.type === 'ended') {
            terminal = true;
            setMessage('Your session ended. Stop and start updates to reconnect.');
            break;
          }
          if (event.type === 'heartbeat') continue;
          setDropped(event.dropped);
          if (event.type === 'status') {
            setMessage(event.message);
            if (event.state === 'failed' || event.state === 'rejected') {
              terminal = true;
              break;
            }
          } else if (ids.includes(event.contractId)) {
            setTicks((old) => ({ ...old, [event.contractId]: event }));
            setMessage('Price updates are arriving. Each price has its own time below.');
          }
        }
        if (!disposed && !terminal)
          setMessage('Price updates stopped. Stop and start to try again.');
      } catch {
        if (!disposed)
          setMessage('We could not get price updates. Check access, then stop and start to retry.');
      } finally {
        clearTimeout(watchdog);
      }
    })();
    return () => {
      disposed = true;
      clearTimeout(watchdog);
      clearInterval(clock);
      controller.abort();
    };
  }, [enabled, key]);
  return { ticks, message, dropped, now };
}
