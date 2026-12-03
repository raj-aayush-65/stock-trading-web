import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Card } from '@/ui';
import { formatIndiaTimestamp } from './format';
import type { HistoryView } from './history';
import type { SmcAnalysis } from './smc';

export function HistoricalResearchBrief({
  history,
  analysis,
}: {
  history: HistoryView;
  analysis: SmcAnalysis | null;
}) {
  const last = history.candles.at(-1);
  if (!last) return null;

  return (
    <Card>
      <Stack component="section" aria-label="Historical research brief" spacing={1.5}>
        <Typography component="h3" variant="h6">
          Historical research brief
        </Typography>
        <Typography variant="body2">
          {history.contract.tradingSymbol} futures · {history.interval} · last shown candle starts{' '}
          {formatIndiaTimestamp(last.time)} (IST)
        </Typography>
        <Alert severity="warning">
          Historical research only, not a live buy or sell signal. Candle closure, coverage and
          freshness are unverified. Levels may use later candles within this snapshot and may
          already have been crossed; they are not executable prices.
        </Alert>
        {!analysis ? (
          <Typography>
            No completed analysis for this selection. Run SMC setup analysis below to study it.
          </Typography>
        ) : analysis.setups.length === 0 ? (
          <Typography>No historical setup matched the current rules for this selection.</Typography>
        ) : (
          <Stack spacing={1.5}>
            {analysis.setups.map((setup, index) => (
              <Stack
                component="article"
                key={`${setup.setupType}-${setup.bosCandleIndex}-${index}`}
                spacing={0.5}
              >
                <Typography variant="subtitle1">
                  {setup.htfBias === 'bullish' ? 'Bullish' : 'Bearish'} historical rule match
                </Typography>
                <Typography variant="body2">
                  {setup.setupType.replace(/_/g, ' ')} · Entry reference: {setup.entryReference} ·
                  Stop reference: {setup.stopLevel} · Target reference: {setup.targetLevel} futures
                  points
                </Typography>
                <Typography variant="body2">
                  Conflicting patterns: {setup.confluenceScore.conflictingCount}. These patterns
                  provide context, not a probability of success.
                </Typography>
              </Stack>
            ))}
          </Stack>
        )}
        {analysis && (
          <Typography variant="body2" color="text.secondary">
            See SMC setup analysis below for the complete gate log, no-trade reasons and warnings.
            No predictive accuracy has been established.
          </Typography>
        )}
      </Stack>
    </Card>
  );
}
