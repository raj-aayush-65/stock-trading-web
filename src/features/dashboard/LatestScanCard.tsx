import { Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Card, Skeleton } from '@/ui';
import { scannerApi } from '@/features/scanner/api';

/** Summary of the user's most recent scan (in-memory on the server; may be absent). */
export function LatestScanCard() {
  const { t } = useTranslation();
  const latest = useQuery({
    queryKey: ['scanner', 'latest'],
    queryFn: () => scannerApi.latest(),
    retry: false,
  });
  const job = latest.data;

  return (
    <Card aria-labelledby="latest-scan-title">
      <Stack spacing={1}>
        <Typography component="h2" variant="h6" id="latest-scan-title">
          {t('dashboard.latestScan')}
        </Typography>
        {latest.isPending ? (
          <Skeleton height={48} />
        ) : latest.isError ? (
          <Typography variant="body2" color="text.secondary">
            {t('dashboard.scanUnavailable')}
          </Typography>
        ) : !job ? (
          <Typography variant="body2" color="text.secondary">
            {t('dashboard.noScanYet')}
          </Typography>
        ) : (
          <Typography variant="body2">
            {t(`dashboard.scanStatus_${job.status}`, {
              setups: job.setups.length,
              attempted: job.attempted,
              total: job.total,
            })}
          </Typography>
        )}
        <Link component={RouterLink} to="/scanner" variant="body2">
          {t('dashboard.openScanner')}
        </Link>
      </Stack>
    </Card>
  );
}
