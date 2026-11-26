import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { Collapsible } from '@/ui';
import { CatalogueDiagnostics } from './CatalogueDiagnostics';
import { DividerLine, MetaLine, ProviderDetails } from './CatalogueParts';
import type { IndiaCatalogue, IndiaProvider } from './contracts';
import { formatIndiaTimestamp } from './format';

function FieldCensus({ catalogue }: { catalogue: IndiaCatalogue }) {
  const { t } = useTranslation();
  const values = catalogue.coverage?.futureFieldValues ?? [];
  if (!values.length) return null;
  return (
    <Stack spacing={0.5}>
      <Typography component="h4" variant="subtitle2">
        {t('india.censusTitle')}
      </Typography>
      <Typography color="text.secondary" variant="body2">
        {t('india.censusHelp')}
      </Typography>
      <Stack component="ul" spacing={0.25} sx={{ m: 0, pl: 2.5 }}>
        {values.map((value) => (
          <li key={`${value.column}-${value.rawValue}-${value.treatment}`}>
            <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
              {value.column} ={' '}
              {value.rawValue === '' ? t('india.censusEmpty') : `'${value.rawValue}'`}:{' '}
              {t('india.coverageRows', { count: value.rows })},{' '}
              {t(`india.census_${value.treatment}`)}
            </Typography>
          </li>
        ))}
      </Stack>
    </Stack>
  );
}

/** Provider and snapshot internals, collapsed so they do not crowd the plain-language view. */
export function TechnicalDetails({
  provider,
  catalogue,
}: {
  provider?: IndiaProvider;
  catalogue?: IndiaCatalogue;
}) {
  const { t } = useTranslation();
  const reasons = catalogue?.coverage?.reasons ?? [];
  return (
    <Collapsible id="india-technical" title={t('india.technicalTitle')}>
      <Stack spacing={2}>
        {provider && <ProviderDetails provider={provider} />}
        {catalogue && catalogue.status !== 'unavailable' && (
          <>
            <DividerLine />
            <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <MetaLine label={t('india.source')} value={catalogue.sourceUrl} />
              <MetaLine
                label={t('india.retrieved')}
                value={formatIndiaTimestamp(catalogue.retrievedAt)}
              />
              <MetaLine label={t('india.version')} value={catalogue.version} />
              {catalogue.storage && (
                <MetaLine label={t('india.storageState')} value={catalogue.storage.state} />
              )}
            </Stack>
            {catalogue.storage?.message && (
              <Typography variant="body2">{catalogue.storage.message}</Typography>
            )}
            {reasons.length > 0 && (
              <Stack component="ul" spacing={0.25} sx={{ m: 0, pl: 2.5 }}>
                {reasons.map((reason) => (
                  <li key={reason.code}>
                    <Typography variant="body2">
                      {t('india.reasonCode')}: {reason.code} ({reason.count})
                    </Typography>
                  </li>
                ))}
              </Stack>
            )}
            <FieldCensus catalogue={catalogue} />
            {catalogue.warnings.length > 0 && (
              <>
                <Typography component="h4" variant="subtitle2">
                  {t('india.warnings')}
                </Typography>
                <ul>
                  {catalogue.warnings.map((warning) => (
                    <li key={warning}>
                      <Typography color="text.secondary" variant="body2">
                        {warning}
                      </Typography>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        {catalogue && <CatalogueDiagnostics catalogue={catalogue} />}
      </Stack>
    </Collapsible>
  );
}
