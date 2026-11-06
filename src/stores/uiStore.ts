import { createStore } from '@/lib/store/createStore';
import type { ThemeMode } from '@/ui/theme/theme';

/**
 * Global UI preferences (theme + language), persisted to localStorage so the
 * choice survives reloads. Built on the shared `createStore` factory so no
 * feature imports zustand directly. Server state stays in TanStack Query.
 */
interface UiState {
  themeMode: ThemeMode;
  language: string;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  setLanguage: (lang: string) => void;
}

function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

export const useUiStore = createStore<UiState>(
  (set) => ({
    themeMode: systemPrefersDark() ? 'dark' : 'light',
    language: 'en',
    setThemeMode: (mode) => set({ themeMode: mode }),
    toggleTheme: () => set((s) => ({ themeMode: s.themeMode === 'dark' ? 'light' : 'dark' })),
    setLanguage: (language) => set({ language }),
  }),
  { name: 'ui-prefs', persist: true },
);
