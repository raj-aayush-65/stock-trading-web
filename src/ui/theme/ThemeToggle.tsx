import { useUiStore } from '@/stores/uiStore';
import { IconButton } from '../icon-button';
import { LightModeIcon, DarkModeIcon } from '../icons';
import { useTheme } from './useTheme';
export function ThemeToggle() {
  const { mode } = useTheme();
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const label = mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  return (
    <IconButton onClick={toggleTheme} aria-label={label} title={label}>
      {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
    </IconButton>
  );
}
