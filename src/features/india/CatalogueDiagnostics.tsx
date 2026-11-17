import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import type { IndiaCatalogue } from './contracts';

export function CatalogueDiagnostics({ catalogue }: { catalogue: IndiaCatalogue }) {
  const { t } = useTranslation();
  if (!catalogue.quarantined.length) return null;
  return (
    <Alert severity="warning">
      <Stack spacing={1}>
        <Typography component="h3" variant="subtitle2">
          {t('india.quarantined')}: {catalogue.quarantined.length} {t('india.rejectionSample')}
        </Typography>
        <Typography variant="body2">{t('india.rejectionExplanation')}</Typography>
        {catalogue.quarantined.slice(0, 5).map((row) => (
          <Typography
            variant="body2"
            key={`${row.rowNumber}-${row.reason}`}
            sx={{ overflowWrap: 'anywhere' }}
          >
            {t('india.rejectionRow', { row: row.rowNumber })}: {row.tradingSymbol ?? '—'} —{' '}
            {row.reason}. {row.detail}
          </Typography>
        ))}
      </Stack>
    </Alert>
  );
}
