import { useUiStore } from '@/stores/uiStore';
import { themes, type Theme } from './theme';

/** The active theme object (colors + tokens) driven by the UI store. */
export function useTheme(): Theme {
  const mode = useUiStore((s) => s.themeMode);
  return themes[mode];
}
