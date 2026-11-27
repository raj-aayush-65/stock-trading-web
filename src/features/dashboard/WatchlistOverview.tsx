import { Link as RouterLink } from 'react-router-dom';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button, EmptyState, Skeleton } from '@/ui';
import { marketApi } from '@/features/market/api';
import { ProvenanceBadge } from '@/features/market/ProvenanceBadge';

/** Quotes are one provider request each; cap rows to respect shared request budgets. */
export const MAX_QUOTES = 8;

/** First watchlist with live (delayed/IEX as labelled) quotes. Never fabricates a price. */
export function WatchlistOverview() {
  const { t } = useTranslation();
  const lists = useQuery({
    queryKey: ['market', 'watchlists'],
    queryFn: () => marketApi.listWatchlists(),
    retry: false,
  });
  const first = lists.data?.watchlists[0];
  const detail = useQuery({
    queryKey: ['market', 'watchlist', first?.id],
    queryFn: () => marketApi.getWatchlist(first?.id ?? ''),
    enabled: !!first && first.itemCount > 0,
    retry: false,
  });
  const items = detail.data?.items.slice(0, MAX_QUOTES) ?? [];
  const quotes = useQueries({
    queries: items.map((item) => ({
      // Same key as the instrument page, so the two share one cached request.
      queryKey: ['market', 'quote', item.symbol],
      queryFn: () => marketApi.quote(item.symbol),
      retry: false,
      staleTime: 15_000,
    })),
  });

  if (lists.isPending) return <Skeleton height={140} />;
  if (lists.isError) {
    return (
      <Alert
        severity="error"
        action={
          <Button variant="secondary" onClick={() => void lists.refetch()}>
            {t('dashboard.retry')}
          </Button>
        }
      >
        {t('dashboard.watchlistError')}
      </Alert>
    );
  }
  if (!first) {
    return (
      <EmptyState
        title={t('dashboard.noWatchlistTitle')}
        description={t('dashboard.noWatchlistBody')}
      />
    );
  }
  if (first.itemCount === 0) {
    return <EmptyState title={t('dashboard.emptyTitle')} description={t('dashboard.emptyBody')} />;
  }
  if (detail.isPending) return <Skeleton height={140} />;
  if (detail.isError) return <Alert severity="error">{t('dashboard.watchlistError')}</Alert>;

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">{first.name}</Typography>
      <List disablePadding>
        {items.map((item, index) => {
          const quote = quotes[index];
          return (
            <ListItem key={item.id} disableGutters divider>
              <Stack spacing={0.5} sx={{ width: '100%' }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'baseline' }}>
                  <Link component={RouterLink} to={`/market/${encodeURIComponent(item.symbol)}`}>
                    {item.symbol}
                  </Link>
                  {quote?.isPending ? (
                    <Skeleton width={80} height={20} />
                  ) : quote?.data?.quote.price ? (
                    <Typography variant="body1">${quote.data.quote.price}</Typography>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      {t('dashboard.quoteUnavailable')}
                    </Typography>
                  )}
                </Stack>
                {quote?.data ? (
                  <ProvenanceBadge provenance={quote.data.provenance} showQuoteAge />
                ) : null}
              </Stack>
            </ListItem>
          );
        })}
      </List>
      {first.itemCount > MAX_QUOTES ? (
        <Typography variant="caption" color="text.secondary">
          {t('dashboard.moreSymbols', { count: first.itemCount - MAX_QUOTES })}
        </Typography>
      ) : null}
      <Link component={RouterLink} to="/watchlists" variant="body2">
        {t('dashboard.openWatchlists')}
      </Link>
    </Stack>
  );
}
