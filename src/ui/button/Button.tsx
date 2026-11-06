import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { tokens, useTheme } from '../theme';

type Variant = 'primary' | 'secondary';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  children: ReactNode;
}

/**
 * Minimal, theme-aware button. Colors come from the active theme; spacing/
 * radius/typography from static tokens.
 */
export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  children,
  style,
  ...rest
}: ButtonProps) {
  const { color } = useTheme();
  const { t } = useTranslation();
  const isDisabled = disabled || loading;
  const isPrimary = variant === 'primary';

  return (
    <button
      {...rest}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      style={{
        appearance: 'none',
        border: isPrimary ? 'none' : `1px solid ${color.border}`,
        borderRadius: tokens.radius.md,
        padding: `${tokens.space.sm}px ${tokens.space.lg}px`,
        fontSize: tokens.font.md,
        fontWeight: 600,
        cursor: isDisabled ? 'not-allowed' : 'pointer',
        backgroundColor: isPrimary ? (isDisabled ? color.disabled : color.primary) : color.surface,
        color: isPrimary ? color.primaryText : color.text,
        opacity: isDisabled && !isPrimary ? 0.6 : 1,
        ...style,
      }}
    >
      {loading ? t('common.loading') : children}
    </button>
  );
}
