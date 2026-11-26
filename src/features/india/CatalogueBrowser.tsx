import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, Input } from '@/ui';
import { indiaApi } from './api';
import { CatalogueDiagnostics } from './CatalogueDiagnostics';
import {
  CatalogueEmpty,
  CatalogueSkeleton,
  ContractTable,
  DividerLine,
  MetaLine,
  ProviderStatusCard,
  ToggleRow,
} from './CatalogueParts';
import { formatIndiaTimestamp, pageCount } from './format';
import { useCatalogueRefresh } from './useCatalogueRefresh';

type Exchange = 'ALL' | 'NSE' | 'BSE';
type Kind = 'ALL' | 'future' | 'call' | 'put';

// Poll every 3 s while a background refresh is running, then stop.

export function CatalogueBrowser() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [exchange, setExchange] = useState<Exchange>('ALL');
  const [kind, setKind] = useState<Kind>('ALL');
  const [includeExpired, setIncludeExpired] = useState(false);
  const [page, setPage] = useState(1);

  const providerQuery = useQuery({
    queryKey: ['india-provider'],
    queryFn: indiaApi.provider,
  });
  const configured = providerQuery.data?.configured === true;

  const catalogueQuery = useQuery({
    queryKey: ['india-catalogue', query, exchange, kind, includeExpired, page],
    queryFn: () =>
      indiaApi.catalogue({
        query: query.trim() || undefined,
        exchange: exchange === 'ALL' ? undefined : exchange,
        kind: kind === 'ALL' ? undefined : kind,
        includeExpired,
        page,
      }),
    enabled: providerQuery.isSuccess,
    // Keep polling while the backend has a background task running.
  });

  const refresh = useMutation({
    mutationFn: indiaApi.refresh,
    onSuccess: (data) => {
      // Seed the query cache with the immediate POST response (isRefreshing=true),
      // then polling takes over until the background task finishes.
      queryClient.setQueriesData<import('./contracts').IndiaCatalogue>(
        { queryKey: ['india-catalogue'] },
        (previous) =>
          previous
            ? { ...previous, isRefreshing: data.isRefreshing, refreshState: data.refreshState }
            : previous,
      );
      void queryClient.invalidateQueries({ queryKey: ['india-catalogue'] });
      void queryClient.invalidateQueries({ queryKey: ['india', 'sessions'] });
    },
  });

  const catalogue = catalogueQuery.data;
  const backgroundRunning = catalogue?.isRefreshing === true || refresh.isPending;
  const refreshState = useCatalogueRefresh(
    catalogue?.isRefreshing === true,
    catalogue?.refreshState?.jobId,
  );
  const rejectedMaster = Boolean(
    catalogue &&
    catalogue.quarantined.length > 0 &&
    Object.values(catalogue.countsByExchange).reduce((sum, count) => sum + count, 0) === 0,
  );
  const loading = providerQuery.isLoading || catalogueQuery.isLoading;
  const error = providerQuery.error ?? catalogueQuery.error;
  const pages = catalogue ? pageCount(catalogue.total, catalogue.pageSize) : 1;

  return (
    <Stack spacing={2.5}>
      <Alert severity="info">
        {t('india.scopeNotice', { scope: catalogue?.scope?.join(', ') || 'NSE:NIFTY' })}
      </Alert>
      {refreshState && (
        <Typography role="status">
          {t(`india.refresh_${refreshState.phase}`)} {refreshState.message}
        </Typography>
      )}
      {providerQuery.data && <ProviderStatusCard provider={providerQuery.data} />}

      <Card aria-labelledby="india-catalogue-title">
        <Stack spacing={2}>
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: 'wrap', alignItems: 'center' }}
          >
            <Typography component="h2" id="india-catalogue-title" variant="h6">
              {t('india.title')}
            </Typography>
            {backgroundRunning && <Badge>{t('india.refreshing')}</Badge>}
            {!backgroundRunning && catalogue?.status === 'stale' && (
              <Badge>{t('india.stale')}</Badge>
            )}
            {!backgroundRunning && catalogue?.status === 'partial' && (
              <Badge>{t('india.partial')}</Badge>
            )}
            {!backgroundRunning && catalogue?.status === 'complete' && (
              <Badge>{t('india.complete')}</Badge>
            )}
            {catalogue && (
              <Badge>{t(catalogue.nonDurable ? 'india.nonDurable' : 'india.durable')}</Badge>
            )}
          </Stack>
          <Typography color="text.secondary" variant="body2">
            {t('india.intro')}
          </Typography>

          <Input
            label={t('india.search')}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
          <ToggleRow
            exchange={exchange}
            kind={kind}
            includeExpired={includeExpired}
            onExchange={(value) => {
              setExchange(value);
              setPage(1);
            }}
            onKind={(value) => {
              setKind(value);
              setPage(1);
            }}
            onExpired={() => {
              setIncludeExpired((value) => !value);
              setPage(1);
            }}
          />
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <Button
              variant="secondary"
              loading={backgroundRunning}
              disabled={!configured || backgroundRunning}
              onClick={() => refresh.mutate()}
            >
              {backgroundRunning ? t('india.refreshing') : t('india.refresh')}
            </Button>
            {catalogue && !backgroundRunning && (
              <Typography color="text.secondary" variant="caption" sx={{ alignSelf: 'center' }}>
                {t('india.total', { count: catalogue.total })}
              </Typography>
            )}
            {backgroundRunning && (
              <Typography color="text.secondary" variant="caption" sx={{ alignSelf: 'center' }}>
                {t('india.refreshingHint')}
              </Typography>
            )}
          </Stack>

          {loading && <CatalogueSkeleton />}

          {!loading && error && (
            <Alert
              severity="error"
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    void providerQuery.refetch();
                    void catalogueQuery.refetch();
                  }}
                >
                  {t('common.retry')}
                </Button>
              }
            >
              {t('india.errorTitle')}
            </Alert>
          )}

          {!loading &&
            !error &&
            providerQuery.data &&
            !configured &&
            catalogue?.status === 'unavailable' && <CatalogueEmpty configured={false} />}

          {!loading && !error && configured && catalogue?.status === 'unavailable' && (
            <Alert severity={backgroundRunning ? 'info' : 'warning'}>
              <Typography component="h3" variant="subtitle1">
                {backgroundRunning ? t('india.loadingTitle') : t('india.unavailableTitle')}
              </Typography>
              {!backgroundRunning && (
                <Typography variant="body2">{catalogue.unavailableReason}</Typography>
              )}
            </Alert>
          )}

          {!loading && !error && catalogue && catalogue.status !== 'unavailable' && (
            <>
              <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <MetaLine label={t('india.source')} value={catalogue.sourceUrl} />
                <MetaLine
                  label={t('india.retrieved')}
                  value={formatIndiaTimestamp(catalogue.retrievedAt)}
                />
                <MetaLine label={t('india.version')} value={catalogue.version} />
              </Stack>
              {catalogue.staleReason && <Alert severity="warning">{catalogue.staleReason}</Alert>}
              {catalogue.missingSegments.length > 0 && (
                <Alert severity="warning">
                  Missing coverage: {catalogue.missingSegments.join(', ')}.
                </Alert>
              )}
              {catalogue.status === 'loading' ? (
                <CatalogueSkeleton />
              ) : rejectedMaster ? (
                <Alert severity="error">{t('india.masterRejected')}</Alert>
              ) : catalogue.items.length === 0 ? (
                <CatalogueEmpty configured />
              ) : (
                <ContractTable items={catalogue.items} />
              )}
              {catalogue.total > 0 && (
                <Stack
                  direction="row"
                  spacing={1}
                  useFlexGap
                  sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                >
                  <Button
                    variant="secondary"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                  >
                    {t('india.previous')}
                  </Button>
                  <Typography variant="body2">{t('india.page', { page, pages })}</Typography>
                  <Button
                    variant="secondary"
                    disabled={page >= pages}
                    onClick={() => setPage((value) => Math.min(pages, value + 1))}
                  >
                    {t('india.next')}
                  </Button>
                </Stack>
              )}
              {catalogue.warnings.length > 0 && (
                <>
                  <DividerLine />
                  <Typography component="h3" variant="subtitle2">
                    {t('india.warnings')}
                  </Typography>
                  <ul>
                    {catalogue.warnings.map((warning) => (
                      <li key={warning}>
                        <Typography color="text.secondary" variant="body2">
                          {warning}
                        </Typography>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
          {catalogue && <CatalogueDiagnostics catalogue={catalogue} />}
        </Stack>
      </Card>
    </Stack>
  );
}
