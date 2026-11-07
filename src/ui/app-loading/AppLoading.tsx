import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { TrendIcon } from '../icons';

/**
 * Full-viewport, theme-aware loading state shown while the app resolves an
 * initial async gate (e.g. the auth session check). Centered brand mark + a
 * spinner, so the user never sees a bare row of skeleton bars.
 */
export function AppLoading({ label = 'Loading your workspace…' }: { label?: string }) {
  return (
    <Stack
      role="status"
      aria-live="polite"
      spacing={3}
      sx={{
        minHeight: '100dvh',
        alignItems: 'center',
        justifyContent: 'center',
        px: 3,
        textAlign: 'center',
        bgcolor: 'background.default',
        color: 'text.primary',
      }}
    >
      <Stack
        aria-hidden
        sx={{
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
          width: 72,
          height: 72,
        }}
      >
        <CircularProgress color="primary" size={72} thickness={3} />
        <TrendIcon color="primary" sx={{ position: 'absolute', fontSize: 32 }} />
      </Stack>
      <Typography color="text.secondary" variant="body2">
        {label}
      </Typography>
    </Stack>
  );
}
