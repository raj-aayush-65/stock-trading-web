import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tokenStore } from '@/features/auth/tokenStore';
import { useHeartbeat } from './useHeartbeat';

/** Minimal controllable stand-in for the browser WebSocket. */
class FakeWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static instances: FakeWebSocket[] = [];

  readyState = FakeWebSocket.CONNECTING;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  close = vi.fn();
  send = vi.fn();

  constructor(public url: string) {
    FakeWebSocket.instances.push(this);
  }

  open() {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.();
  }
}

beforeEach(() => {
  FakeWebSocket.instances = [];
  vi.stubGlobal('WebSocket', FakeWebSocket);
  tokenStore.save({ accessToken: 'tok', refreshToken: 'r' });
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('useHeartbeat', () => {
  it('stays offline and opens no socket when disabled', () => {
    const { result } = renderHook(() => useHeartbeat(false));
    expect(result.current.status).toBe('offline');
    expect(FakeWebSocket.instances).toHaveLength(0);
  });

  it('does not connect without an access token', () => {
    localStorage.clear();
    renderHook(() => useHeartbeat(true));
    expect(FakeWebSocket.instances).toHaveLength(0);
  });

  it('authenticates in the first frame without credentials in the URL', () => {
    const { result } = renderHook(() => useHeartbeat(true));
    const ws = FakeWebSocket.instances[0];
    expect(ws.url).toMatch(/\/ws$/);
    act(() => ws.open());
    expect(ws.send).toHaveBeenCalledWith(JSON.stringify({ type: 'authenticate', token: 'tok' }));
    expect(result.current.status).toBe('connecting');

    act(() => ws.onmessage?.({ data: JSON.stringify({ type: 'connected', userId: 'user-1' }) }));
    expect(result.current.status).toBe('live');
  });

  it('ignores malformed frames', () => {
    const { result } = renderHook(() => useHeartbeat(true));
    const ws = FakeWebSocket.instances[0];
    act(() => ws.onmessage?.({ data: 'not json' }));
    expect(result.current.status).toBe('connecting');
  });

  it('closes an already-open socket immediately on unmount', () => {
    const { unmount } = renderHook(() => useHeartbeat(true));
    const ws = FakeWebSocket.instances[0];
    ws.readyState = FakeWebSocket.OPEN;
    unmount();
    expect(ws.close).toHaveBeenCalledTimes(1);
  });

  it('defers closing a still-connecting socket until it opens (no early-close warning)', () => {
    const { unmount } = renderHook(() => useHeartbeat(true));
    const ws = FakeWebSocket.instances[0];

    unmount();
    expect(ws.close).not.toHaveBeenCalled(); // would trigger the browser warning

    ws.open();
    expect(ws.close).toHaveBeenCalledTimes(1);
  });
});
