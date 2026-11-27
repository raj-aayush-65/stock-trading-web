import { useQuery } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button, Skeleton } from '@/ui';
import { ProvenanceBadge } from '@/features/market/ProvenanceBadge';
import { scannerApi } from './api';
import type { ReplayResult } from './contracts';

const labels = {
  waiting: 'Waiting for a daily close',
  triggered: 'Entry condition met',
  invalidated: 'Setup no longer valid',
  unavailable: 'Entry check unavailable',
};
const tradingDate = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'America/New_York',
});
const outcomes: Record<ReplayResult['outcome'], string> = {
  waiting_for_open: 'Waiting for the next completed day',
  open: 'Still open in the replay',
  skipped: 'Skipped entry',
  stop: 'Stop reached',
  target: 'Target reached',
  time_exit: 'Time exit',
  ambiguous: 'Exit order unknown',
};

export function TradePlanPanel({ scanId, rank }: { scanId: string; rank: number }) {
  const query = useQuery({
    queryKey: ['scanner', 'trade-plan', scanId, rank],
    queryFn: () => scannerApi.plan(scanId, rank),
    enabled: false,
    retry: false,
  });
  const plan = query.data;
  return (
    <Stack spacing={1}>
      <Button variant="secondary" loading={query.isFetching} onClick={() => void query.refetch()}>
        {plan ? 'Check daily plan again' : 'Check daily entry and exit plan'}
      </Button>
      {query.isFetching ? (
        <Skeleton height={160} aria-label="Checking the daily plan" />
      ) : query.isError ? (
        <Alert severity="error">Could not load the plan. Try again or run a new scan.</Alert>
      ) : plan ? (
        <>
          <Alert severity={plan.status === 'triggered' ? 'info' : 'warning'}>
            <strong>{labels[plan.status]}</strong> · {plan.reason}
          </Alert>
          {plan.observationAt && (
            <Typography variant="body2">
              Observed on {tradingDate.format(new Date(plan.observationAt))} (New York date)
            </Typography>
          )}
          <Typography variant="body2">
            Entry rule · A later daily close above {formatPrice(plan.entryLevel)}
          </Typography>
          <Typography variant="body2">Planned stop · {formatPrice(plan.stopLevel)}</Typography>
          <Typography variant="body2">
            Example targets · {plan.targets.map(({ price }) => formatPrice(price)).join(' or ')}
          </Typography>
          <Typography variant="body2">
            Time exit · Close of the{' '}
            {plan.timeExitSessions === 4 ? 'fourth' : plan.timeExitSessions} trading session after
            the entry signal
            {plan.exampleExitDate ? ` (${plan.exampleExitDate}, New York date)` : ''}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            These are hypothetical rules. The entry signal is based on a completed daily price.
            Actual fills, fees and gaps can change the outcome.
          </Typography>
          {plan.provenance && <ProvenanceBadge provenance={plan.provenance} />}
          {!!plan.replay?.length && (
            <Stack spacing={1}>
              <Typography component="h3" variant="subtitle2">
                Historical replay
              </Typography>
              <Typography variant="body2">
                Each target is a separate simulation. Entry uses the data feed’s next daily opening
                price. Results exclude fees, spread and slippage. Daily prices may include extended
                hours.
              </Typography>
              {plan.replay.map((replay, index) => (
                <ReplayOutcome key={`${replay.target}-${index}`} replay={replay} />
              ))}
            </Stack>
          )}
        </>
      ) : null}
    </Stack>
  );
}

function ReplayOutcome({ replay }: { replay: ReplayResult }) {
  return (
    <Alert severity={replay.outcome === 'ambiguous' ? 'warning' : 'info'}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {formatPrice(replay.target)} target · {outcomes[replay.outcome]}
      </Typography>
      <Typography variant="body2">{replay.reason}</Typography>
      {replay.entryAt && replay.entryPrice && (
        <Typography variant="body2">
          Simulated entry {formatPrice(replay.entryPrice)} on{' '}
          {tradingDate.format(new Date(replay.entryAt))} (New York date)
        </Typography>
      )}
      {replay.outcomeAt && (
        <Typography variant="body2">
          {replay.exitPrice ? `Simulated exit ${formatPrice(replay.exitPrice)}` : 'Outcome'} on{' '}
          {tradingDate.format(new Date(replay.outcomeAt))} (New York date)
        </Typography>
      )}
      {replay.grossPerShare !== null && (
        <Typography variant="body2">
          Gross result {formatPrice(replay.grossPerShare)} per share
        </Typography>
      )}
    </Alert>
  );
}

function formatPrice(price: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 8,
  }).format(Number(price));
}
