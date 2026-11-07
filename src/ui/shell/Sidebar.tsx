import { memo } from 'react';
import { NavLink } from 'react-router-dom';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import { OverviewIcon } from '../icons';
import { Badge } from '../badge';
export interface NavItem {
  to: string;
  label: string;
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
        {items.map((item) => (
          <ListItemButton key={item.to} component={NavLink} to={item.to} end onClick={onNavigate}>
            <ListItemIcon sx={{ minWidth: 36 }}>
              <OverviewIcon />
            </ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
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
