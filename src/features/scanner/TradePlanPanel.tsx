import { useQuery } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button, Skeleton } from '@/ui';
import { ScanPaperEntry } from '@/features/usPaper/ScanPaperEntry';
import { ProvenanceBadge } from '@/features/market/ProvenanceBadge';
import { scannerApi } from './api';
import { PositionSizePreview } from './PositionSizePreview';
import { ReplayCostPanel } from './ReplayCostPanel';
import type { z } from 'zod';
import type { ReplayResult, tradePlanSchema } from './contracts';

type TradePlan = z.infer<typeof tradePlanSchema>;

const easternTime = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/New_York',
});

const labels = {
  waiting: 'Daily confirmation pending',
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
        {plan ? 'Refresh entry and exit plan' : 'Check entry and exit plan'}
      </Button>
      {query.isFetching ? (
        <Skeleton height={160} aria-label="Checking the entry and exit plan" />
      ) : query.isError ? (
        <Alert severity="error">Could not load the plan. Try again or run a new scan.</Alert>
      ) : plan ? (
        <>
          {plan.sessionEntry && (
            <SessionEntryDetails
              plan={plan}
              entry={plan.sessionEntry}
              scanId={scanId}
              rank={rank}
            />
          )}
          <Typography component="h3" variant="subtitle2">
            Daily setup and replay
          </Typography>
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
              <ReplayCostPanel outcomes={plan.replay} />
            </Stack>
          )}
        </>
      ) : null}
    </Stack>
  );
}

function SessionEntryDetails({
  plan,
  entry,
  scanId,
  rank,
}: {
  scanId: string;
  rank: number;
  plan: TradePlan;
  entry: NonNullable<TradePlan['sessionEntry']>;
}) {
  return (
    <Stack spacing={1}>
      <Typography component="h3" variant="subtitle2">
        15-minute regular-session check
      </Typography>
      <Alert severity={entry.status === 'in_range' ? 'info' : 'warning'}>{entry.reason}</Alert>
      {entry.closedAt && entry.observedClose && (
        <Typography variant="body2">
          Latest completed close {formatPrice(entry.observedClose)} at{' '}
          {easternTime.format(new Date(entry.closedAt))} ET
        </Typography>
      )}
      <Typography variant="body2">
        Entry range above {formatPrice(plan.entryLevel)} up to {formatPrice(entry.maximumEntry)}
      </Typography>
      <Typography variant="body2">
        If filled, planned stop-loss {formatPrice(plan.stopLevel)}. Example take-profit levels{' '}
        {plan.targets.map(({ price }) => formatPrice(price)).join(' or ')}. If neither level is
        reached, the example time exit is the regular close of the fourth trading session after
        entry.
      </Typography>
      <Typography variant="caption" color="text.secondary">
        Use the current ask to check entry. A limit can go unfilled, and an opening gap can cause an
        exit below the stop. Recheck before acting.
      </Typography>
      {entry.quoteCheck && (
        <Alert severity={entry.quoteCheck.status === 'in_range' ? 'info' : 'warning'}>
          <Typography variant="body2">{entry.quoteCheck.reason}</Typography>
          {entry.quoteCheck.bid &&
            entry.quoteCheck.ask &&
            entry.quoteCheck.spread &&
            entry.quoteCheck.observedAt && (
              <Typography variant="body2">
                Bid {formatPrice(entry.quoteCheck.bid)} · Ask {formatPrice(entry.quoteCheck.ask)} ·
                Spread {formatPrice(entry.quoteCheck.spread)} ·{' '}
                {easternTime.format(new Date(entry.quoteCheck.observedAt))} ET
              </Typography>
            )}
        </Alert>
      )}
      {entry.status === 'in_range' && (
        <PositionSizePreview entry={entry.maximumEntry} stop={plan.stopLevel} />
      )}
      {entry.quoteCheck?.status === 'in_range' && (
        <ScanPaperEntry scanId={scanId} rank={rank} maximumPrice={entry.maximumEntry} />
      )}
      {entry.provenance && <ProvenanceBadge provenance={entry.provenance} />}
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
