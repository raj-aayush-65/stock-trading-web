import { memo } from 'react';
import { NavLink } from 'react-router-dom';
import { tokens, useTheme } from '../theme';

export interface NavItem {
  to: string;
  label: string;
}

interface SidebarProps {
  items: NavItem[];
}

/**
 * Persistent side navigation. Memoized so it does not re-render when the routed
 * content changes — only when its `items` change. Active state is handled by
 * NavLink without re-rendering siblings.
 */
export const Sidebar = memo(function Sidebar({ items }: SidebarProps) {
  const { color } = useTheme();
  return (
    <nav
      aria-label="Main"
      style={{
        width: 220,
        flexShrink: 0,
        borderRight: `1px solid ${color.border}`,
        backgroundColor: color.surface,
        padding: tokens.space.md,
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.space.xs,
      }}
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          style={({ isActive }) => ({
            padding: `${tokens.space.sm}px ${tokens.space.md}px`,
            borderRadius: tokens.radius.sm,
            textDecoration: 'none',
            color: isActive ? color.primaryText : color.text,
            backgroundColor: isActive ? color.primary : 'transparent',
            fontSize: tokens.font.md,
          })}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
});
