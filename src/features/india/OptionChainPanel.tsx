import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/lib/apiClient';
import { Button, Card, Collapsible, EmptyState, Skeleton, SkeletonText } from '@/ui';
import { indiaApi } from './api';
import { ChainTable } from './ChainTable';
import { LivePricesPanel } from './LivePricesPanel';
import { HistoryPanel } from './HistoryPanel';
import { futureContractId, num } from './priceFormat';
import { formatIndiaTimestamp } from './format';
import { priceFreshness } from './freshness';
import type { PriceFreshness } from './StatusStrip';

const STRIKE_CHOICES = [5, 10, 15] as const;

function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function errorText(error: unknown, fallback: string): string {
  return error instanceof ApiError ? (error.body?.error.message ?? error.message) : fallback;
}

function notConfigured(error: unknown): boolean {
  return error instanceof ApiError && error.body?.error.code === 'india_provider_not_configured';
}

export function OptionChainPanel({
  onFreshness,
}: {
  onFreshness?: (value: PriceFreshness) => void;
}) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<string | null>(null);
  const [strikes, setStrikes] = useState<number>(10);
  const now = useNow(15_000);
  const expiries = useQuery({ queryKey: ['india', 'expiries'], queryFn: indiaApi.expiries });
  const list = expiries.data?.expiries ?? [];
  const expiry = chosen ?? list.find((item) => item.optionCount > 0)?.expiry ?? null;
  const chain = useQuery({
    queryKey: ['india', 'chain', expiry, strikes],
    queryFn: () => indiaApi.chain(expiry as string, strikes),
    enabled: expiry !== null,
    refetchInterval: 30_000,
    retry: false,
  });
  const nearestFuture = list.find((item) => item.hasFuture);
  const futureId =
    expiries.data && nearestFuture
      ? futureContractId(expiries.data.underlying, nearestFuture.expiry)
      : null;
  const future = useQuery({
    queryKey: ['india', 'quotes', futureId],
    queryFn: () => indiaApi.quotes([futureId as string]),
    enabled: futureId !== null && chain.isSuccess,
    refetchInterval: 30_000,
    retry: false,
  });
  const freshness = priceFreshness(chain.data?.provenance, now);
  const freshState = freshness.state;
  const freshAt = freshness.receivedAt;
  useEffect(() => {
    onFreshness?.({ state: freshState, receivedAt: freshAt });
  }, [onFreshness, freshState, freshAt]);

  const futureItem = future.data?.items[0];
  return (
    <Card aria-labelledby="india-chain-title">
      <Stack spacing={2}>
        <Typography component="h2" id="india-chain-title" variant="h6">
          {t('india.chainTitle')}
        </Typography>
        <Typography color="text.secondary" variant="body2">
          {t('india.chainIntro')}
        </Typography>
        {expiries.isPending && (
          <div aria-label={t('india.chainLoading')}>
            <SkeletonText lines={2} />
          </div>
        )}
        {expiries.isError && (
          <Alert
            severity="warning"
            action={<Button onClick={() => void expiries.refetch()}>{t('common.retry')}</Button>}
          >
            {errorText(expiries.error, t('india.chainError'))}
          </Alert>
        )}
        {expiries.isSuccess && list.length === 0 && (
          <EmptyState
            title={t('india.chainNoExpiries')}
            description={t('india.chainNoExpiriesBody')}
          />
        )}
        {expiry && (
          <Stack
            direction="row"
            spacing={2}
            useFlexGap
            sx={{ flexWrap: 'wrap', alignItems: 'center' }}
          >
            <TextField
              select
              size="small"
              label={t('india.chainExpiry')}
              value={expiry}
              onChange={(event) => setChosen(event.target.value)}
              sx={{ minWidth: 200 }}
            >
              {list
                .filter((item) => item.optionCount > 0)
                .map((item) => (
                  <MenuItem key={item.expiry} value={item.expiry}>
                    {item.expiry}
                  </MenuItem>
                ))}
            </TextField>
            <ToggleButtonGroup
              exclusive
              size="small"
              aria-label={t('india.chainStrikes')}
              value={strikes}
              onChange={(_, value: number | null) => value && setStrikes(value)}
            >
              {STRIKE_CHOICES.map((count) => (
                <ToggleButton key={count} value={count}>
                  {t('india.chainStrikeChoice', { count })}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            <Button
              variant="secondary"
              loading={chain.isFetching}
              onClick={() => void chain.refetch()}
            >
              {t('india.chainRefresh')}
            </Button>
          </Stack>
        )}
        {chain.isPending && expiry && (
          <Stack spacing={1} aria-label={t('india.chainLoading')}>
            <Skeleton height={28} width="40%" />
            <Skeleton height={220} />
          </Stack>
        )}
        {chain.isError &&
          (notConfigured(chain.error) ? (
            <EmptyState
              title={t('india.chainNeedsToken')}
              description={t('india.chainNeedsTokenBody')}
            />
          ) : (
            <Alert
              severity="error"
              action={<Button onClick={() => void chain.refetch()}>{t('common.retry')}</Button>}
            >
              {errorText(chain.error, t('india.chainError'))}
            </Alert>
          ))}
        {chain.data && (
          <>
            <Stack direction="row" spacing={3} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Typography variant="body1">
                {t('india.underlyingLast', { price: num(chain.data.underlyingLastPrice) })}
              </Typography>
              {chain.data.lotSize && (
                <Typography variant="body1">
                  {t('india.chainLot', { lot: chain.data.lotSize })}
                </Typography>
              )}
              {futureItem && (
                <Typography variant="body1">
                  {t('india.futureLine', {
                    expiry: futureItem.expiry,
                    last: num(futureItem.lastPrice),
                    bid: num(futureItem.bid),
                    ask: num(futureItem.ask),
                  })}
                </Typography>
              )}
            </Stack>
            <Alert severity={freshness.state === 'fresh' ? 'info' : 'warning'}>
              {t(`india.chainFresh_${freshness.state}`, {
                time: formatIndiaTimestamp(chain.data.provenance.receivedAt),
              })}{' '}
              {t('india.lastNotFill')}
            </Alert>
            {chain.data.warnings.map((warning) => (
              <Alert severity="warning" key={warning}>
                {warning}
              </Alert>
            ))}
            {chain.data.rows.length === 0 ? (
              <EmptyState title={t('india.chainEmpty')} description={t('india.chainEmptyBody')} />
            ) : (
              <ChainTable chain={chain.data} />
            )}
            <LivePricesPanel key={chain.data.expiry} chain={chain.data} />
            <Collapsible id="india-chain-details" title={t('india.technicalTitle')}>
              <Stack spacing={0.75}>
                <Typography variant="body2">{chain.data.provenance.sourceTimeNote}</Typography>
                <Typography variant="body2">{chain.data.greeksNote}</Typography>
                <Typography variant="body2">{chain.data.oiNote}</Typography>
                <Typography variant="body2">
                  {t('india.chainEndpoint', {
                    endpoint: chain.data.provenance.endpoint,
                    cached: chain.data.provenance.cached ? t('india.yes') : t('india.no'),
                  })}
                </Typography>
                {future.isError && (
                  <Typography variant="body2">
                    {t('india.futureError')} {errorText(future.error, '')}
                  </Typography>
                )}
              </Stack>
            </Collapsible>
          </>
        )}
        <HistoryPanel chain={chain.data} future={futureItem} />
      </Stack>
    </Card>
  );
}
