import { memo } from 'react';
import { NavLink } from 'react-router-dom';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import type { ComponentType } from 'react';
import type { SvgIconProps } from '@mui/material/SvgIcon';
import { OverviewIcon } from '../icons';
import { Badge } from '../badge';
export interface NavItem {
  to: string;
  label: string;
  /** Optional library icon; defaults to the overview icon. */
  icon?: ComponentType<SvgIconProps>;
}
interface SidebarProps {
  items: NavItem[];
  onNavigate: () => void;
}
export const Sidebar = memo(function Sidebar({ items, onNavigate }: SidebarProps) {
  return (
    <nav aria-label="Main" className="sidebar">
      <p className="eyebrow">WORKSPACE</p>
      <List disablePadding>
        {items.map((item) => {
          const Icon = item.icon ?? OverviewIcon;
          return (
            <ListItemButton key={item.to} component={NavLink} to={item.to} end onClick={onNavigate}>
              <ListItemIcon sx={{ minWidth: 36 }}>
                <Icon />
              </ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          );
        })}
      </List>
      <div className="sidebar-note">
        <Badge>Personal workspace</Badge>
        <p className="muted">
          A little more clarity.
          <br />
          One trade at a time.
        </p>
      </div>
    </nav>
  );
});
