import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Button, Card, Skeleton } from '@/ui';
import { scannerApi } from './api';
import { replayNetPerShare } from './replayCosts';

const eastDate = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'America/New_York',
});
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const labels = {
  closed: 'Closed',
  pending: 'Still pending',
  unavailable: 'Data unavailable',
  ambiguous: 'Exit order unknown',
  skipped: 'Skipped',
};

export function ReplayStudyPanel() {
  const [fees, setFees] = useState('');
  const [slippage, setSlippage] = useState('');
  const study = useQuery({
    queryKey: ['scanner', 'replay-study'],
    queryFn: ({ signal }) => scannerApi.replayStudy(signal),
    enabled: false,
    retry: false,
  });
  const matches = study.data?.matches ?? [];
  const count = (status: keyof typeof labels) =>
    matches.filter((match) => match.status === status).length;
  const closed = matches.flatMap(({ status, replay }) =>
    status === 'closed' && replay ? [replay] : [],
  );
  const gross = closed.reduce((sum, replay) => sum + Number(replay.grossPerShare), 0);
  const net = closed.map((replay) => replayNetPerShare(replay, fees, slippage));

  return (
    <Card>
      <Stack spacing={1.5}>
        <Typography component="h2" variant="h6">
          Saved scan replay study
        </Typography>
        <Typography variant="body2">
          Compare up to 12 distinct matches from five saved scans. Each simulation uses one share
          and the nearer target. The study does not allocate shared portfolio cash.
        </Typography>
        <Button variant="secondary" loading={study.isFetching} onClick={() => void study.refetch()}>
          Run saved scan replay study
        </Button>
        {study.isFetching ? (
          <Skeleton height={100} aria-label="Running replay study" />
        ) : study.isError ? (
          <Alert severity="error">Could not run the replay study. Try again.</Alert>
        ) : (
          study.data && (
            <>
              {matches.length === 0 ? (
                <Typography variant="body2">
                  No saved scan matches were available to replay.
                </Typography>
              ) : (
                <>
                  <Typography variant="body2">
                    {study.data.scannedSnapshots} saved scans · {closed.length} closed ·{' '}
                    {count('pending')} pending · {count('skipped')} skipped · {count('ambiguous')}{' '}
                    ambiguous · {count('unavailable')} unavailable
                  </Typography>
                  {!!closed.length && (
                    <>
                      <Typography variant="body2">
                        Gross result {currency.format(gross)} across {closed.length} closed
                        simulations
                      </Typography>
                      <TextField
                        label="Study round-trip fees per share (USD)"
                        value={fees}
                        onChange={(event) => setFees(event.target.value)}
                        placeholder="e.g. 0.02"
                        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                      />
                      <TextField
                        label="Study slippage per fill (basis points)"
                        value={slippage}
                        onChange={(event) => setSlippage(event.target.value)}
                        placeholder="e.g. 10"
                        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                      />
                      {net.every((value) => value !== null) && (
                        <Typography variant="body2">
                          Net result{' '}
                          {currency.format(net.reduce((sum, value) => sum + Number(value), 0))}
                        </Typography>
                      )}
                    </>
                  )}
                  {matches.map((match, index) => (
                    <Stack key={`${match.scanId}-${match.symbol}-${index}`} spacing={0.5}>
                      <Typography variant="body2">
                        {match.symbol} · {eastDate.format(new Date(match.scanAt))} ET ·{' '}
                        {labels[match.status]}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {match.reason}
                      </Typography>
                    </Stack>
                  ))}
                </>
              )}
            </>
          )
        )}
      </Stack>
    </Card>
  );
}
