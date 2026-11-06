import { describe, expect, it } from 'vitest';
import { createStore } from './createStore';

interface CounterState {
  count: number;
  inc: () => void;
}

const init = (set: (fn: (s: CounterState) => Partial<CounterState>) => void) => ({
  count: 0,
  inc: () => set((s) => ({ count: s.count + 1 })),
});

describe('createStore', () => {
  it('creates a plain store without persistence', () => {
    const useStore = createStore<CounterState>(init);
    expect(useStore.getState().count).toBe(0);
    useStore.getState().inc();
    expect(useStore.getState().count).toBe(1);
  });

  it('creates a persisted store (localStorage) that still works in memory', () => {
    const useStore = createStore<CounterState>(init, { name: 'counter', persist: true });
    useStore.getState().inc();
    useStore.getState().inc();
    expect(useStore.getState().count).toBe(2);
    // Persist middleware exposes a `persist` API when enabled.
    expect('persist' in useStore).toBe(true);
  });
});
