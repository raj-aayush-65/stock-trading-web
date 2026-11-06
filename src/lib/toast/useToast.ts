import { useToastStore } from './toastStore';

/** Hook form of the toast dispatcher, for components that prefer a hook. */
export function useToast() {
  const push = useToastStore((s) => s.push);
  return {
    success: (message: string) => push('success', message),
    error: (message: string) => push('error', message),
    info: (message: string) => push('info', message),
  };
}
