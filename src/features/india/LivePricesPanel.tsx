import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button } from '@/ui';
import { useLivePrices } from './useLivePrices';
import { tickAge } from './livePrices';
import { num } from './priceFormat';
import { formatIndiaTimestamp } from './format';
import type { ChainView } from './prices';

export function LivePricesPanel({ chain }: { chain: ChainView }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const contracts = [
    ...new Map(
      chain.rows
        .flatMap((row) => [row.call, row.put])
        .filter((leg) => !!leg?.contractId)
        .map((leg) => [leg!.contractId!, leg!]),
    ).values(),
  ];
  const ids = selected.filter((id) => contracts.some((leg) => leg.contractId === id));
  const live = useLivePrices(ids, running);
  return (
    <Stack spacing={1}>
      <Typography component="h3" variant="subtitle1">
        Watch price changes
      </Typography>
      <Typography variant="body2">
        Choose up to 5 contracts. Only their last traded prices will update here. The table above
        updates separately. These are not guaranteed buying or selling prices.
      </Typography>
      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap' }}>
        {contracts.map((leg) => (
          <FormControlLabel
            key={leg.contractId}
            label={leg.tradingSymbol}
            control={
              <Checkbox
                checked={ids.includes(leg.contractId!)}
                disabled={running || (ids.length >= 5 && !ids.includes(leg.contractId!))}
                onChange={(_, checked) =>
                  setSelected((old) =>
                    checked ? [...old, leg.contractId!] : old.filter((id) => id !== leg.contractId),
                  )
                }
              />
            }
          />
        ))}
      </Stack>
      <Button disabled={!running && !ids.length} onClick={() => setRunning((value) => !value)}>
        {running ? 'Stop price updates' : 'Start price updates'}
      </Button>
      <Alert severity="info">{live.message}</Alert>
      {live.dropped > 0 && (
        <Alert severity="warning">
          Some updates were skipped because this connection was slow. This is not a complete price
          history.
        </Alert>
      )}
      {ids.map((id) => {
        const tick = live.ticks[id];
        return (
          <Stack key={id} spacing={0.5}>
            <Typography>
              {contracts.find((leg) => leg.contractId === id)?.tradingSymbol}:{' '}
              {num(tick?.lastPrice)}
            </Typography>
            <Typography variant="body2">{tickAge(tick, live.now)}</Typography>
            {tick && (
              <Typography variant="caption">
                Received {formatIndiaTimestamp(tick.receivedAt)}. Price time:{' '}
                {tick.sourceTime ? formatIndiaTimestamp(tick.sourceTime) : 'not supplied'}.
              </Typography>
            )}
          </Stack>
        );
      })}
    </Stack>
  );
}
