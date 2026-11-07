import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppShell, type NavItem } from '@/ui';
import { ChatIcon, OverviewIcon } from '@/ui/icons';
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
  ];

  return (
    <AppShell title={t('common.appName')} navItems={navItems} headerRight={<LiveIndicator />}>
      <Outlet />
    </AppShell>
  );
}
