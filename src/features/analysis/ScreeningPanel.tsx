import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { Button, Card, Form, FormTextField, Skeleton } from '@/ui';
import { useApiForm } from '@/lib/forms/useApiForm';
import { ProvenanceBadge } from '@/features/market/ProvenanceBadge';
import { screeningApi } from './screeningApi';
import { screenInputForSymbol, type ScreenInput, type ScreenResult } from './screeningContracts';

export function ScreeningPanel({ symbol }: { symbol: string }) {
  const { t } = useTranslation();
  const [result, setResult] = useState<ScreenResult | null>(null);
  const form = useApiForm<ScreenInput>({
    schema: screenInputForSymbol(symbol, t('market.screenSameSymbol', { symbol })),
    defaultValues: {
      benchmark: symbol.toUpperCase() === 'SPY' ? 'QQQ' : 'SPY',
      minimumAverageVolume: '100000',
      minimumAverageTradedValue: '1000000',
      maximumAgeHours: '168',
    },
    onSubmit: async (input) => {
      setResult(null);
      setResult(await screeningApi.get(symbol, input));
    },
  });
  const fields = [
    'benchmark',
    'minimumAverageVolume',
    'minimumAverageTradedValue',
    'maximumAgeHours',
  ] as const;
  const metrics = [
    'instrumentReturnPercent',
    'benchmarkReturnPercent',
    'excessReturnPercentagePoints',
    'averageVolume',
    'averageTradedValue',
    'relativeVolume',
  ] as const;
  return (
    <Card>
      <Stack spacing={2}>
        <Typography component="h2" variant="h6">
          {t('market.screenTitle')}
        </Typography>
        <Typography color="text.secondary" variant="body2">
          {t('market.screenIntro')}
        </Typography>
        <Form form={form}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
              gap: 2,
            }}
          >
            {fields.map((name) => (
              <FormTextField
                key={name}
                name={name}
                control={form.control}
                registerFieldNode={form.registerFieldNode}
                label={t(`market.screen_${name}`)}
                disabled={form.formState.isSubmitting}
                inputMode={name === 'benchmark' ? 'text' : 'numeric'}
              />
            ))}
          </Box>
          <Button type="submit" loading={form.formState.isSubmitting}>
            {t('market.screenRun')}
          </Button>
        </Form>
        {form.formState.isSubmitting ? (
          <Skeleton height={180} />
        ) : result ? (
          <>
            <Alert severity={result.status === 'passes_filters' ? 'info' : 'warning'}>
              {t(`market.screen_${result.status}`)}
            </Alert>
            <Typography variant="caption">
              {result.symbol} / {result.benchmark} · {new Date(result.evaluatedAt).toLocaleString()}
            </Typography>
            <Typography variant="caption">{t('market.screenApplied', result.filters)}</Typography>
            {result.windowStart && result.windowEnd ? (
              <Typography variant="caption">
                {t('market.screenWindow', {
                  start: new Date(result.windowStart).toLocaleString(),
                  end: new Date(result.windowEnd).toLocaleString(),
                })}
              </Typography>
            ) : null}
            {result.reasons.map((reason) => (
              <Alert key={reason} severity="warning">
                {reason}
              </Alert>
            ))}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
                gap: 2,
              }}
            >
              {metrics.map((name) => (
                <Card key={name}>
                  <Typography variant="body2" color="text.secondary">
                    {t(`market.screen_${name}`)}
                  </Typography>
                  <Typography variant="h6">
                    {result[name] === null
                      ? t('market.screenUnavailable')
                      : t('market.screenMetric', { value: Number(result[name]) })}
                  </Typography>
                </Card>
              ))}
            </Box>
            <ProvenanceBadge provenance={result.provenance} />
            {result.benchmarkProvenance ? (
              <ProvenanceBadge provenance={result.benchmarkProvenance} />
            ) : null}
            {result.warnings.map((warning, i) => (
              <Typography key={i} variant="caption" color="text.secondary">
                {warning}
              </Typography>
            ))}
          </>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {t('market.screenEmpty')}
          </Typography>
        )}
      </Stack>
    </Card>
  );
}
