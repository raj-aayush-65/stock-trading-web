import { useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ApiError } from '@/lib/apiClient';
import { Button, Card, Skeleton } from '@/ui';
import { AutoExitControl } from './AutoExitControl';
import { PositionExitCheck } from './PositionExitCheck';
import { paperApi, type PaperPosition } from './contracts';

const queryKey = ['us-paper'];
const fields = [
  ['symbol', 'Symbol'],
  ['shares', 'Whole shares'],
  ['entryPrice', 'Simulated entry price (USD)'],
  ['stopPrice', 'Planned stop price (USD)'],
  ['targetPrice', 'Planned target price (USD)'],
  ['fees', 'Simulated entry fees (USD)'],
] as const;
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 8,
});

export function PaperPortfolio() {
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [version, setVersion] = useState(0);
  const client = useQueryClient();
  const request = useRef<{ id: string; key: string } | null>(null);
  const portfolio = useQuery({
    queryKey: [...queryKey, offset],
    queryFn: ({ signal }) => paperApi.read(signal, offset),
    enabled: open,
    refetchInterval: open ? 60_000 : false,
    retry: false,
  });
  const buy = useMutation({
    mutationFn: paperApi.open,
    onSuccess: () => {
      request.current = null;
      setOffset(0);
      setVersion((previous) => previous + 1);
      void client.invalidateQueries({ queryKey });
    },
  });

  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const get = (name: string) => String(form.get(name) ?? '').trim();
    const draft = {
      symbol: get('symbol').toUpperCase(),
      shares: Number(get('shares')),
      entryPrice: get('entryPrice'),
      stopPrice: get('stopPrice'),
      targetPrice: get('targetPrice'),
      fees: get('fees'),
    };
    const key = JSON.stringify(draft);
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() };
    buy.mutate({ ...draft, requestId: request.current.id });
  }

  return (
    <Card>
      <Stack spacing={2}>
        <Typography component="h2" variant="h6">
          US paper portfolio
        </Typography>
        <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide paper portfolio' : 'Open paper portfolio'}
        </Button>
        {open &&
          (portfolio.isPending ? (
            <Skeleton height={80} aria-label="Loading paper portfolio" />
          ) : portfolio.isError ? (
            <Alert
              severity="error"
              action={<Button onClick={() => void portfolio.refetch()}>Retry</Button>}
            >
              Could not load the paper portfolio.
            </Alert>
          ) : (
            <>
              <Typography variant="body2">
                Enter your own simulated fills or use an eligible scanner quote. The portfolio uses
                your current Profile capital budget as starting cash.
              </Typography>
              {portfolio.data.availableCash === null ? (
                <Alert severity="info">
                  Save US capital and loss limits in Profile to open a paper position.
                </Alert>
              ) : (
                <>
                  <Typography variant="body2">
                    Paper cash {usd.format(Number(portfolio.data.availableCash))} · Planned open
                    risk {usd.format(Number(portfolio.data.openRisk))} · Realized P&amp;L{' '}
                    {usd.format(Number(portfolio.data.realizedPnl))}
                  </Typography>
                  <Stack key={version} component="form" onSubmit={record} spacing={1.5}>
                    {fields.map(([name, label]) => (
                      <TextField
                        key={name}
                        label={label}
                        name={name}
                        required
                        slotProps={{
                          htmlInput: { inputMode: name === 'symbol' ? 'text' : 'decimal' },
                        }}
                      />
                    ))}
                    <Button type="submit" loading={buy.isPending}>
                      Open simulated position
                    </Button>
                  </Stack>
                </>
              )}
              {buy.isError && <MutationError error={buy.error} />}
              <Typography component="h3" variant="subtitle1">
                Recent positions
              </Typography>
              {portfolio.data.positions.length ? (
                portfolio.data.positions.map((position) => (
                  <Position key={position.id} position={position} />
                ))
              ) : (
                <Typography variant="body2">
                  {offset ? 'No more positions.' : 'No paper positions yet.'}
                </Typography>
              )}
              <Stack direction="row" spacing={1}>
                {offset > 0 && (
                  <Button variant="secondary" onClick={() => setOffset(offset - 20)}>
                    Newer positions
                  </Button>
                )}
                {portfolio.data.positions.length === 20 && offset < 10000 && (
                  <Button variant="secondary" onClick={() => setOffset(offset + 20)}>
                    Older positions
                  </Button>
                )}
              </Stack>
            </>
          ))}
      </Stack>
    </Card>
  );
}

function Position({ position }: { position: PaperPosition }) {
  const client = useQueryClient();
  const close = useMutation({
    mutationFn: (body: { exitPrice: string; fees: string }) => paperApi.close(position.id, body),
    onSuccess: () => void client.invalidateQueries({ queryKey }),
  });
  return (
    <Stack spacing={1}>
      <Typography variant="body2">
        {position.symbol} · {position.shares} shares · Entry{' '}
        {usd.format(Number(position.entryPrice))}
        {' · '}Stop {usd.format(Number(position.stopPrice))} · Target{' '}
        {usd.format(Number(position.targetPrice))}
      </Typography>
      {position.entryQuoteAt && (
        <Typography variant="caption" color="text.secondary">
          Entry based on an Alpaca IEX ask observed at{' '}
          {new Date(position.entryQuoteAt).toLocaleString()}.
        </Typography>
      )}
      {position.exitTrigger && position.exitQuoteAt && (
        <Typography variant="body2">
          Automatic {position.exitTrigger} exit at the sampled bid on{' '}
          {new Date(position.exitQuoteAt).toLocaleString()}.
        </Typography>
      )}
      {position.closedAt ? (
        <Typography variant="body2">
          Closed at {usd.format(Number(position.exitPrice))} · Net P&amp;L{' '}
          {usd.format(Number(position.netPnl))}
        </Typography>
      ) : (
        <Stack
          component="form"
          aria-label={`Close ${position.symbol} paper position`}
          spacing={1}
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            close.mutate({
              exitPrice: String(form.get('exitPrice')),
              fees: String(form.get('fees')),
            });
          }}
        >
          <TextField
            required
            name="exitPrice"
            label="Simulated exit price (USD)"
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          />
          <TextField
            required
            name="fees"
            label="Simulated exit fees (USD)"
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          />
          <Button type="submit" variant="secondary" loading={close.isPending}>
            Close simulated position
          </Button>
          {close.isError && <MutationError error={close.error} />}
          <PositionExitCheck id={position.id} />
        </Stack>
      )}
      {!position.closedAt && (
        <AutoExitControl id={position.id} enabled={position.autoExit === true} />
      )}
    </Stack>
  );
}

function MutationError({ error }: { error: Error }) {
  return (
    <Alert severity="error">
      {error instanceof ApiError ? error.message : 'Could not save the simulated fill.'}
    </Alert>
  );
}
