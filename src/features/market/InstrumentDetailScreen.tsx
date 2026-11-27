import { useState } from 'react';
import { IndicatorPanel } from '@/features/analysis/IndicatorPanel';
import { AlignmentPanel } from '@/features/analysis/AlignmentPanel';
import { ScreeningPanel } from '@/features/analysis/ScreeningPanel';
import { FilingsPanel } from '@/features/news/FilingsPanel';
import { UsSessionStatus } from './UsSessionStatus';
import { QuotePrice } from './QuotePrice';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { Badge, Card, Skeleton } from '@/ui';
import { ApiError } from '@/lib/apiClient';
import { marketApi } from './api';
import { PriceChart } from './PriceChart';
import { ProvenanceBadge } from './ProvenanceBadge';
import { AddToWatchlist } from './AddToWatchlist';
import type { Timeframe } from './types';

const TIMEFRAMES: Timeframe[] = ['15min', '1h', '1day', '1week'];

/** Instrument detail: latest quote, candlestick chart, and add-to-watchlist. */
export function InstrumentDetailScreen() {
  const { t } = useTranslation();
  const { symbol = '' } = useParams();
  const [timeframe, setTimeframe] = useState<Timeframe>('1day');

  const quote = useQuery({
    queryKey: ['market', 'quote', symbol],
    queryFn: () => marketApi.quote(symbol),
    enabled: symbol.length > 0,
  });
  const bars = useQuery({
    queryKey: ['market', 'bars', symbol, timeframe],
    queryFn: () => marketApi.bars(symbol, timeframe),
    enabled: symbol.length > 0,
  });

  return (
    <div className="workspace">
      <section className="workspace-heading">
        <div>
          <p className="eyebrow">{t('market.eyebrow')}</p>
          <h1>{symbol}</h1>
          <p className="muted">{t('market.detailIntro')}</p>
        </div>
        <Badge>{t('market.usStocksEtfs')}</Badge>
      </section>

      <UsSessionStatus />
      <Card>
        {quote.isLoading ? (
          <Skeleton height={48} />
        ) : quote.isError ? (
          <Alert severity="error">
            {quote.error instanceof ApiError ? quote.error.message : t('market.genericError')}
          </Alert>
        ) : quote.data ? (
          <Stack spacing={1}>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
              <QuotePrice quote={quote.data.quote} />
              <AddToWatchlist symbol={symbol} />
            </Stack>
            <ProvenanceBadge provenance={quote.data.provenance} showQuoteAge />
          </Stack>
        ) : null}
      </Card>

      <Card>
        <Stack spacing={2}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}
          >
            <Typography component="h2" variant="h6">
              {t('market.priceHistory')}
            </Typography>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={timeframe}
              onChange={(_e, value: Timeframe | null) => value && setTimeframe(value)}
              aria-label={t('market.timeframe')}
            >
              {TIMEFRAMES.map((tf) => (
                <ToggleButton key={tf} value={tf}>
                  {tf}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Stack>

          {bars.isLoading ? (
            <Skeleton height={320} />
          ) : bars.isError ? (
            <Alert severity="error">
              {bars.error instanceof ApiError ? bars.error.message : t('market.genericError')}
            </Alert>
          ) : bars.data && bars.data.bars.length > 0 ? (
            <Box>
              <Typography variant="body2" color="text.secondary">
                {t('market.chartHint')}
              </Typography>
              <PriceChart bars={bars.data.bars} />
              <Box sx={{ mt: 1 }}>
                <ProvenanceBadge provenance={bars.data.provenance} />
              </Box>
            </Box>
          ) : (
            <Alert severity="info">{t('market.noBars')}</Alert>
          )}
        </Stack>
      </Card>
      <IndicatorPanel symbol={symbol} timeframe={timeframe} />
      <AlignmentPanel key={`alignment-${symbol}`} symbol={symbol} />
      <ScreeningPanel key={symbol} symbol={symbol} />
      <FilingsPanel key={`filings-${symbol}`} symbol={symbol} />
    </div>
  );
}
