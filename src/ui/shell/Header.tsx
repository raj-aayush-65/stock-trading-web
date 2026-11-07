import { memo, type ReactNode, type Ref } from 'react';
import { ThemeToggle } from '../theme';
import { IconButton } from '../icon-button';
import { MenuIcon, TrendIcon } from '../icons';
interface HeaderProps {
  title: string;
  right?: ReactNode;
  expanded: boolean;
  onToggle: () => void;
  toggleRef: Ref<HTMLButtonElement>;
}
export const Header = memo(function Header({
  title,
  right,
  expanded,
  onToggle,
  toggleRef,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-brand">
        <IconButton
          ref={toggleRef}
          onClick={onToggle}
          aria-label={expanded ? 'Collapse navigation' : 'Expand navigation'}
          aria-expanded={expanded}
          aria-controls="main-navigation"
        >
          <MenuIcon />
        </IconButton>
        <span className="brand-mark">
          <TrendIcon />
        </span>
        <strong>{title}</strong>
      </div>
      <div className="header-actions">
        {right}
        <ThemeToggle />
      </div>
    </header>
  );
});
