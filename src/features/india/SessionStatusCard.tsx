import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { Button, Card, Collapsible, SkeletonText } from '@/ui';
import { ApiError } from '@/lib/apiClient';
import { formatIndiaTimestamp } from './format';
import type { IndiaSession } from './sessions';
import { useIndiaSessions } from './useIndiaSessions';

function SessionDetails({ session, checkedAt }: { session: IndiaSession; checkedAt: string }) {
  const { t } = useTranslation();
  return (
    <Stack spacing={0.75}>
      <Typography variant="body2">
        {t('india.sessionsChecked')}: {formatIndiaTimestamp(checkedAt)}
      </Typography>
      {session.opens && session.closes && (
        <Typography variant="body2">
          {t('india.sessionHours', {
            opens: session.opens.slice(0, 5),
            closes: session.closes.slice(0, 5),
          })}
        </Typography>
      )}
      {session.version && (
        <Typography variant="body2">
          {t('india.calendarVersion')}: {session.version}
        </Typography>
      )}
      {session.effectiveTo && (
        <Typography variant="body2">
          {t('india.calendarCovers', { date: session.effectiveTo })}
        </Typography>
      )}
      {session.validUntil && (
        <Typography variant="body2">
          {t('india.calendarReviewBy', { time: formatIndiaTimestamp(session.validUntil) })}
        </Typography>
      )}
      <Typography variant="body2" color="text.secondary">
        {session.reason}
      </Typography>
      {(session.sources ?? []).map((source) => (
        <Link key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">
          {source.label} ({t(`india.grade_${source.grade}`)})
        </Link>
      ))}
      {!session.sources?.length && session.sourceUrl && (
        <Link href={session.sourceUrl} target="_blank" rel="noopener noreferrer">
          {t('india.calendarSource')} ({session.version})
        </Link>
      )}
    </Stack>
  );
}

export function SessionStatusCard() {
  const { t } = useTranslation();
  const query = useIndiaSessions();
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
            {query.data.warnings.map((warning) => (
              <Alert severity="warning" key={warning}>
                {warning}
              </Alert>
            ))}
            {query.data.sessions.length === 0 && (
              <Alert severity="info">{t('india.sessionsEmpty')}</Alert>
            )}
            {query.data.sessions.map((session) => (
              <Stack spacing={1} key={session.exchange}>
                <Typography component="h3" variant="subtitle1">
                  {session.exchange}: {t(`india.session_${session.state}`)}
                </Typography>
                <Alert
                  severity={
                    session.state === 'open'
                      ? 'success'
                      : session.state === 'unknown'
                        ? 'warning'
                        : 'info'
                  }
                >
                  {session.message ?? session.reason}
                </Alert>
                <Collapsible
                  id={`india-session-${session.exchange}`}
                  title={t('india.technicalTitle')}
                >
                  <SessionDetails session={session} checkedAt={query.data.checkedAt} />
                </Collapsible>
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
