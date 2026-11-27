import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import { useTranslation } from 'react-i18next';
import { ARCA_EXTENDED_HOURS_URL, NYSE_SCHEDULE_URL, usSession } from './usSession';
import { useMarketClock } from './useMarketClock';

const indiaTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function UsSessionStatus() {
  const { t } = useTranslation();
  const session = usSession(useMarketClock());
  const state = session.state;
  const nextTime =
    state !== 'unknown' && session.next !== null ? indiaTime.format(session.next) : null;
  return (
    <Alert severity="info" role="status">
      {t(`market.session_${state}`)}{' '}
      {state !== 'unknown' &&
        nextTime !== null &&
        ('nextSession' in session
          ? t('market.sessionNextOpen', {
              time: nextTime,
              session: t(`market.sessionName_${session.nextSession}`),
            })
          : t(session.earlyClose ? 'market.sessionEarlyClose' : 'market.sessionClose', {
              time: nextTime,
            }))}{' '}
      {state !== 'unknown' && nextTime === null && t('market.sessionNextUnknown')}{' '}
      <Link href={NYSE_SCHEDULE_URL} target="_blank" rel="noopener noreferrer">
        {t('market.sessionSource')}
      </Link>{' '}
      <Link href={ARCA_EXTENDED_HOURS_URL} target="_blank" rel="noopener noreferrer">
        {t('market.sessionExtendedSource')}
      </Link>{' '}
      {t('market.sessionCoverage')}
    </Alert>
  );
}
