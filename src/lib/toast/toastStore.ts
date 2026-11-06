import { createStore } from '@/lib/store/createStore';

export type ToastVariant = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  variant: ToastVariant;
  message: string;
}

interface ToastState {
  toasts: Toast[];
  push: (variant: ToastVariant, message: string, durationMs?: number) => void;
  dismiss: (id: string) => void;
}

/**
 * Global toast queue. Dispatch from anywhere (even outside React) via the
 * exported `toast` helper; the ToastViewport renders the queue.
 */
export const useToastStore = createStore<ToastState>(
  (set, get) => ({
    toasts: [],
    push: (variant, message, durationMs = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      set((s) => ({ toasts: [...s.toasts, { id, variant, message }] }));
      if (durationMs > 0) {
        setTimeout(() => get().dismiss(id), durationMs);
      }
    },
    dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
  }),
  // No options => not persisted: toasts are ephemeral.
);

/** Imperative API usable anywhere (services, api client, event handlers). */
export const toast = {
  success: (message: string) => useToastStore.getState().push('success', message),
  error: (message: string) => useToastStore.getState().push('error', message),
  info: (message: string) => useToastStore.getState().push('info', message),
};
