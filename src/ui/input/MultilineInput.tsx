import TextField from '@mui/material/TextField';
import type { TextFieldProps } from '@mui/material/TextField';

/** Shared multiline control using the application's Material theme. */
export function MultilineInput(props: Omit<TextFieldProps, 'multiline' | 'variant'>) {
  return <TextField fullWidth size="small" minRows={2} maxRows={8} {...props} multiline />;
}
