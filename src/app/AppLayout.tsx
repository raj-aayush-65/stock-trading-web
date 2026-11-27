import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppShell, type NavItem } from '@/ui';
import {
  ChatIcon,
  DerivativesIcon,
  OverviewIcon,
  ProfileIcon,
  ScannerIcon,
  SearchIcon,
  WatchlistIcon,
} from '@/ui/icons';
import { LiveIndicator } from '@/features/realtime/LiveIndicator';

/**
 * Persistent authenticated layout: the AppShell (header + sidebar) stays
 * mounted; only <Outlet/> (the routed content) swaps on navigation.
 */
export function AppLayout() {
  const { t } = useTranslation();

  const navItems: NavItem[] = [
    { to: '/', label: t('common.overview'), icon: OverviewIcon },
    { to: '/chat', label: t('chat.nav'), icon: ChatIcon },
    { to: '/market', label: t('market.nav'), icon: SearchIcon },
    { to: '/watchlists', label: t('market.watchlistsNav'), icon: WatchlistIcon },
    { to: '/scanner', label: t('scanner.nav'), icon: ScannerIcon },
    { to: '/india/fo', label: t('india.nav'), icon: DerivativesIcon },
    { to: '/profile', label: 'Profile', icon: ProfileIcon },
  ];

  return (
    <AppShell title={t('common.appName')} navItems={navItems} headerRight={<LiveIndicator />}>
      <Outlet />
    </AppShell>
  );
}
