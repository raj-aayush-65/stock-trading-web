import { beforeEach, describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useToast } from './useToast';
import { useToastStore } from './toastStore';

describe('useToast', () => {
  beforeEach(() => {
    useToastStore.setState({ toasts: [] });
  });

  it('exposes success/error/info dispatchers that push to the store', () => {
    const { result } = renderHook(() => useToast());
    act(() => result.current.success('ok'));
    act(() => result.current.error('bad'));
    act(() => result.current.info('note'));
    const variants = useToastStore.getState().toasts.map((t) => t.variant);
    expect(variants).toEqual(['success', 'error', 'info']);
  });
});
