import { create, type StateCreator } from 'zustand';
import { persist, createJSONStorage, type PersistOptions } from 'zustand/middleware';

/**
 * Thin, consistent factory for Zustand stores so features don't import zustand
 * directly and persistence is wired the same way everywhere. If we ever change
 * the state library, only this file changes.
 *
 *   export const useX = createStore<XState>((set) => ({ ... }));
 *   export const useY = createStore<YState>(init, { name: 'y', persist: true });
 */
export function createStore<T>(
  initializer: StateCreator<T>,
  options?: { name: string; persist?: boolean },
) {
  if (options?.persist) {
    const persistOptions: PersistOptions<T> = {
      name: options.name,
      storage: createJSONStorage(() => localStorage),
    };
    return create<T>()(persist(initializer, persistOptions));
  }
  return create<T>()(initializer);
}
