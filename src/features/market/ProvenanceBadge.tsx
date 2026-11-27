import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { quoteAge } from './quoteAge';
import { useMarketClock } from './useMarketClock';
import type { Provenance } from './types';
import { freshnessView, hasQualityWarning, sourceLabel } from './provenance';

/**
 * Shows where market data came from and how fresh it is. Delayed/EOD data is
 * never shown as live. Any provider warnings surface in a tooltip.
 */
function QuoteAgeLabel({ asOf }: { asOf: string | null }) {
  const { t } = useTranslation();
  const age = quoteAge(asOf, useMarketClock());
  return (
    <Typography variant="body2">
      {age === null ? t('market.quoteAgeUnknown') : t('market.quoteAge', { age })}
    </Typography>
  );
}

export function ProvenanceBadge({
  provenance,
  showQuoteAge = false,
}: {
  provenance: Provenance;
  showQuoteAge?: boolean;
}) {
  const { t } = useTranslation();
  const fresh = freshnessView(provenance);
  const asOf = provenance.asOf ? new Date(provenance.asOf) : null;
  const warning = hasQualityWarning(provenance);

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
      {showQuoteAge && <QuoteAgeLabel key={provenance.asOf} asOf={provenance.asOf} />}
      <Chip
        size="small"
        color={fresh.severity === 'warning' ? 'warning' : fresh.severity}
        variant="outlined"
        label={fresh.label}
      />
      <Typography variant="caption" color="text.secondary">
        {t('market.sourceAsOf', {
          source: sourceLabel(provenance),
          time: asOf ? asOf.toLocaleString() : t('market.unknownSourceTime'),
        })}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {t('market.retrievedAt', { time: new Date(provenance.ingestedAt).toLocaleString() })}
      </Typography>
      {warning && (
        <Tooltip title={provenance.warnings.join(' ') || t('market.partialCoverage')}>
          <Chip size="small" color="warning" variant="outlined" label={t('market.dataWarning')} />
        </Tooltip>
      )}
    </Stack>
  );
}
