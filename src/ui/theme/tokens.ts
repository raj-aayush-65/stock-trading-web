/**
 * Static design tokens (theme-independent): spacing, radius, typography.
 *
 * Colors are theme-dependent — read them from `useTheme().color`, not here.
 * `tokens.color` remains as the LIGHT palette for the rare non-reactive spot,
 * but prefer the hook so light/dark both work.
 */
import { font, radius, space, themes } from './theme';

export const tokens = {
  color: themes.light.color,
  space,
  radius,
  font,
} as const;

export type Tokens = typeof tokens;
