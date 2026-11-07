import MuiIconButton, {
  type IconButtonProps as MuiIconButtonProps,
} from '@mui/material/IconButton';
import { forwardRef } from 'react';
export interface IconButtonProps extends MuiIconButtonProps {
  'aria-label': string;
}
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(props, ref) {
    return <MuiIconButton {...props} ref={ref} />;
  },
);
