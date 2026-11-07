import TextField from '@mui/material/TextField';
import { forwardRef, useId, type InputHTMLAttributes } from 'react';
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, id, style, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <TextField
      id={inputId}
      label={label}
      error={Boolean(error)}
      fullWidth
      size="small"
      inputRef={ref}
      helperText={error}
      slotProps={{
        htmlInput: { ...rest, style, 'aria-invalid': Boolean(error) },
        formHelperText: { role: error ? 'alert' : undefined },
        inputLabel: { shrink: true },
      }}
    />
  );
});
