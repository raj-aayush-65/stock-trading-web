import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { indiaApi } from './api';
import { refreshRunning, type RefreshState } from './refresh';

export function useCatalogueRefresh(running: boolean, jobId?: string | null) {
  const client = useQueryClient();
  const [state, setState] = useState<RefreshState | null>(null);
  const [fallback, setFallback] = useState(false);
  const status = useQuery({
    queryKey: ['india', 'refresh-status', jobId],
    queryFn: indiaApi.refreshStatus,
    enabled: running && fallback,
    refetchInterval: (query) =>
      running && fallback && (!query.state.data || refreshRunning(query.state.data)) ? 3000 : false,
  });
  useEffect(() => {
    if (!running) return;
    const controller = new AbortController();
    let disposed = false;
    let terminal = false;
    let watchdog = setTimeout(() => controller.abort(), 25000);
    setState(null);
    setFallback(false);
    void (async () => {
      try {
        for await (const update of indiaApi.refreshEvents(controller.signal)) {
          if (disposed) break;
          clearTimeout(watchdog);
          watchdog = setTimeout(() => controller.abort(), 25000);
          setState(update);
          if (!refreshRunning(update)) {
            terminal = true;
            void client.invalidateQueries({ queryKey: ['india-catalogue'] });
            break;
          }
        }
      } catch {
        /* A small status request is the fallback when streaming fails. */
      } finally {
        clearTimeout(watchdog);
        if (!terminal && !disposed) setFallback(true);
      }
    })();
    return () => {
      disposed = true;
      clearTimeout(watchdog);
      controller.abort();
    };
  }, [running, jobId, client]);
  useEffect(() => {
    if (!running || !fallback || !status.data) return;
    setState(status.data);
    if (!refreshRunning(status.data))
      void client.invalidateQueries({ queryKey: ['india-catalogue'] });
  }, [running, fallback, status.data, client]);
  return state;
}
