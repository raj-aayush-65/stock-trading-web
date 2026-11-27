import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button, Card, Skeleton } from '@/ui';
import { scannerApi } from './api';

const scanTime = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/New_York',
});

export function ScanHistory({
  selected,
  onSelect,
}: {
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const history = useQuery({
    queryKey: ['scanner', 'history'],
    queryFn: () => scannerApi.history(),
    enabled: open,
    staleTime: 0,
    retry: false,
  });

  return (
    <Card>
      <Stack spacing={1}>
        <Typography component="h2" variant="h6">
          Scan history
        </Typography>
        <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide saved scans' : 'Show saved scans'}
        </Button>
        {selected && (
          <Button variant="secondary" onClick={() => onSelect(null)}>
            Return to latest scan
          </Button>
        )}
        {open &&
          (history.isPending ? (
            <Skeleton height={60} aria-label="Loading saved scans" />
          ) : history.isError ? (
            <Alert
              severity="error"
              action={<Button onClick={() => void history.refetch()}>Retry</Button>}
            >
              Could not load saved scans.
            </Alert>
          ) : history.data.length === 0 ? (
            <Typography variant="body2">No saved scans yet.</Typography>
          ) : (
            history.data.map((scan) => (
              <Button
                key={scan.id}
                variant="secondary"
                aria-pressed={selected === scan.id}
                onClick={() => onSelect(scan.id)}
              >
                {scanTime.format(new Date(scan.startedAt))} ET ·{' '}
                {scan.status === 'failed' ? 'Failed' : `${scan.matches} matches`}
              </Button>
            ))
          ))}
      </Stack>
    </Card>
  );
}
