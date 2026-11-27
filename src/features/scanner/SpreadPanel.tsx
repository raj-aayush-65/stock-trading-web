import { useQuery } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button, Skeleton } from '@/ui';
import { scannerApi } from './api';

const value = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
});
const eastern = new Intl.DateTimeFormat('en-US', {
  timeStyle: 'medium',
  timeZone: 'America/New_York',
});

export function SpreadPanel({ scanId }: { scanId: string }) {
  const query = useQuery({
    queryKey: ['scanner', 'spreads', scanId],
    queryFn: ({ signal }) => scannerApi.spreads(scanId, signal),
    enabled: false,
    retry: false,
  });
  return (
    <Stack spacing={1.5}>
      <Button variant="secondary" loading={query.isFetching} onClick={() => void query.refetch()}>
        Compare quoted spreads
      </Button>
      {query.isFetching ? (
        <Skeleton height={100} aria-label="Checking quoted spreads" />
      ) : query.isError ? (
        <Alert severity="error">Could not compare spreads. Try again.</Alert>
      ) : (
        query.data && (
          <>
            <Typography variant="body2">
              Smallest fresh IEX spread first. Daily traded value is saved scan evidence. Confirm
              symbol eligibility and executable prices in INDmoney.
            </Typography>
            {!query.data.marketOpen && (
              <Alert severity="info">The US regular session is closed.</Alert>
            )}
            {query.data.rows.map((row) => (
              <Typography variant="body2" key={row.scanRank}>
                {row.symbol} ·{' '}
                {row.spreadBps === null
                  ? 'Fresh spread unavailable'
                  : `${row.spreadBps} bps spread`}
                {row.observedAt && ` at ${eastern.format(new Date(row.observedAt))} ET`}
                {row.averageTradedValue &&
                  ` · Average daily traded value ${value.format(Number(row.averageTradedValue))}`}
              </Typography>
            ))}
          </>
        )
      )}
    </Stack>
  );
}
