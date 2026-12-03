import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

const explanations: Record<string, string> = {
  insufficient_candles: 'There are not enough past price bars for this check.',
  atr_unavailable: 'The usual range of price movement could not be calculated.',
  no_clear_htf_structure: 'The rules did not find the required recent price structure.',
  bos_wick_only: 'The rules did not find the required closing-price break.',
  no_displacement: 'The breaking price move was not large enough for these rules.',
  ob_not_identified: 'The rules could not find a candidate price zone.',
  no_idm_found: 'The rules could not identify the required earlier swing level.',
  trigger_not_occurred: 'The required return to the zone and trigger were not found.',
  target_too_close: 'The target was invalid or too close relative to the stop reference.',
  invalidation_beyond_stop: 'The entry or stop reference was invalid for this direction.',
  structure_ambiguous: 'The price structure was not clear enough for these rules.',
};

export function SmcReasonLog({ reasons }: { reasons: string[] }) {
  if (reasons.length === 0) return null;
  return (
    <Stack spacing={0.5}>
      <Typography variant="subtitle2">Why a direction did not match</Typography>
      <Typography variant="body2" color="text.secondary">
        Upward and downward checks are separate. A failed check on one side does not rule out a
        match on the other.
      </Typography>
      <Stack component="ul" spacing={0.5} sx={{ m: 0, pl: 2.5 }}>
        {reasons.map((reason) => (
          <Typography component="li" key={reason} variant="body2" color="text.secondary">
            {explanations[reason] ?? 'The analysis reported an additional condition.'} (
            {reason.replace(/_/g, ' ')})
          </Typography>
        ))}
      </Stack>
    </Stack>
  );
}
