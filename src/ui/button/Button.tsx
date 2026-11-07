import MuiButton from '@mui/material/Button';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> {
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  children: ReactNode;
}
export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  children,
  ...rest
}: ButtonProps) {
  const { t } = useTranslation();
  return (
    <MuiButton
      {...rest}
      variant={variant === 'primary' ? 'contained' : 'outlined'}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? t('common.loading') : children}
    </MuiButton>
  );
}
