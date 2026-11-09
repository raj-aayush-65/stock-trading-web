import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button, Card, Skeleton } from '@/ui';
import { TrendIcon } from '@/ui/icons';
import { ProvenanceBadge } from '@/features/market/ProvenanceBadge';
import type { Timeframe } from '@/features/market/types';
import { analysisApi } from './api';

export function IndicatorPanel({ symbol, timeframe }: { symbol: string; timeframe: Timeframe }) {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ['analysis', symbol, timeframe],
    queryFn: () => analysisApi.get(symbol, timeframe),
    enabled: !!symbol,
    retry: false,
  });
  const data = query.data;
  return (
    <Card>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <TrendIcon color="primary" />
          <Typography component="h2" variant="h6">
            {t('market.indicatorsTitle')}
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {t('market.indicatorsIntro', { timeframe })}
        </Typography>
        {query.isPending ? (
          <Skeleton height={180} />
        ) : query.isError ? (
          <Alert
            severity="error"
            action={
              <Button variant="secondary" onClick={() => void query.refetch()}>
                {t('market.indicatorsRetry')}
              </Button>
            }
          >
            {t('market.indicatorsError')}
          </Alert>
        ) : data ? (
          <>
            <Alert severity={data.status === 'blocked' ? 'warning' : 'info'}>
              {t(`market.indicators_${data.status}`)}
            </Alert>
            <Typography variant="caption">
              {t('market.indicatorsSample', { count: data.barsUsed, version: data.version })}
            </Typography>
            <Typography variant="caption">
              {t('market.indicatorsAsOf', {
                time: data.analysisAsOf
                  ? new Date(data.analysisAsOf).toLocaleString()
                  : t('market.unknownSourceTime'),
              })}
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
                gap: 2,
              }}
            >
              {data.indicators.map((item) => (
                <Card key={item.name}>
                  <Typography variant="body2" color="text.secondary">
                    {t(`market.indicator_${item.name}`)}
                  </Typography>
                  <Typography variant="h6">
                    {item.value === null
                      ? t('market.indicatorsWarmup', { count: item.requiredBars })
                      : item.value}
                  </Typography>
                </Card>
              ))}
            </Box>
            <ProvenanceBadge provenance={data.provenance} />
            {data.warnings.map((warning, index) => (
              <Typography key={index} variant="caption" color="text.secondary">
                {warning}
              </Typography>
            ))}
          </>
        ) : null}
      </Stack>
    </Card>
  );
}
