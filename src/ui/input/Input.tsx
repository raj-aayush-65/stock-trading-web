import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { tokens, useTheme } from '../theme';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** Error message to show beneath the field. Highlights the input when set. */
  error?: string;
}

/**
 * Labeled text input with inline error display. Forwards its ref so form
 * libraries (and "scroll to first error") can focus it directly.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, id, style, ...rest },
  ref,
) {
  const { color } = useTheme();
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hasError = Boolean(error);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: tokens.space.xs }}>
      <label htmlFor={inputId} style={{ fontSize: tokens.font.sm, color: color.textMuted }}>
        {label}
      </label>
      <input
        {...rest}
        id={inputId}
        ref={ref}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        style={{
          padding: `${tokens.space.sm}px ${tokens.space.md}px`,
          fontSize: tokens.font.md,
          borderRadius: tokens.radius.sm,
          border: `1px solid ${hasError ? color.danger : color.border}`,
          backgroundColor: hasError ? color.dangerSurface : color.background,
          color: color.text,
          outline: 'none',
          ...style,
        }}
      />
      {hasError && (
        <span id={errorId} role="alert" style={{ fontSize: tokens.font.sm, color: color.danger }}>
          {error}
        </span>
      )}
    </div>
  );
});
