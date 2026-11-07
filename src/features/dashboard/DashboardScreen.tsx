import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, EmptyState } from '@/ui';
import { TrendIcon } from '@/ui/icons';
import { useAuth } from '@/features/auth/AuthContext';
/** Presentation only: no invented prices or unimplemented actions. */
export function DashboardScreen() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  return (
    <div className="workspace">
      <section className="workspace-heading">
        <div>
          <p className="eyebrow">{t('dashboard.eyebrow')}</p>
          <h1>{t('dashboard.title')}</h1>
          <p className="muted">{t('dashboard.intro')}</p>
        </div>
        <Badge>{t('dashboard.preview')}</Badge>
      </section>
      <section className="research-banner" aria-labelledby="research-title">
        <div>
          <p className="eyebrow">{t('dashboard.focus')}</p>
          <h2 id="research-title">{t('dashboard.bannerTitle')}</h2>
          <p>{t('dashboard.bannerBody')}</p>
        </div>
        <div className="banner-monogram" aria-hidden="true">
          <TrendIcon fontSize="inherit" />
        </div>
      </section>
      <div className="overview-grid">
        <Card aria-labelledby="watchlist-title">
          <div className="panel-heading">
            <h2 id="watchlist-title">{t('dashboard.watchlist')}</h2>
            <span className="muted">{t('dashboard.notConnected')}</span>
          </div>
          <EmptyState title={t('dashboard.emptyTitle')} description={t('dashboard.emptyBody')} />
        </Card>
        <Card as="aside" aria-labelledby="workspace-title">
          <p className="eyebrow">{t('dashboard.personal')}</p>
          <h2 id="workspace-title">{t('dashboard.workspaceTitle')}</h2>
          <dl className="workspace-details">
            <div>
              <dt>{t('dashboard.market')}</dt>
              <dd>{t('dashboard.marketValue')}</dd>
            </div>
            <div>
              <dt>{t('dashboard.execution')}</dt>
              <dd>{t('dashboard.executionValue')}</dd>
            </div>
            <div>
              <dt>{t('dashboard.data')}</dt>
              <dd>{t('dashboard.notConnected')}</dd>
            </div>
          </dl>
          <p className="muted">{t('dashboard.future')}</p>
        </Card>
      </div>
      <footer className="workspace-footer">
        <span className="muted">{t('dashboard.signedInAs', { name: user?.displayName })}</span>
        <Button variant="secondary" onClick={() => void logout()}>
          {t('common.signOut')}
        </Button>
      </footer>
    </div>
  );
}
