// constants/theme.js
//
// Backward-compatible re-export of design tokens.
// Existing screens use `Colors.primary`, `Spacing.md`, etc. — those names
// still work. New code should import from `constants/tokens.js` directly.
//
// Phase 4.5: the actual color/spacing values now live in tokens.js.
// This file exists only for compatibility.

import {
  brand,
  colors as tokensColors,
  spacing as tokensSpacing,
  radius as tokensRadius,
  typography as tokensTypography,
  shadows as tokensShadows,
  withAlpha,
} from './tokens';

// ─────────────────────────────────────────────────────────
// COLORS — flatten to the old flat shape
// ─────────────────────────────────────────────────────────
const Colors = {
  ...tokensColors,
  ...tokensColors.gray,  // gray50, gray100, ..., gray900 as flat keys
  gray: undefined,        // remove the nested object so it doesn't clash
};

// Fix up: tokensColors has gray as an object; the flat keys gray50..gray900
// are what existing screens use. Ensure both work.
Colors.gray = tokensColors.gray;

// ─────────────────────────────────────────────────────────
// SPACING — old keys (xs, sm, md, lg, xl, ...) map to token values
// ─────────────────────────────────────────────────────────
const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 48,
  '5xl': 64,
};

// ─────────────────────────────────────────────────────────
// TYPOGRAPHY — old keys (xs, sm, base, md, lg, ...) map to size values
// ─────────────────────────────────────────────────────────
const Typography = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
};

// ─────────────────────────────────────────────────────────
// BORDER RADIUS
// ─────────────────────────────────────────────────────────
const BorderRadius = {
  none: 0,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  full: 9999,
};

// ─────────────────────────────────────────────────────────
// SHADOWS — keep the old shape
// ─────────────────────────────────────────────────────────
const Shadows = {
  none: {},
  sm: tokensShadows.sm,
  md: tokensShadows.md,
  lg: tokensShadows.lg,
};

// ─────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────
const createStyles = (styles) => require('react-native').StyleSheet.create(styles);

export {
  Colors,
  Spacing,
  Typography,
  BorderRadius,
  Shadows,
  createStyles,
  brand,
  withAlpha,
};

export default {
  Colors,
  Spacing,
  Typography,
  BorderRadius,
  Shadows,
  createStyles,
  brand,
  withAlpha,
};