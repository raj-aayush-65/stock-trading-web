import { useQuery } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button, Skeleton } from '@/ui';
import { scannerApi } from './api';

const eastern = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/New_York',
});
const label = {
  tradable: 'Marked tradable',
  restricted: 'Restricted',
  not_found: 'No exact catalogue match',
  ambiguous: 'Catalogue match could not be verified',
  unverified: 'Eligibility unavailable',
};

export function BrokerEligibilityPanel({ scanId }: { scanId: string }) {
  const query = useQuery({
    queryKey: ['scanner', 'broker-eligibility', scanId],
    queryFn: ({ signal }) => scannerApi.brokerEligibility(scanId, signal),
    enabled: false,
    retry: false,
  });

  return (
    <Stack spacing={1}>
      <Button variant="secondary" loading={query.isFetching} onClick={() => void query.refetch()}>
        Check INDmoney eligibility
      </Button>
      {query.isFetching ? (
        <Skeleton height={80} aria-label="Checking INDmoney eligibility" />
      ) : query.isError ? (
        <Alert severity="error">Could not check INDmoney eligibility. Try again.</Alert>
      ) : query.data?.status === 'credentials_required' ? (
        <Alert severity="info">
          Save your INDstocks access token in Profile to check the INDmoney US catalogue.
        </Alert>
      ) : query.data?.status === 'access_unavailable' ? (
        <Alert severity="warning">
          INDmoney could not authorize US catalogue access. Check the saved token and your US
          account access.
        </Alert>
      ) : query.data?.status === 'unavailable' ? (
        <Alert severity="warning">The INDmoney catalogue is unavailable right now.</Alert>
      ) : (
        query.data?.status === 'ready' && (
          <>
            {query.data.retrievedAt && (
              <Typography variant="caption" color="text.secondary">
                INDmoney catalogue retrieved {eastern.format(new Date(query.data.retrievedAt))} ET
              </Typography>
            )}
            {query.data.rows.map((row) => (
              <Stack key={row.scanRank} spacing={0.25}>
                <Typography variant="body2">
                  {row.symbol} · {label[row.status]}
                </Typography>
                {row.instrument && row.status === 'tradable' && (
                  <Typography variant="caption" color="text.secondary">
                    Fractional shares {row.instrument.fractional ? 'available' : 'unavailable'} ·
                    Extended hours {row.instrument.extendedHours ? 'eligible' : 'unavailable'}
                    {row.instrument.extendedHours &&
                      ` · Extended-hours fractional shares ${row.instrument.extendedFractional ? 'available' : 'unavailable'}`}
                  </Typography>
                )}
              </Stack>
            ))}
          </>
        )
      )}
    </Stack>
  );
}
