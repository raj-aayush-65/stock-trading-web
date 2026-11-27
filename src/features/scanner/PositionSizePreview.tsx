import { useQuery } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { usRiskApi } from '@/features/profile/usRiskContracts';
import { Skeleton } from '@/ui';
import { estimatePosition } from './estimatePosition';

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 8,
});

export function PositionSizePreview({ entry, stop }: { entry: string; stop: string }) {
  const query = useQuery({
    queryKey: ['scanner', 'us-risk-settings'],
    queryFn: ({ signal }) => usRiskApi.read(signal),
    retry: false,
    gcTime: 0,
  });

  if (query.isPending) return <Skeleton height={64} aria-label="Loading saved risk limits" />;
  if (query.isError) {
    return (
      <Alert severity="warning">Could not load your saved limits. Refresh the plan to retry.</Alert>
    );
  }
  if (!query.data) {
    return (
      <Alert severity="info">
        Save a capital budget and loss limit in Profile to see a share estimate.
      </Alert>
    );
  }
  if (query.data.lossScope !== 'per_trade') {
    return (
      <Alert severity="info">
        Your loss limit applies{' '}
        {query.data.lossScope === 'per_day' ? 'to the full trading day' : 'across open trades'}. A
        share estimate requires tracking the risk already used by other trades.
      </Alert>
    );
  }

  const estimate = estimatePosition(query.data, entry, stop);
  if (!estimate) return null;
  return (
    <Stack spacing={0.5}>
      <Typography component="h4" variant="subtitle2">
        Position size estimate
      </Typography>
      {estimate.shares === 0 ? (
        <Alert severity="info">
          Your saved budget and loss limit do not cover one whole share at the entry cap.
        </Alert>
      ) : (
        <Typography variant="body2">
          Up to {estimate.shares.toLocaleString('en-US')}{' '}
          {estimate.shares === 1 ? 'whole share' : 'whole shares'} at {usd.format(Number(entry))}{' '}
          per share. Estimated cost {usd.format(estimate.costUsd)}. Planned loss at the stop{' '}
          {usd.format(estimate.stopLossUsd)}.
        </Typography>
      )}
      <Typography variant="caption" color="text.secondary">
        This uses your saved planning budget. Fees and a fill below the stop can increase the loss.
      </Typography>
    </Stack>
  );
}
