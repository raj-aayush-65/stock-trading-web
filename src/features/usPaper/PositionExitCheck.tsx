import { useQuery } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ProvenanceBadge } from '@/features/market/ProvenanceBadge';
import { Button } from '@/ui';
import { paperApi } from './contracts';

const eastern = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/New_York',
});

export function PositionExitCheck({ id }: { id: string }) {
  const check = useQuery({
    queryKey: ['us-paper', 'exit-check', id],
    queryFn: ({ signal }) => paperApi.exitCheck(id, signal),
    enabled: false,
    retry: false,
    gcTime: 0,
  });
  const data = check.data;
  return (
    <Stack spacing={1}>
      <Button
        type="button"
        variant="secondary"
        loading={check.isFetching}
        onClick={() => void check.refetch()}
      >
        Check stop, target and time exit
      </Button>
      {check.isError ? (
        <Alert severity="error">Could not check this position. Try again.</Alert>
      ) : (
        data &&
        !check.isFetching && (
          <>
            <Alert severity={data.status === 'hold' ? 'info' : 'warning'}>{data.reason}</Alert>
            {data.bid && data.observedAt && (
              <Typography variant="body2">
                Bid ${data.bid} at {eastern.format(new Date(data.observedAt))} ET
              </Typography>
            )}
            {data.timeExitAt && (
              <Typography variant="body2">
                Planned time exit {eastern.format(new Date(data.timeExitAt))} ET
              </Typography>
            )}
            {data.provenance && <ProvenanceBadge provenance={data.provenance} />}
          </>
        )
      )}
    </Stack>
  );
}
