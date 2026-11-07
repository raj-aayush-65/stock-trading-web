import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { WatchlistIcon } from '../icons';
export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <Stack
      spacing={2}
      sx={{ alignItems: 'center', py: 6, px: 1, maxWidth: 440, mx: 'auto', textAlign: 'center' }}
    >
      <WatchlistIcon color="primary" sx={{ fontSize: 48 }} />
      <Typography component="h3" variant="h6">
        {title}
      </Typography>
      <Typography color="text.secondary" variant="body2">
        {description}
      </Typography>
    </Stack>
  );
}
