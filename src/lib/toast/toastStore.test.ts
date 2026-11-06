import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast, useToastStore } from './toastStore';

describe('toastStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useToastStore.setState({ toasts: [] });
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('pushes a toast with variant + message', () => {
    useToastStore.getState().push('success', 'saved');
    const { toasts } = useToastStore.getState();
    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toMatchObject({ variant: 'success', message: 'saved' });
  });

  it('auto-dismisses after the duration', () => {
    useToastStore.getState().push('info', 'hi', 1000);
    expect(useToastStore.getState().toasts).toHaveLength(1);
    vi.advanceTimersByTime(1000);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it('does not auto-dismiss when duration is 0', () => {
    useToastStore.getState().push('info', 'sticky', 0);
    vi.advanceTimersByTime(60_000);
    expect(useToastStore.getState().toasts).toHaveLength(1);
  });

  it('dismiss removes only the matching toast', () => {
    useToastStore.getState().push('info', 'a', 0);
    useToastStore.getState().push('info', 'b', 0);
    const [first] = useToastStore.getState().toasts;
    useToastStore.getState().dismiss(first.id);
    const { toasts } = useToastStore.getState();
    expect(toasts).toHaveLength(1);
    expect(toasts[0].message).toBe('b');
  });

  it('imperative helper dispatches with the right variant', () => {
    toast.error('nope');
    toast.success('yep');
    toast.info('fyi');
    const variants = useToastStore.getState().toasts.map((x) => x.variant);
    expect(variants).toEqual(['error', 'success', 'info']);
  });
});
