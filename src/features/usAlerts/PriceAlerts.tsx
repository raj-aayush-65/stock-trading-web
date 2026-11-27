import { useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ApiError } from '@/lib/apiClient';
import { Button, Card, Skeleton } from '@/ui';
import { alertsApi, type AlertDirection } from './contracts';

const queryKey = ['us-alerts'];
const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 8,
});
const eastern = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/New_York',
});

export function PriceAlerts() {
  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState<AlertDirection>('above');
  const [background, setBackground] = useState(false);
  const [view, setView] = useState<'active' | 'triggered'>('active');
  const [offset, setOffset] = useState(0);
  const [version, setVersion] = useState(0);
  const client = useQueryClient();
  const request = useRef<{ id: string; key: string } | null>(null);
  const refresh = () => void client.invalidateQueries({ queryKey });
  const rules = useQuery({
    queryKey: [...queryKey, view, offset],
    queryFn: ({ signal }) => alertsApi.list(view, offset, signal),
    enabled: open,
    refetchInterval: open ? 60_000 : false,
    retry: false,
  });
  const create = useMutation({
    mutationFn: alertsApi.create,
    onSuccess: () => {
      request.current = null;
      setBackground(false);
      setDirection('above');
      setVersion((value) => value + 1);
      refresh();
    },
  });
  const setSchedule = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      alertsApi.setBackground(id, enabled),
    onSuccess: refresh,
  });
  const cancel = useMutation({ mutationFn: alertsApi.cancel, onSuccess: refresh });
  const check = useMutation({ mutationFn: alertsApi.check, onSuccess: refresh });
  const { mutate: checkNow, isPending: checking } = check;

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const symbol = String(form.get('symbol')).trim().toUpperCase();
    const threshold = direction === 'time' ? null : String(form.get('threshold')).trim();
    const dueAt = direction === 'time' ? new Date(String(form.get('dueAt'))).toISOString() : null;
    const key = JSON.stringify([symbol, threshold, dueAt, direction, background]);
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() };
    create.mutate({
      requestId: request.current.id,
      symbol,
      threshold,
      dueAt,
      direction,
      background,
    });
  }

  const mutationError = create.error || setSchedule.error || cancel.error || check.error;
  return (
    <Card>
      <Stack spacing={2}>
        <Typography component="h2" variant="h6">
          US price and time alerts
        </Typography>
        <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide alerts' : 'Open alerts'}
        </Button>
        {open && (
          <>
            <Typography variant="body2">
              Alerts check the Alpaca IEX midpoint during US regular hours. Checks between price
              moves can miss a brief touch.
            </Typography>
            <Stack key={version} component="form" onSubmit={save} spacing={1.5}>
              <TextField required name="symbol" label="Alert symbol" />
              <TextField
                select
                label="Alert condition"
                value={direction}
                onChange={(event) => {
                  setDirection(
                    event.target.value === 'time'
                      ? 'time'
                      : event.target.value === 'below'
                        ? 'below'
                        : 'above',
                  );
                }}
              >
                <MenuItem value="above">At or above a price</MenuItem>
                <MenuItem value="below">At or below a price</MenuItem>
                <MenuItem value="time">At a planned time</MenuItem>
              </TextField>
              {direction === 'time' ? (
                <TextField
                  required
                  type="datetime-local"
                  name="dueAt"
                  label="Planned time (device time zone)"
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              ) : (
                <TextField
                  required
                  name="threshold"
                  label="Alert price (USD)"
                  slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                />
              )}
              <FormControlLabel
                control={
                  <Switch checked={background} onChange={(_, checked) => setBackground(checked)} />
                }
                label="Monitor every five minutes on the server while it is online"
              />
              <Button type="submit" loading={create.isPending}>
                Save alert
              </Button>
            </Stack>

            <Button variant="secondary" loading={checking} onClick={() => checkNow()}>
              Check alerts now
            </Button>
            {mutationError && (
              <Alert severity="error">
                {mutationError instanceof ApiError
                  ? mutationError.message
                  : 'The alert request failed.'}
              </Alert>
            )}
            {check.data && (
              <Alert severity={check.data.marketOpen ? 'info' : 'warning'}>
                {check.data.marketOpen
                  ? `${check.data.checked} checked, ${check.data.triggered} triggered, ${check.data.unavailable} without a fresh quote.`
                  : `The US regular session is closed. ${check.data.triggered} time alerts triggered.`}
              </Alert>
            )}
            <TextField
              select
              label="Show alerts"
              value={view}
              onChange={(event) => {
                setView(event.target.value === 'triggered' ? 'triggered' : 'active');
                setOffset(0);
              }}
            >
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="triggered">Triggered</MenuItem>
            </TextField>
            {rules.isPending ? (
              <Skeleton height={60} aria-label="Loading alerts" />
            ) : rules.isError ? (
              <Alert
                severity="error"
                action={<Button onClick={() => void rules.refetch()}>Retry</Button>}
              >
                Could not load alerts.
              </Alert>
            ) : (
              <>
                {!rules.data.length && (
                  <Typography variant="body2">No {view} alerts on this page.</Typography>
                )}
                {rules.data.map((rule) => (
                  <Stack key={rule.id} spacing={0.5}>
                    <Typography variant="body2">
                      {rule.symbol} ·{' '}
                      {rule.dueAt
                        ? `Planned time ${eastern.format(new Date(rule.dueAt))} ET`
                        : `At or ${rule.direction} ${dollars.format(Number(rule.threshold))}`}
                    </Typography>
                    {rule.observedAt && (
                      <Typography variant="body2">
                        Triggered{' '}
                        {rule.observedPrice &&
                          `at ${dollars.format(Number(rule.observedPrice))} · `}{' '}
                        {eastern.format(new Date(rule.observedAt))} ET
                      </Typography>
                    )}
                    {rule.status === 'active' && (
                      <FormControlLabel
                        control={
                          <Switch
                            checked={rule.background}
                            disabled={setSchedule.isPending}
                            onChange={(_, enabled) => setSchedule.mutate({ id: rule.id, enabled })}
                          />
                        }
                        label={`Server monitoring for ${rule.symbol}`}
                      />
                    )}
                    {rule.status === 'active' && (
                      <Button
                        variant="secondary"
                        loading={cancel.isPending && cancel.variables === rule.id}
                        onClick={() => cancel.mutate(rule.id)}
                      >
                        Cancel {rule.symbol} alert
                      </Button>
                    )}
                  </Stack>
                ))}
                {offset > 0 && (
                  <Button variant="secondary" onClick={() => setOffset(offset - 20)}>
                    Newer alerts
                  </Button>
                )}
                {rules.data.length === 20 && offset < 10000 && (
                  <Button variant="secondary" onClick={() => setOffset(offset + 20)}>
                    Older alerts
                  </Button>
                )}
              </>
            )}
          </>
        )}
      </Stack>
    </Card>
  );
}
