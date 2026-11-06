import { memo } from 'react';
import { ThemeToggle, tokens, useTheme } from '../theme';

interface HeaderProps {
  title: string;
  /** Rendered on the right (e.g. live indicator, user menu). */
  right?: React.ReactNode;
}

/**
 * Persistent top bar. Memoized so it only re-renders when its own props change
 * (title / right), not on every content/route change.
 */
export const Header = memo(function Header({ title, right }: HeaderProps) {
  const { color } = useTheme();
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: `${tokens.space.md}px ${tokens.space.xl}px`,
        borderBottom: `1px solid ${color.border}`,
        backgroundColor: color.surface,
        color: color.text,
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}
    >
      <strong style={{ fontSize: tokens.font.lg }}>{title}</strong>
      <div style={{ display: 'flex', alignItems: 'center', gap: tokens.space.md }}>
        {right}
        <ThemeToggle />
      </div>
    </header>
  );
});
