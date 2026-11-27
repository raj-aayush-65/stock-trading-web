import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Button } from '@/ui';
import { paperApi } from './contracts';

export function AutoExitControl({ id, enabled }: { id: string; enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const update = useMutation({
    mutationFn: (fees: string | null) => paperApi.setAutoExit(id, fees),
    onSuccess: () => {
      setOpen(false);
      return client.invalidateQueries({ queryKey: ['us-paper'] });
    },
  });
  return (
    <Stack spacing={1}>
      {enabled ? (
        <Button variant="secondary" loading={update.isPending} onClick={() => update.mutate(null)}>
          Disable automatic paper exit
        </Button>
      ) : (
        <>
          <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Hide automatic exit settings' : 'Set up automatic paper exit'}
          </Button>
          {open && (
            <Stack
              component="form"
              spacing={1}
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                update.mutate(String(data.get('fees') ?? '').trim());
              }}
            >
              <Typography variant="body2">
                While the server is online, the simulator samples the regular-session bid about
                every five minutes. A stop, target or time exit uses the first qualifying bid it
                sees.
              </Typography>
              <TextField
                required
                name="fees"
                label="Automatic exit fees (USD)"
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
              <Button type="submit" loading={update.isPending}>
                Enable automatic paper exit
              </Button>
            </Stack>
          )}
        </>
      )}
      {update.isError && (
        <Alert severity="warning">Could not save the automatic exit setting.</Alert>
      )}
    </Stack>
  );
}
