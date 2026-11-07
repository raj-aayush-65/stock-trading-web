import MuiCard from '@mui/material/Card';
import type { HTMLAttributes } from 'react';
export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'aside';
}
export function Card({ as = 'section', ...props }: CardProps) {
  return <MuiCard component={as} variant="outlined" {...props} />;
}
