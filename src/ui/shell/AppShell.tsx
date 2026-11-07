import { memo, useRef, useState, type ReactNode } from 'react';
import { useTheme } from '../theme';
import { themeVariables } from '../theme/theme';
import { Header } from './Header';
import { Sidebar, type NavItem } from './Sidebar';
interface AppShellProps {
  title: string;
  navItems: NavItem[];
  headerRight?: ReactNode;
  children: ReactNode;
}
export const AppShell = memo(function AppShell({
  title,
  navItems,
  headerRight,
  children,
}: AppShellProps) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeNavigation = () => {
    setExpanded(false);
    toggleRef.current?.focus();
  };
  return (
    <div
      className="app-shell"
      style={themeVariables(theme)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && expanded) closeNavigation();
      }}
    >
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Header
        title={title}
        right={headerRight}
        expanded={expanded}
        toggleRef={toggleRef}
        onToggle={() => setExpanded(!expanded)}
      />
      <div className="app-body">
        <div id="main-navigation" className="navigation-container" hidden={!expanded}>
          <Sidebar items={navItems} onNavigate={closeNavigation} />
        </div>
        <main id="main-content" className="main-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
});
