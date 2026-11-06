import { useUiStore } from '@/stores/uiStore';
import { tokens } from './tokens';
import { useTheme } from './useTheme';

/** A small button that flips between light and dark themes. */
export function ThemeToggle() {
  const { color, mode } = useTheme();
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const nextLabel = mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={nextLabel}
      title={nextLabel}
      style={{
        appearance: 'none',
        cursor: 'pointer',
        border: `1px solid ${color.border}`,
        borderRadius: tokens.radius.pill,
        background: color.surface,
        color: color.text,
        width: 36,
        height: 36,
        fontSize: tokens.font.md,
        lineHeight: 1,
      }}
    >
      {mode === 'dark' ? '☀' : '☾'}
    </button>
  );
}
