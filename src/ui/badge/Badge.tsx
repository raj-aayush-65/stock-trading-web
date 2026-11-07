import Chip from '@mui/material/Chip';
import type { ReactNode } from 'react';
export function Badge({ children }: { children: ReactNode }) {
  return <Chip label={children} size="small" variant="outlined" />;
}
