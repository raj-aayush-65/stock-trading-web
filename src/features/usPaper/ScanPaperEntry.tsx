import { useRef, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ApiError } from '@/lib/apiClient';
import { Button } from '@/ui';
import { paperApi } from './contracts';

export function ScanPaperEntry({
  scanId,
  rank,
  maximumPrice,
}: {
  scanId: string;
  rank: number;
  maximumPrice: string;
}) {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const request = useRef<{ key: string; id: string } | null>(null);
  const submit = useMutation({
    mutationFn: (draft: {
      requestId: string;
      shares: number;
      fees: string;
      maximumPrice: string;
    }) => paperApi.openFromScan(scanId, rank, draft),
    onSuccess: () => {
      request.current = null;
      setOpen(false);
      void client.invalidateQueries({ queryKey: ['us-paper'] });
    },
  });

  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const shares = Number(form.get('shares'));
    const fees = String(form.get('fees') ?? '').trim();
    const key = JSON.stringify([shares, fees, maximumPrice]);
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() };
    submit.mutate({ shares, fees, maximumPrice, requestId: request.current.id });
  }

  return (
    <Stack spacing={1}>
      <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide paper entry' : 'Simulate this entry'}
      </Button>
      {open && (
        <Stack component="form" spacing={1} onSubmit={record}>
          <Typography variant="body2">
            The simulator refreshes the ask and opens a paper position only within the entry range,
            up to ${maximumPrice} per share, using the nearer planned target.
          </Typography>
          <TextField
            required
            name="shares"
            label="Simulated whole shares"
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          />
          <TextField
            required
            name="fees"
            label="Simulated entry fees (USD)"
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          />
          <Button type="submit" loading={submit.isPending}>
            Confirm simulated buy
          </Button>
        </Stack>
      )}
      {submit.isError && (
        <Alert severity="warning">
          {submit.error instanceof ApiError
            ? submit.error.message
            : 'Could not simulate the entry.'}
        </Alert>
      )}
      {submit.isSuccess && (
        <Alert severity="success">
          Opened {submit.data.shares} simulated shares of {submit.data.symbol} at $
          {submit.data.entryPrice} per share.
        </Alert>
      )}
    </Stack>
  );
}
