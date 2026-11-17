import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button, Card, SkeletonText } from '@/ui';
import { ApiError } from '@/lib/apiClient';
import { indiaApi } from './api';

export function SessionStatusCard() {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ['india', 'sessions'],
    queryFn: indiaApi.sessions,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  return (
    <Card aria-labelledby="india-sessions-title">
      <Stack spacing={1.5}>
        <Typography component="h2" variant="h6" id="india-sessions-title">
          {t('india.sessionsTitle')}
        </Typography>
        {query.isPending && (
          <div aria-label={t('india.sessionsLoading')}>
            <SkeletonText lines={3} />
          </div>
        )}
        {query.isError && (
          <Alert
            severity="warning"
            action={<Button onClick={() => void query.refetch()}>{t('common.retry')}</Button>}
          >
            {t(
              query.error instanceof ApiError && query.error.status === 404
                ? 'india.sessionsNotDeployed'
                : 'india.sessionsError',
            )}
          </Alert>
        )}
        {query.data && (
          <>
            <Typography variant="body2">
              {t('india.sessionsChecked')}:{' '}
              {new Intl.DateTimeFormat('en-IN', {
                timeZone: 'Asia/Kolkata',
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(new Date(query.data.checkedAt))}{' '}
              IST
            </Typography>
            <Typography variant="body2">
              {t(`india.persistence_${query.data.persistence}`)}
            </Typography>
            {query.data.warnings.map((warning) => (
              <Alert severity="warning" key={warning}>
                {warning}
              </Alert>
            ))}
            {query.data.sessions.length === 0 && (
              <Alert severity="info">{t('india.sessionsEmpty')}</Alert>
            )}
            {query.data.sessions.map((session) => (
              <Stack spacing={0.5} key={session.exchange}>
                <Typography component="h3" variant="subtitle1">
                  {session.exchange}: {t(`india.session_${session.state}`)}
                </Typography>
                <Typography variant="body2">{session.reason}</Typography>
                {session.opens && session.closes && (
                  <Typography variant="body2">
                    {session.opens}–{session.closes} IST
                  </Typography>
                )}
                {session.sourceUrl && (
                  <Link href={session.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {t('india.calendarSource')} ({session.version})
                  </Link>
                )}
              </Stack>
            ))}
            <Typography variant="body2" color="text.secondary">
              {t('india.sessionNotTradePermission')}
            </Typography>
          </>
        )}
      </Stack>
    </Card>
  );
}
