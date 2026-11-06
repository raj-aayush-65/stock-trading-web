import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button, Skeleton, SkeletonText, tokens, useTheme } from '@/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { fetchMockWatchlist, type MockTicker } from './mockData';

/**
 * Authenticated home CONTENT. The app chrome (header, sidebar, theme toggle,
 * live indicator) is provided by AppShell/AppLayout, so this screen renders only
 * the page body. The watchlist is clearly-labeled placeholder data, not live
 * market data.
 */
export function DashboardScreen() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const { color } = useTheme();
  const { data, isLoading } = useQuery({
    queryKey: ['mock-watchlist'],
    queryFn: fetchMockWatchlist,
  });

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <p style={{ color: color.textMuted }}>
        {t('dashboard.signedInAs', {
          name: user?.displayName,
          email: user?.email,
          plan: user?.plan,
        })}
      </p>

      <section style={{ marginTop: tokens.space.xl }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            marginBottom: tokens.space.md,
          }}
        >
          <h2 style={{ fontSize: tokens.font.lg, margin: 0 }}>{t('dashboard.sampleList')}</h2>
          <span style={{ fontSize: tokens.font.sm, color: color.textMuted }}>
            {t('dashboard.sampleData')}
          </span>
        </div>

        {isLoading ? <WatchlistSkeleton /> : <WatchlistTable rows={data ?? []} />}
      </section>

      <div style={{ marginTop: tokens.space.xl }}>
        <Button variant="secondary" onClick={() => void logout()}>
          {t('common.signOut')}
        </Button>
      </div>
    </div>
  );
}

function WatchlistSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: tokens.space.md }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} style={{ display: 'flex', gap: tokens.space.md, alignItems: 'center' }}>
          <Skeleton width={80} />
          <SkeletonText lines={1} />
          <Skeleton width={64} />
        </div>
      ))}
    </div>
  );
}

function WatchlistTable({ rows }: { rows: MockTicker[] }) {
  const { color } = useTheme();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: tokens.space.sm }}>
      {rows.map((ticker) => {
        const up = ticker.changePct >= 0;
        return (
          <div
            key={ticker.symbol}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: tokens.space.md,
              border: `1px solid ${color.border}`,
              borderRadius: tokens.radius.md,
              backgroundColor: color.surface,
              color: color.text,
            }}
          >
            <div>
              <div style={{ fontWeight: 600 }}>{ticker.symbol}</div>
              <div style={{ fontSize: tokens.font.sm, color: color.textMuted }}>{ticker.name}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div>{ticker.price.toFixed(2)}</div>
              <div style={{ fontSize: tokens.font.sm, color: up ? color.success : color.danger }}>
                {up ? '+' : ''}
                {ticker.changePct.toFixed(2)}%
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
