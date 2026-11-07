/**
 * Theme system for the web client.
 *
 * Non-color tokens (space/radius/font) are theme-independent and stay static.
 * Colors come in light and dark palettes with identical keys, so components
 * read `theme.color.X` and automatically restyle when the scheme flips.
 */

import type { CSSProperties } from 'react';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;
export const font = { sm: 14, md: 16, lg: 20, xl: 28 } as const;

export interface ColorPalette {
  text: string;
  textMuted: string;
  background: string;
  surface: string;
  border: string;
  primary: string;
  primaryText: string;
  danger: string;
  dangerSurface: string;
  disabled: string;
  success: string;
}

const light: ColorPalette = {
  text: '#0f172a',
  textMuted: '#64748b',
  background: '#f4f6f8',
  surface: '#ffffff',
  border: '#e2e8f0',
  primary: '#176b5b',
  primaryText: '#ffffff',
  danger: '#dc2626',
  dangerSurface: '#fef2f2',
  disabled: '#cbd5e1',
  success: '#16a34a',
};

const dark: ColorPalette = {
  text: '#f1f5f9',
  textMuted: '#94a3b8',
  background: '#0c141a',
  surface: '#142027',
  border: '#29383f',
  primary: '#237d6b',
  primaryText: '#ffffff',
  danger: '#f87171',
  dangerSurface: '#2a1416',
  disabled: '#475569',
  success: '#22c55e',
};

export type ThemeMode = 'light' | 'dark';

export interface Theme {
  mode: ThemeMode;
  color: ColorPalette;
  space: typeof space;
  radius: typeof radius;
  font: typeof font;
}

export const themes: Record<ThemeMode, Theme> = {
  light: { mode: 'light', color: light, space, radius, font },
  dark: { mode: 'dark', color: dark, space, radius, font },
};

/** Scoped variables keep auth and app chrome on the same palette. */
export function themeVariables(theme: Theme): CSSProperties {
  return {
    colorScheme: theme.mode,
    '--text': theme.color.text,
    '--muted': theme.color.textMuted,
    '--background': theme.color.background,
    '--surface': theme.color.surface,
    '--border': theme.color.border,
    '--primary': theme.color.primary,
    '--primary-text': theme.color.primaryText,
  } as CSSProperties;
}
