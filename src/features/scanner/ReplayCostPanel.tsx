import { useState } from 'react';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { ReplayResult } from './contracts';
import { replayNetPerShare } from './replayCosts';

export function ReplayCostPanel({ outcomes }: { outcomes: ReplayResult[] }) {
  const [fees, setFees] = useState('');
  const [slippage, setSlippage] = useState('');
  const exited = outcomes.filter((outcome) => outcome.exitPrice && outcome.grossPerShare);
  if (!exited.length) return null;
  const values = exited.map((outcome) => replayNetPerShare(outcome, fees, slippage));
  return (
    <Stack spacing={1}>
      <Typography component="h4" variant="subtitle2">
        Estimate trading costs
      </Typography>
      <TextField
        label="Round-trip fees per share (USD)"
        value={fees}
        onChange={(event) => setFees(event.target.value)}
        placeholder="e.g. 0.02"
        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
      />
      <TextField
        label="Adverse slippage per fill (basis points)"
        value={slippage}
        onChange={(event) => setSlippage(event.target.value)}
        placeholder="e.g. 10"
        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
        helperText="10 basis points is 0.10%. Enter 0 for a cost you want to exclude."
      />
      {values.every((value) => value !== null) ? (
        exited.map((outcome, index) => (
          <Typography key={outcome.target} variant="body2">
            ${outcome.target} target scenario · Estimated net per share {values[index]} USD
          </Typography>
        ))
      ) : (
        <Typography variant="caption" color="text.secondary">
          Enter non-negative numeric amounts for both assumptions to see estimated net results.
        </Typography>
      )}
    </Stack>
  );
}
