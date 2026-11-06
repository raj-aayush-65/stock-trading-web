import { heartbeatSchema } from '@/features/auth/contracts';
import { refreshSession } from '@/lib/apiClient';
import { useEffect, useRef, useState } from 'react';
import { env } from '@/config/env';
import { tokenStore } from '@/features/auth/tokenStore';

export type ConnectionStatus = 'connecting' | 'live' | 'offline';

interface HeartbeatState {
  status: ConnectionStatus;
  /** ISO timestamp of the last heartbeat received, or null. */
  lastBeat: string | null;
}

/** HTTP(S) base URL -> ws(s) URL. */
function toWsUrl(httpBase: string): string {
  return httpBase.replace(/^http/, 'ws');
}

/**
 * Opens the authenticated heartbeat WebSocket and reports connection status.
 * Reconnects with a small backoff while `enabled` is true.
 */
export function useHeartbeat(enabled: boolean): HeartbeatState {
  const [state, setState] = useState<HeartbeatState>({ status: 'offline', lastBeat: null });
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!enabled) {
      setState({ status: 'offline', lastBeat: null });
      return;
    }

    let closedByUs = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      const token = tokenStore.access;
      if (!token) return;
      setState((s) => ({ ...s, status: 'connecting' }));

      const ws = new WebSocket(`${toWsUrl(env.apiBaseUrl)}/ws`);
      wsRef.current = ws;
      ws.onopen = () => {
        if (closedByUs) {
          ws.close();
          return;
        }
        ws.send(JSON.stringify({ type: 'authenticate', token }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = heartbeatSchema.parse(JSON.parse(event.data));
          if (msg.type === 'heartbeat' || msg.type === 'connected') {
            setState({
              status: 'live',
              lastBeat: msg.type === 'heartbeat' ? msg.ts : new Date().toISOString(),
            });
          }
        } catch {
          // ignore malformed frames
        }
      };
      ws.onclose = async (event) => {
        if (closedByUs) return;
        setState((s) => ({ ...s, status: 'offline' }));
        if (event.code === 4403 || event.code === 1008) return;
        if (event.code === 4401) {
          try {
            if (!(await refreshSession())) return;
          } catch {
            /* retry after transient outage */
          }
          if (closedByUs) return;
        }
        reconnectTimer = setTimeout(connect, 2000);
      };
      ws.onerror = () => ws.close();
    };

    connect();

    return () => {
      closedByUs = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      const ws = wsRef.current;
      if (!ws) return;
      if (ws.readyState === WebSocket.CONNECTING) {
        // Closing mid-handshake makes browsers log "WebSocket is closed before
        // the connection is established" (seen in dev because StrictMode
        // mounts, cleans up and re-mounts effects). Close it once it opens.
        ws.onmessage = null;
        ws.onerror = null;
        ws.onopen = () => ws.close();
      } else {
        ws.close();
      }
    };
  }, [enabled]);

  return state;
}
