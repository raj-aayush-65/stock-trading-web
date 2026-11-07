import { useMemo, type ReactNode } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { useTheme } from './useTheme';

/** One Material theme follows the existing persisted light/dark preference. */
export function MaterialThemeProvider({ children }: { children: ReactNode }) {
  const source = useTheme();
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: source.mode,
          primary: { main: source.color.primary, contrastText: source.color.primaryText },
          background: { default: source.color.background, paper: source.color.surface },
          text: { primary: source.color.text, secondary: source.color.textMuted },
          divider: source.color.border,
          error: { main: source.color.danger },
          success: { main: source.color.success },
        },
        typography: {
          fontFamily: "'Segoe UI', system-ui, sans-serif",
          button: { textTransform: 'none', fontWeight: 600 },
        },
        shape: { borderRadius: source.radius.md },
        components: {
          MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: { root: { minHeight: 44 } },
          },
          MuiIconButton: { styleOverrides: { root: { width: 44, height: 44 } } },
          MuiCard: {
            styleOverrides: {
              root: { padding: source.space.xl, borderRadius: source.radius.lg, minWidth: 0 },
            },
          },
          MuiChip: { styleOverrides: { root: { color: source.color.textMuted } } },
          MuiListItemButton: {
            styleOverrides: {
              root: {
                borderRadius: source.radius.md,
                minHeight: 48,
                '&.active': {
                  backgroundColor: source.color.primary,
                  color: source.color.primaryText,
                },
                '&.active:hover': { backgroundColor: source.color.primary },
                '&.active .MuiListItemIcon-root': { color: 'inherit' },
              },
            },
          },
          MuiCssBaseline: {
            styleOverrides: {
              '@media (prefers-reduced-motion: reduce)': {
                '*, *::before, *::after': {
                  animation: 'none !important',
                  transition: 'none !important',
                },
              },
            },
          },
        },
      }),
    [source],
  );
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
