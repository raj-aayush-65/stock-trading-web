import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { indiaApi } from './api';
import { refreshRunning, type RefreshState } from './refresh';

export function useCatalogueRefresh(running: boolean, jobId?: string | null, scope?: string) {
  const client = useQueryClient();
  const [state, setState] = useState<{
    scope?: string;
    jobId?: string | null;
    value: RefreshState;
  } | null>(null);
  const [fallback, setFallback] = useState(false);
  const status = useQuery({
    queryKey: ['india', 'refresh-status', scope, jobId],
    queryFn: () => indiaApi.refreshStatus(scope),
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
        for await (const update of indiaApi.refreshEvents(controller.signal, scope)) {
          if (disposed) break;
          clearTimeout(watchdog);
          watchdog = setTimeout(() => controller.abort(), 25000);
          setState({ scope, jobId, value: update });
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
  }, [running, jobId, scope, client]);
  useEffect(() => {
    if (!running || !fallback || !status.data) return;
    setState({ scope, jobId, value: status.data });
    if (!refreshRunning(status.data))
      void client.invalidateQueries({ queryKey: ['india-catalogue'] });
  }, [running, fallback, status.data, client, scope, jobId]);
  return state && state.scope === scope && state.jobId === jobId ? state.value : null;
}
