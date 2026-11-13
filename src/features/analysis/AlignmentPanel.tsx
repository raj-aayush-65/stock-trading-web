import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button, Card, Skeleton } from '@/ui';
import { ProvenanceBadge } from '@/features/market/ProvenanceBadge';
import { analysisApi } from './api';

export function AlignmentPanel({ symbol }: { symbol: string }) {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ['analysis', 'alignment', symbol],
    queryFn: () => analysisApi.alignment(symbol),
    enabled: false,
    retry: false,
  });
  const data = query.data;
  return (
    <Card>
      <Stack spacing={2}>
        <Typography component="h2" variant="h6">
          {t('alignment.title')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('alignment.intro')}
        </Typography>
        <Button disabled={!symbol} loading={query.isFetching} onClick={() => void query.refetch()}>
          {t(query.isError ? 'alignment.retry' : data ? 'alignment.refresh' : 'alignment.run')}
        </Button>
        {query.isFetching ? (
          <Skeleton height={200} />
        ) : query.isError ? (
          <Alert severity="error">{t('alignment.error')}</Alert>
        ) : data ? (
          <>
            <Alert severity={data.status === 'insufficient_data' ? 'warning' : 'info'}>
              {t(`alignment.${data.status}`)}
            </Alert>
            <Typography variant="caption">
              {t('alignment.evaluated', {
                time: new Date(data.evaluatedAt).toLocaleString(),
                version: data.version,
              })}
            </Typography>
            {data.reasons.map((reason) => (
              <Alert severity="warning" key={reason}>
                {reason}
              </Alert>
            ))}
            <Stack spacing={2}>
              {data.frames.map((frame) => (
                <Card key={frame.timeframe}>
                  <Stack spacing={1}>
                    <Typography component="h3" variant="subtitle1">
                      {t(`alignment.${frame.timeframe}`)}
                    </Typography>
                    <Typography variant="body2">{t(`alignment.frame_${frame.status}`)}</Typography>
                    <Typography variant="caption">
                      {t('alignment.sample', {
                        count: frame.barsUsed,
                        hours: frame.maximumAgeHours,
                      })}
                    </Typography>
                    <Typography variant="caption">
                      {t('alignment.asOf', {
                        time: frame.analysisAsOf
                          ? new Date(frame.analysisAsOf).toLocaleString()
                          : t('alignment.unknown'),
                      })}
                    </Typography>
                    {frame.close !== null && (
                      <Typography variant="body2">
                        {t('alignment.values', {
                          close: frame.close,
                          sma20: frame.sma20,
                          sma50: frame.sma50,
                        })}
                      </Typography>
                    )}
                    {frame.provenance && <ProvenanceBadge provenance={frame.provenance} />}
                    {[...frame.reasons, ...frame.warnings].map((note, index) => (
                      <Typography key={index} variant="caption" color="text.secondary">
                        {note}
                      </Typography>
                    ))}
                  </Stack>
                </Card>
              ))}
            </Stack>
            {data.warnings.map((warning) => (
              <Typography key={warning} variant="caption" color="text.secondary">
                {warning}
              </Typography>
            ))}
          </>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {t('alignment.idle')}
          </Typography>
        )}
      </Stack>
    </Card>
  );
}
