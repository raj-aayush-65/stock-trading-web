import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { Collapsible } from '@/ui';
import { CatalogueDiagnostics } from './CatalogueDiagnostics';
import { DividerLine, MetaLine, ProviderDetails } from './CatalogueParts';
import type { IndiaCatalogue, IndiaProvider } from './contracts';
import { formatIndiaTimestamp } from './format';

/** Provider and snapshot internals, collapsed so they do not crowd the plain-language view. */
export function TechnicalDetails({
  provider,
  catalogue,
}: {
  provider?: IndiaProvider;
  catalogue?: IndiaCatalogue;
}) {
  const { t } = useTranslation();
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
            </Stack>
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
