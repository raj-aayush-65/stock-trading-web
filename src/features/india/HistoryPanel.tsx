import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import TableHead from '@mui/material/TableHead';
import TableContainer from '@mui/material/TableContainer';
import { Button, Collapsible, SkeletonText } from '@/ui';
import { indiaApi } from './api';
import { saveHistory, type HistoryRequest } from './history';
import { formatIndiaTimestamp } from './format';
import { HistoryResearch } from './HistoryResearch';
import type { ChainView, QuotesView } from './prices';

export function HistoryPanel({
  chain,
  future,
}: {
  chain?: ChainView;
  future?: QuotesView['items'][number];
}) {
  const [mode, setMode] = useState('current');
  const [expiry, setExpiry] = useState('');
  const [lookup, setLookup] = useState('');
  const [page, setPage] = useState(1);
  const [id, setId] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [interval, setInterval] = useState<HistoryRequest['interval']>('5minute');
  const [controller, setController] = useState<AbortController | null>(null);
  useEffect(() => () => controller?.abort(), [controller]);
  const old = useQuery({
    queryKey: ['india', 'old-contracts', lookup, page],
    queryFn: () => indiaApi.historyContracts(lookup, page),
    enabled: mode === 'expired' && !!lookup,
    retry: false,
  });
  const current = [
    ...new Map(
      [
        ...(chain?.rows ?? [])
          .flatMap((row) => [row.call, row.put])
          .filter((leg) => !!leg?.contractId)
          .map((leg) => ({
            contractId: leg!.contractId!,
            tradingSymbol: leg!.tradingSymbol,
          })),
        ...(future?.kind === 'future' ? [future] : []),
      ].map((item) => [item.contractId, item]),
    ).values(),
  ];
  const options = mode === 'current' ? current : (old.data?.items ?? []);
  const selected = options.some((item) => item.contractId === id) ? id : '';
  const load = useMutation({
    mutationFn: ({ request, signal }: { request: HistoryRequest; signal: AbortSignal }) =>
      indiaApi.history(request, signal),
  });
  return (
    <Collapsible id="india-history" title="Look at past prices">
      <Stack spacing={2}>
        <Typography component="h4" variant="subtitle1">
          1. Choose what to study
        </Typography>
        <Typography variant="body2">
          Choose a future to study historical patterns. Options can be viewed here, but the pattern
          analysis does not work on option prices. If a future is missing, check the price feed or
          search expired contracts.
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Pick up to 14 days. Prices are fetched only when requested and are not saved to the
          server's database.
        </Typography>
        <TextField
          select
          label="Contract list"
          value={mode}
          onChange={(event) => {
            setMode(event.target.value);
            setId('');
          }}
        >
          <MenuItem value="current">Options and future shown above</MenuItem>
          <MenuItem value="expired">Contracts that have expired</MenuItem>
        </TextField>
        {mode === 'expired' && (
          <Stack spacing={1}>
            <TextField
              type="date"
              label="Past expiry date"
              slotProps={{ inputLabel: { shrink: true } }}
              value={expiry}
              onChange={(event) => setExpiry(event.target.value)}
            />
            <Button
              disabled={!expiry || old.isFetching}
              onClick={() => {
                setLookup(expiry);
                setPage(1);
                setId('');
              }}
            >
              Find old contracts
            </Button>
            {old.isFetching && <SkeletonText lines={2} />}
            {old.isError && <Alert severity="warning">{old.error.message}</Alert>}
            {old.data && (
              <Stack direction="row" spacing={1}>
                <Button
                  disabled={page <= 1 || old.isFetching}
                  onClick={() => {
                    setPage(page - 1);
                    setId('');
                  }}
                >
                  Previous contracts
                </Button>
                <Typography>
                  Page {page}. {old.data.total} contracts found.
                </Typography>
                <Button
                  disabled={page * 100 >= old.data.total || old.isFetching}
                  onClick={() => {
                    setPage(page + 1);
                    setId('');
                  }}
                >
                  Next contracts
                </Button>
              </Stack>
            )}
          </Stack>
        )}
        <TextField
          select
          label="Contract to study"
          value={selected}
          onChange={(event) => setId(event.target.value)}
        >
          {options.map((item) => (
            <MenuItem key={item.contractId} value={item.contractId}>
              {item.tradingSymbol}
            </MenuItem>
          ))}
        </TextField>
        {!options.length && (
          <Typography>
            No contracts to choose yet. Load the current list or search a past expiry.
          </Typography>
        )}
        <Typography component="h4" variant="subtitle1">
          2. Choose when to study
        </Typography>
        <Typography variant="body2" color="text.secondary">
          The stop date is not included. To study one day, choose the next day as the stop date.
          Five-minute prices are selected by default.
        </Typography>
        <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <TextField
            type="date"
            label="Start on this day (IST)"
            slotProps={{ inputLabel: { shrink: true } }}
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
          <TextField
            type="date"
            label="Stop before this day (IST)"
            slotProps={{ inputLabel: { shrink: true } }}
            value={end}
            onChange={(event) => setEnd(event.target.value)}
          />
          <TextField
            select
            label="Price summary size"
            value={interval}
            onChange={(event) => setInterval(event.target.value as HistoryRequest['interval'])}
          >
            {(['1minute', '5minute', '15minute', '60minute', '1day'] as const).map((value) => (
              <MenuItem key={value} value={value}>
                {value.replace('minute', ' minute').replace('day', ' day')}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
        <Stack direction="row" spacing={1}>
          <Button
            disabled={!selected || !start || !end || load.isPending}
            onClick={() => {
              const next = new AbortController();
              setController(next);
              load.mutate({
                request: {
                  contractId: selected,
                  interval,
                  start: `${start}T00:00:00+05:30`,
                  end: `${end}T00:00:00+05:30`,
                },
                signal: next.signal,
              });
            }}
          >
            Load past prices
          </Button>
          {load.isPending && (
            <Button onClick={() => controller?.abort()}>Cancel history request</Button>
          )}
        </Stack>
        {load.isPending && <SkeletonText lines={3} />}
        {load.isError && <Alert severity="warning">{load.error.message}</Alert>}
        {load.isSuccess && (
          <Stack spacing={1}>
            <Typography>
              {load.data.contract.tradingSymbol}: {load.data.candles.length} price summaries
              received.{' '}
              {load.data.status === 'partial'
                ? 'Some requested data is missing or could not be read.'
                : 'Full coverage has not been confirmed.'}
            </Typography>
            <Typography variant="body2">
              Requested {formatIndiaTimestamp(load.data.requestedStart)} to{' '}
              {formatIndiaTimestamp(load.data.requestedEnd)} (end not included).
            </Typography>
            {load.data.warnings.map((warning) => (
              <Alert key={warning} severity="info">
                {warning}
              </Alert>
            ))}
            <Typography component="h4" variant="subtitle1">
              3. Explore the past prices
            </Typography>
            <HistoryResearch
              key={`${load.data.contract.contractId}:${load.data.interval}:${load.data.requestedStart}:${load.data.requestedEnd}:${load.data.contentHash}`}
              history={load.data}
            />
            <Collapsible id="india-history-rows" title="View price data and download">
              <Stack spacing={1}>
                <Button onClick={() => saveHistory(load.data)}>
                  Download prices and data notes
                </Button>
                <Typography variant="caption">
                  Showing the first 100 rows. The download includes all returned rows and source
                  details. Only keep or share data as your provider permits.
                </Typography>
                <TableContainer>
                  <Table size="small" aria-label="Past price summaries">
                    <TableHead>
                      <TableRow>
                        {[
                          'Time (IST)',
                          'First price',
                          'Highest',
                          'Lowest',
                          'Last price',
                          'Volume',
                        ].map((heading) => (
                          <TableCell key={heading}>{heading}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {load.data.candles.slice(0, 100).map((row) => (
                        <TableRow key={row.time}>
                          <TableCell>{formatIndiaTimestamp(row.time)}</TableCell>
                          {[row.open, row.high, row.low, row.close, row.volume].map(
                            (value, index) => (
                              <TableCell key={index}>{value}</TableCell>
                            ),
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Stack>
            </Collapsible>
          </Stack>
        )}
      </Stack>
    </Collapsible>
  );
}
