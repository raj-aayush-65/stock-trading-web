import { useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ApiError } from '@/lib/apiClient';
import { Button, Card, Skeleton } from '@/ui';
import { journalApi, type JournalDraft } from './contracts';

const queryKey = ['us-journal'];
const fields = [
  { name: 'symbol', label: 'Symbol', inputMode: 'text' },
  { name: 'shares', label: 'Shares', inputMode: 'decimal' },
  { name: 'entryPrice', label: 'Entry price per share (USD)', inputMode: 'decimal' },
  { name: 'exitPrice', label: 'Exit price per share (USD)', inputMode: 'decimal' },
  { name: 'fees', label: 'Total fees (USD)', inputMode: 'decimal' },
  { name: 'entryDate', label: 'Entry date (New York)', date: true },
  { name: 'exitDate', label: 'Exit date (New York)', date: true },
  { name: 'planStop', label: 'Planned stop (USD)', inputMode: 'decimal', optional: true },
  { name: 'planTarget', label: 'Planned target (USD)', inputMode: 'decimal', optional: true },
] as const;

type JournalSource = {
  scanId: string;
  rank: number;
  symbol: string;
  entry: string;
  stop: string;
  targets: string[];
};

export function TradeJournal({ source }: { source?: JournalSource } = {}) {
  const [open, setOpen] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const queryClient = useQueryClient();
  const submission = useRef<{ payload: string; requestId: string } | null>(null);
  const history = useQuery({
    queryKey,
    queryFn: ({ signal }) => journalApi.recent(signal),
    enabled: open && !source,
    retry: false,
  });
  const save = useMutation({
    mutationFn: journalApi.record,
    onSuccess: () => {
      submission.current = null;
      setFormVersion((version) => version + 1);
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const get = (name: keyof JournalDraft) => String(form.get(name) ?? '').trim();
    const draft: JournalDraft = {
      symbol: source?.symbol ?? get('symbol').toUpperCase(),
      shares: get('shares'),
      entryPrice: get('entryPrice'),
      exitPrice: get('exitPrice'),
      fees: get('fees'),
      entryDate: get('entryDate'),
      exitDate: get('exitDate'),
      planStop: get('planStop') || null,
      planTarget: get('planTarget') || null,
      planScanId: source?.scanId,
      planRank: source?.rank,
    };
    const payload = JSON.stringify(draft);
    if (submission.current?.payload !== payload) {
      submission.current = { payload, requestId: crypto.randomUUID() };
    }
    save.mutate({ ...draft, requestId: submission.current.requestId });
  }

  return (
    <Card>
      <Stack spacing={2}>
        {!source && (
          <Typography component="h2" variant="h6">
            US trade journal
          </Typography>
        )}
        <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
          {source
            ? open
              ? 'Hide actual trade form'
              : 'Record actual trade from this setup'
            : open
              ? 'Hide trade journal'
              : 'Open trade journal'}
        </Button>
        {open && (
          <>
            <Typography variant="body2">
              Record an exited quantity using your actual fills. For a partial sale, use the shares
              sold and the fees allocated to those shares.
            </Typography>
            <Stack key={formVersion} component="form" onSubmit={record} spacing={1.5}>
              {source && (
                <>
                  <Typography variant="body2">
                    {source.symbol} · Original entry trigger ${source.entry} · Planned stop $
                    {source.stop}
                  </Typography>
                  <TextField
                    select
                    name="planTarget"
                    label="Target from the scanner plan"
                    defaultValue={source.targets[0]}
                  >
                    {source.targets.map((target) => (
                      <MenuItem key={target} value={target}>
                        ${target}
                      </MenuItem>
                    ))}
                  </TextField>
                </>
              )}
              {fields
                .filter((field) => !source || (field.name !== 'symbol' && !('optional' in field)))
                .map((field) => (
                  <TextField
                    key={field.name}
                    name={field.name}
                    label={field.label}
                    type={'date' in field ? 'date' : 'text'}
                    required={!('optional' in field)}
                    slotProps={{
                      inputLabel: 'date' in field ? { shrink: true } : undefined,
                      htmlInput: 'inputMode' in field ? { inputMode: field.inputMode } : undefined,
                    }}
                  />
                ))}
              <Button type="submit" loading={save.isPending}>
                Save closed trade
              </Button>
            </Stack>
            {save.isError && (
              <Alert severity="error">
                {save.error instanceof ApiError ? save.error.message : 'Could not save the trade.'}
              </Alert>
            )}
            {save.isSuccess && <Alert severity="success">Trade saved.</Alert>}
            {!source && (
              <>
                <Typography component="h3" variant="subtitle1">
                  Recent trades
                </Typography>
                {history.isPending ? (
                  <Skeleton height={60} aria-label="Loading trades" />
                ) : history.isError ? (
                  <Alert
                    severity="error"
                    action={<Button onClick={() => void history.refetch()}>Retry</Button>}
                  >
                    Could not load the trade journal.
                  </Alert>
                ) : history.data.length ? (
                  history.data.map((trade) => (
                    <Stack key={trade.id} spacing={0.5}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {trade.symbol} · {trade.exitDate} · Net P&amp;L {trade.netPnl} USD
                      </Typography>
                      <Typography variant="body2">
                        {trade.shares} shares · Entry ${trade.entryPrice} · Exit ${trade.exitPrice}{' '}
                        · Fees ${trade.fees}
                      </Typography>
                      {(trade.planStop || trade.planTarget) && (
                        <Typography variant="caption">
                          {trade.planEntry && `Original entry trigger $${trade.planEntry} · `}
                          {trade.planStop && `Planned stop $${trade.planStop}`}
                          {trade.planStop && trade.planTarget && ' · '}
                          {trade.planTarget && `Planned target $${trade.planTarget}`}
                        </Typography>
                      )}
                    </Stack>
                  ))
                ) : (
                  <Typography variant="body2">No trades recorded yet.</Typography>
                )}
              </>
            )}
          </>
        )}
      </Stack>
    </Card>
  );
}
