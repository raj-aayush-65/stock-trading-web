import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import type { IndiaCatalogue } from './contracts';

/** Explains why coverage is partial using only counts the backend actually measured. */
export function CoveragePanel({ catalogue }: { catalogue: IndiaCatalogue }) {
  const { t } = useTranslation();
  const coverage = catalogue.coverage;
  if (catalogue.status !== 'partial' && coverage?.state !== 'partial') return null;
  if (!coverage) {
    return (
      <Alert severity="warning">
        <Typography variant="body2">{t('india.partialNoDetail')}</Typography>
      </Alert>
    );
  }
  return (
    <Alert severity="warning" aria-label={t('india.coverageTitle')}>
      <Stack spacing={1}>
        <Typography component="h3" variant="subtitle2">
          {t('india.coverageTitle')}
        </Typography>
        <Typography variant="body2">{coverage.summary}</Typography>
        {coverage.reasons.length === 0 && coverage.rejectedRows > 0 && (
          <Typography variant="body2">{t('india.coverageNoReasons')}</Typography>
        )}
        <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.5 }}>
          {coverage.reasons.map((reason) => (
            <li key={reason.code}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {t('india.coverageRows', { count: reason.count })}: {reason.meaning}
              </Typography>
              <Typography variant="body2">
                {t('india.coverageAction')} {reason.action}
              </Typography>
            </li>
          ))}
        </Stack>
        <Typography color="text.secondary" variant="caption">
          {t('india.coverageFootnote')}
        </Typography>
      </Stack>
    </Alert>
  );
}
