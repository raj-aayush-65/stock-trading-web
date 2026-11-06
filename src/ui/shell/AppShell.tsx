import { memo, type ReactNode } from 'react';
import { tokens, useTheme } from '../theme';
import { Header } from './Header';
import { Sidebar, type NavItem } from './Sidebar';

interface AppShellProps {
  title: string;
  navItems: NavItem[];
  headerRight?: ReactNode;
  /** The routed content. Only this subtree changes on navigation. */
  children: ReactNode;
}

/**
 * Persistent app chrome: header + sidebar stay mounted; only `children` (the
 * routed content) swaps on navigation. Header and Sidebar are memoized so they
 * don't re-render when the content changes.
 */
export const AppShell = memo(function AppShell({
  title,
  navItems,
  headerRight,
  children,
}: AppShellProps) {
  const { color } = useTheme();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <Header title={title} right={headerRight} />
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <Sidebar items={navItems} />
        <main
          style={{
            flex: 1,
            overflow: 'auto',
            padding: tokens.space.xl,
            backgroundColor: color.background,
            color: color.text,
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
});
